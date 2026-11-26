FROM python:3.12-slim

WORKDIR /app

# Системные пакеты не требуются благодаря psycopg2-binary
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY main.py .

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
