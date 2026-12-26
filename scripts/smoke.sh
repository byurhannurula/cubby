#!/usr/bin/env bash
# Start a built image with the limits of infra/compose.yaml and check that it
# becomes healthy and answers.
#
# Usage: scripts/smoke.sh <image>
set -euo pipefail

image="${1:?Usage: $0 <image>}"

id="$(docker run -d --read-only --user 1000:1000 --cap-drop ALL \
  --security-opt no-new-privileges:true \
  --memory 512m --memory-swap 512m --pids-limit 128 \
  --tmpfs /tmp:size=64m,mode=1777,noexec,nosuid,nodev \
  --health-interval 2s -p 127.0.0.1::4600 "$image")"
trap 'docker rm -f -v "$id" > /dev/null' EXIT

for _ in $(seq 30); do
  status="$(docker inspect -f '{{.State.Health.Status}}' "$id")"
  [[ "$status" == healthy ]] && break
  sleep 1
done
if [[ "$status" != healthy ]]; then
  echo "The container is '$status', not healthy." >&2
  docker logs "$id" >&2
  exit 1
fi

url="http://$(docker port "$id" 4600/tcp)"
curl -fsS -o /dev/null "$url/"
curl -fsS "$url/api/export/json" | grep -q '"items"'
# The API is off until the owner turns it on.
code="$(curl -s -o /dev/null -w '%{http_code}' "$url/api/items")"
if [[ "$code" != 403 ]]; then
  echo "/api/items answered $code, expected 403." >&2
  exit 1
fi
echo "✓ $image is healthy and answers."
