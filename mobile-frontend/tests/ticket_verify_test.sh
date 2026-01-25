#!/usr/bin/env bash
set -euo pipefail

# Usage:
#   API_URL="https://example.com/xxx" \
#   TICKET="your_ticket" \
#   CLIENT_ID="uni_xxx_xxx_oa" \
#   CLIENT_SECRET="your_secret" \
#   ./ticket_verify_test.sh

API_URL="${API_URL:-}"
TICKET="${TICKET:-}"
CLIENT_ID="${CLIENT_ID:-}"
CLIENT_SECRET="${CLIENT_SECRET:-}"

if [[ -z "${API_URL}" || -z "${TICKET}" || -z "${CLIENT_ID}" || -z "${CLIENT_SECRET}" ]]; then
  echo "Missing env vars. Need API_URL, TICKET, CLIENT_ID, CLIENT_SECRET."
  exit 1
fi

payload=$(cat <<EOF
{"ticket":"${TICKET}","clientId":"${CLIENT_ID}","clientSecret":"${CLIENT_SECRET}"}
EOF
)

curl -sS -X POST "${API_URL}" \
  -H "Content-Type: application/json" \
  -d "${payload}"
