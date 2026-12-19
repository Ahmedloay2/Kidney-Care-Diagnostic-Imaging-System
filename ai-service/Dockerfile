# syntax=docker/dockerfile:1
FROM python:3.11-slim
WORKDIR /app

# Heavy, rarely changing: its own layer, with a pip cache that survives rebuilds
RUN --mount=type=cache,target=/root/.cache/pip \
    pip install torch --index-url https://download.pytorch.org/whl/cpu

COPY requirements.txt .
RUN --mount=type=cache,target=/root/.cache/pip \
    pip install -r requirements.txt

COPY *.py ./
EXPOSE 8000
# exactly one worker: job state lives in memory
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1"]