#!/usr/bin/env bash
# Puts the leaderboard's server on Cloudflare: makes the database the first time, updates its tables, uploads board.js.
# In a Claude cloud session the key is added to requests by the network proxy (saved for api.cloudflare.com); elsewhere
# set CLOUDFLARE_API_TOKEN (Workers Scripts Edit, D1 Edit, Account Settings Read).
set -euo pipefail
cd "$(dirname "$0")"
node --no-warnings test.mjs >/dev/null || { echo "Tests fail: run node server/test.mjs"; exit 1; }
API=https://api.cloudflare.com/client/v4; NAME=board; DB=hundred-days-hard; SUB=${SUBDOMAIN:-hundred-days-hard}
cf() { curl -sS -m 40 ${CLOUDFLARE_API_TOKEN:+-H "Authorization: Bearer $CLOUDFLARE_API_TOKEN"} "$@"; }
get() { python3 -c 'import sys,json
d=json.load(sys.stdin)
if not d.get("success"): sys.exit("Cloudflare said: "+json.dumps(d.get("errors")))
r=d.get("result"); print(eval(sys.argv[1]) or "")' "$1"; }
ACC=$(cf $API/accounts | get 'r[0]["id"]')
DBID=$(cf "$API/accounts/$ACC/d1/database?name=$DB" | get 'next((x["uuid"] for x in r if x["name"]=="'$DB'"),"")')
[ -n "$DBID" ] || DBID=$(cf -X POST $API/accounts/$ACC/d1/database -H 'content-type: application/json' -d "{\"name\":\"$DB\"}" | get 'r["uuid"]')
python3 -c 'import json;print(json.dumps({"sql":open("schema.sql").read()}))' | cf -X POST $API/accounts/$ACC/d1/database/$DBID/query -H 'content-type: application/json' -d @- | get '"tables ready"'
META="{\"main_module\":\"board.js\",\"compatibility_date\":\"2026-11-01\",\"observability\":{\"enabled\":false},\"bindings\":[{\"type\":\"d1\",\"name\":\"DB\",\"id\":\"$DBID\"}]}"
cf -X PUT $API/accounts/$ACC/workers/scripts/$NAME -F "metadata=$META;type=application/json" -F "board.js=@board.js;type=application/javascript+module" | get '"server uploaded"'
cf -X PUT $API/accounts/$ACC/workers/scripts/$NAME/schedules -H 'content-type: application/json' -d '[{"cron":"7 * * * *"}]' | get '"hourly notifications on"'
HOST=$(cf $API/accounts/$ACC/workers/subdomain | python3 -c 'import sys,json;print(((json.load(sys.stdin).get("result")) or {}).get("subdomain") or "")')
[ -n "$HOST" ] || HOST=$(cf -X PUT $API/accounts/$ACC/workers/subdomain -H 'content-type: application/json' -d "{\"subdomain\":\"$SUB\"}" | get 'r["subdomain"]')
cf -X POST $API/accounts/$ACC/workers/scripts/$NAME/subdomain -H 'content-type: application/json' -d '{"enabled":true,"previews_enabled":false}' | get '"address on"'
echo "https://$NAME.$HOST.workers.dev"
