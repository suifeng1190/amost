FROM node:26.13.1-bookworm-slim AS openclaw
RUN mkdir -p /opt/openclaw && cd /opt/openclaw && npm install --omit=dev --ignore-scripts --save-exact openclaw@2026.11.13
FROM python:3.12-slim-bookworm
COPY --from=openclaw /usr/local/bin/node /usr/local/bin/node
COPY --from=openclaw /opt/openclaw /opt/openclaw
RUN apt-get update && apt-get install -y --no-install-recommends libstdc++6 ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY core.py gateway.py profiles.json openclaw_runtime.py prepare_openclaw.py run_gateway.py ./
RUN useradd -r -u 10001 suifeng && mkdir -p /data/home && chown -R suifeng /data
USER suifeng
ENV SUIFENG_DATA_DIR=/data HOME=/data/home
EXPOSE 8080
CMD ["python","run_gateway.py"]
