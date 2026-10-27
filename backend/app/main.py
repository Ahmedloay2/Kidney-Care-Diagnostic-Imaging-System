from fastapi import FastAPI

app = FastAPI(title="Kidney Care & Diagnostic Imaging API")


@app.get("/api/v1/health")
def health():
    return {"status": "ok"}