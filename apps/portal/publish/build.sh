#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
node build.mjs
if [[ -L ../.tools/src/website/published/node_modules ]]; then unlink ../.tools/src/website/published/node_modules; fi
node publish/prepare.mjs
(cd ../.tools && ../../node_modules/.bin/vite build)
export PORT="${PORT:-4287}"
export SITE="http://127.0.0.1:$PORT"
FALLBACK=1 node publish/serve.mjs &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
sleep 1
kill -0 "$server"
node publish/render.mjs
kill "$server"
wait "$server" || true
node publish/serve.mjs &
server=$!
sleep 1
kill -0 "$server"
node publish/check.mjs
node publish/recipes-test.mjs
node publish/templates.mjs
node publish/compare-test.mjs
node publish/bilingual-test.mjs
node publish/motion-test.mjs
node publish/locales-test.mjs
printf 'Release ready in apps/.tools/dist\n'
