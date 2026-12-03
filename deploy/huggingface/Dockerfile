# TaxSync AI on a Hugging Face Docker Space (free CPU Basic: 2 vCPU, 16 GB RAM).
# Unlike the main Dockerfile, the models are COPIED into the image (a Space cannot mount a folder).
# prepare_space.ps1 puts this file at the root of the Space folder. Settings come from the Space's secrets.

FROM node:22-slim AS web
WORKDIR /web
COPY frontend/package.json ./
RUN npm install --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

FROM python:3.13-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 \
    TAXSYNC_ENV=production HOST=0.0.0.0 PORT=7860 \
    FRONTEND_DIST=/app/frontend/dist TESSERACT_CMD=/usr/bin/tesseract \
    HOME=/home/user
RUN apt-get update \
 && apt-get install -y --no-install-recommends tesseract-ocr tesseract-ocr-eng libglib2.0-0 \
 && rm -rf /var/lib/apt/lists/*
# Spaces run the container as user 1000
RUN useradd -m -u 1000 user && mkdir -p /app/backend /app/frontend && chown -R user /app
WORKDIR /app/backend
COPY --chown=user backend/requirements.txt .
# CPU-only torch (the default Linux wheel would pull ~2 GB of CUDA libraries)
RUN pip install --no-cache-dir --extra-index-url https://download.pytorch.org/whl/cpu -r requirements.txt
COPY --chown=user backend/ .
COPY --chown=user --from=web /web/dist /app/frontend/dist
USER user
RUN mkdir -p /app/backend/uploads
EXPOSE 7860
CMD ["python", "serve.py"]
