# TaxSync AI - one container: built React frontend + Flask API + models (models are mounted, not copied)
# docker compose up --build   (see docker-compose.yml)

FROM node:22-slim AS web
WORKDIR /web
COPY frontend/package.json ./
RUN npm install --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

FROM python:3.13-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 \
    TAXSYNC_ENV=production HOST=0.0.0.0 PORT=5000 \
    FRONTEND_DIST=/app/frontend/dist TESSERACT_CMD=/usr/bin/tesseract
RUN apt-get update \
 && apt-get install -y --no-install-recommends tesseract-ocr tesseract-ocr-eng libglib2.0-0 \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /app/backend
COPY backend/requirements.txt .
# CPU-only torch (the default Linux wheel would pull ~2 GB of CUDA libraries)
RUN pip install --no-cache-dir --extra-index-url https://download.pytorch.org/whl/cpu -r requirements.txt
COPY backend/ .
COPY --from=web /web/dist /app/frontend/dist
RUN useradd --create-home taxsync && mkdir -p /app/backend/uploads && chown -R taxsync /app/backend/uploads
USER taxsync
EXPOSE 5000
HEALTHCHECK --interval=30s --timeout=5s --start-period=120s \
  CMD python -c "import urllib.request,sys; sys.exit(0 if urllib.request.urlopen('http://127.0.0.1:5000/api/health').status==200 else 1)"
CMD ["python", "serve.py"]
