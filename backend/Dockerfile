FROM python:3.12-slim

WORKDIR /app

# Install minimal runtime deps for RDKit rendering/geometry
RUN apt-get update && apt-get install -y --no-install-recommends \
    libxrender1 libxext6 libexpat1 \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt \
    && pip install --no-cache-dir "psycopg[binary]>=3.2,<4.0"

COPY . .

ENV PORT=8080
ENV CHEMSTUDIO_ENV=production

CMD ["sh", "-c", "alembic upgrade head && uvicorn main:app --host 0.0.0.0 --port ${PORT}"]
