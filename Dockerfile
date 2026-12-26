# 서버에 올려 소유자 혼자 쓸 때만 쓴다. 내 컴퓨터에서는 start.sh로 실행한다.
FROM python:3.14-alpine
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
COPY requirements.txt requirements-server.txt ./
RUN pip install --no-cache-dir -r requirements-server.txt
COPY src ./src
USER nobody
EXPOSE 8765
CMD ["python", "src/server/app.py"]
