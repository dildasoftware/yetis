FROM node:20-bookworm-slim AS ui
WORKDIR /build/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
COPY docs/contracts/ /build/docs/contracts/
RUN npm run build

FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 DEMO_MODE=1
WORKDIR /srv/backend
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/app/ app/
COPY backend/data/ data/
COPY backend/eval/ eval/
COPY docs/contracts/package_pass_v2.json /srv/docs/contracts/package_pass_v2.json
COPY fenbilimleri_chatbot_db/chroma.sqlite3 /srv/fenbilimleri_chatbot_db/chroma.sqlite3
COPY --from=ui /build/frontend/dist /srv/frontend/dist
RUN useradd --system --create-home yetis && chown yetis /srv/backend
USER yetis
EXPOSE 8000
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
