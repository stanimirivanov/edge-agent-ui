#!/usr/bin/env bash
set -euo pipefail

image="${1:?Usage: verify-image.sh IMAGE}"
test "$(docker image inspect --format '{{.Config.User}}' "$image")" = '10001:10001'

container=$(docker run -d --read-only --cap-drop=ALL --security-opt=no-new-privileges \
  --tmpfs /tmp:rw,noexec,nosuid,nodev,size=16m,mode=1777 -p 127.0.0.1::8080 "$image")
cleanup() {
  if [[ "$1" != 0 ]]; then
    docker logs "$container" >&2
  fi
  docker rm -f "$container" >/dev/null
}
trap 'cleanup "$?"' EXIT

expected=$(node tools/release/handoff.mjs contracts)
packaged=$(docker exec "$container" cat /usr/share/edge-agent-ui/browser-contracts.json)
diff <(printf '%s\n' "$expected") <(printf '%s\n' "$packaged")

origin="http://$(docker port "$container" 8080/tcp)"
health=$(curl -fsS --connect-timeout 2 --max-time 3 --retry 8 \
  --retry-max-time 15 --retry-all-errors "$origin/healthz")
test "$health" = ok

index=$(curl -fsS --max-time 3 "$origin/")
test "$index" = "$(curl -fsS --max-time 3 "$origin/research")"
asset=$(sed -n 's/.*src="\(\/assets\/[^"]*\.js\)".*/\1/p' <<< "$index")
test -n "$asset"
bundle=$(curl -fsS --max-time 3 "$origin$asset")
if [[ "$bundle" == *'RQ-SYN-'* ]]; then
  echo 'Synthetic Research fixture records found in the release image.' >&2
  exit 1
fi

for path in /browser /browser/v1/session /assets/missing.js; do
  test "$(curl -sS -o /dev/null -w '%{http_code}' --max-time 3 "$origin$path")" = 404
done
printf 'Packaged UI served the production bundle and Research deep link.\n'
