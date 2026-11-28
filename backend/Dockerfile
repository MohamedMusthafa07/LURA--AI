FROM python:3.12-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app ./app
COPY data ./data
EXPOSE 8000
# No .env file and no API keys are required: Gemini is optional.
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
