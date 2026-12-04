#!/usr/bin/env bash
# Usage: demo/sample-requests.sh  (server must be running on :3000)
B=${BASE:-http://localhost:3000}
H='Content-Type: application/json'
echo "# Deposit";  curl -s -X POST $B/transactions -H "$H" -d '{"toAccount":"ACC-12345","amount":500,"currency":"USD","type":"deposit"}'; echo
echo "# Transfer"; curl -s -X POST $B/transactions -H "$H" -d '{"fromAccount":"ACC-12345","toAccount":"ACC-67890","amount":100.50,"currency":"USD","type":"transfer"}'; echo
echo "# Invalid";  curl -s -X POST $B/transactions -H "$H" -d '{"fromAccount":"x","toAccount":"ACC-67890","amount":-1,"currency":"ZZZ","type":"transfer"}'; echo
echo "# List";     curl -s $B/transactions; echo
echo "# Filter";   curl -s "$B/transactions?accountId=ACC-12345&type=transfer"; echo
echo "# Balance";  curl -s $B/accounts/ACC-12345/balance; echo
echo "# Summary";  curl -s $B/accounts/ACC-12345/summary; echo
echo "# Export";   curl -s "$B/transactions/export?format=csv"
