#!/bin/sh
set -eu

worker_id="${WORKER_ID:-worker-${HOSTNAME}}"
worker_weight="${WORKER_WEIGHT:-1}"
worker_threads="${WORKER_THREADS:-4}"

exec java -cp "/app/classes:/app/dependency/*" \
  org.example.worker.WorkerMain \
  "$worker_id" "$worker_weight" "${DISPATCHER_HOST:-backend}" \
  "${DISPATCHER_PORT:-9000}" "$worker_threads"
