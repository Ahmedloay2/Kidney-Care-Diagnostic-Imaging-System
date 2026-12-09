"""NephroCare ai-service: three endpoints, one job at a time, state kept in memory."""
import logging
import os
import queue
import re
import secrets
import tempfile
import threading
import time
from contextlib import asynccontextmanager

import httpx
import torch
from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

import pipeline

log = logging.getLogger("ai-service")


def env(name, default=None):
    value = os.getenv(name, default)
    if value is None:
        raise RuntimeError(f"Missing environment variable {name}")
    return value


# letters, digits, dot, dash, underscore; must start with a letter or digit (no path traversal)
SAFE = r"^[A-Za-z0-9][A-Za-z0-9._-]*$"


class JobRequest(BaseModel):
    job_id: str = Field(min_length=1, max_length=64, pattern=SAFE)
    study_uid: str = Field(min_length=1, max_length=64, pattern=r"^[0-9]+(\.[0-9]+)*$")
    model_version: str = Field(min_length=1, max_length=20, pattern=SAFE)
    callback_url: str = Field(pattern=r"^https?://")


jobs: dict[str, dict] = {}
pending: "queue.Queue[JobRequest]" = queue.Queue()
lock = threading.Lock()
state = {"models": None, "device": "cpu"}


def update(job_id, **fields):
    with lock:
        jobs[job_id].update(fields)


def snapshot(job_id):
    with lock:
        job = jobs.get(job_id)
        return dict(job) if job else None

RANGES = {
    "reading CT from Orthanc": (0, 25),
    "building the volume": (25, 35),
    "running the model": (35, 90),
    "computing volumes": (90, 95),
    "saving the mask": (95, 99),
}

def run_job(req: JobRequest):
    def progress(stage, percent):
        lo, hi = RANGES.get(stage, (0, 100))
        update(req.job_id, status="running", stage=stage,
               percent=int(lo + (hi - lo) * percent / 100))

    try:
        progress("reading CT from Orthanc", 0)
        with tempfile.TemporaryDirectory() as tmp:
            pipeline.download_ct(req.study_uid, tmp, env("ORTHANC_URL"),
                                 (env("ORTHANC_USER"), env("ORTHANC_PASSWORD")))
            mask_path = os.path.join(env("MASKS_DIR", "/data/masks"),
                                     req.study_uid, req.model_version + ".nii.gz")
            result = pipeline.segment_study(tmp, mask_path, state["models"],
                                            state["device"], progress)
        update(req.job_id, status="done", stage="done", percent=100, **result)
    except Exception as e:
        log.exception("Job %s failed", req.job_id)
        update(req.job_id, status="failed", stage="failed", error=str(e)[:500])


def send_callback(req: JobRequest):
    """Sent once. If it is lost, the API still sees the result when it polls."""
    try:
        httpx.post(req.callback_url, json=snapshot(req.job_id), timeout=30,
                   headers={"X-Internal-Secret": env("INTERNAL_SECRET")}).raise_for_status()
    except Exception:
        log.exception("Callback for job %s failed", req.job_id)


def worker():
    while True:
        req = pending.get()
        try:
            run_job(req)
            send_callback(req)
        finally:
            pending.task_done()


@asynccontextmanager
async def lifespan(_: FastAPI):
    for name in ("INTERNAL_SECRET", "ORTHANC_URL", "ORTHANC_USER", "ORTHANC_PASSWORD"):
        env(name)  # fail at startup, not on the first job
    state["device"] = "cuda" if torch.cuda.is_available() else "cpu"
    state["models"] = pipeline.load_models(env("MODEL_S1", "models/model_s1.pth"),
                                           env("MODEL_S2", "models/model_s2.pth"),
                                           state["device"])
    threading.Thread(target=worker, daemon=True).start()
    yield


app = FastAPI(title="NephroCare ai-service", lifespan=lifespan)


def require_secret(x_internal_secret: str = Header(default="")):
    if not secrets.compare_digest(x_internal_secret.encode(), env("INTERNAL_SECRET").encode()):
        raise HTTPException(401, "Wrong secret")


@app.post("/v1/jobs", status_code=202, dependencies=[Depends(require_secret)])
def create_job(req: JobRequest):
    with lock:
        if req.job_id not in jobs:
            jobs[req.job_id] = {"job_id": req.job_id, "status": "queued", "stage": "queued",
                                "percent": 0, "error": None}
            pending.put(req)
        return {"job_id": req.job_id, "status": jobs[req.job_id]["status"]}


@app.get("/v1/jobs/{job_id}", dependencies=[Depends(require_secret)])
def get_job(job_id: str):
    job = snapshot(job_id)
    if job is None:
        raise HTTPException(404, "Unknown job")
    return job


@app.get("/health")
def health():
    return {"model_loaded": state["models"] is not None, "gpu": state["device"] == "cuda"}
