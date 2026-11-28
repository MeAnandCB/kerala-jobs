#!/bin/bash
# Double-click to install (first time), build and open the app. Close this window to stop it.
cd "$(dirname "$0")" || exit 1
fail() { echo; echo "$1"; read -r -p "Press Return to close."; exit 1; }
command -v node >/dev/null || fail "Node.js is not installed. Install the LTS version from https://nodejs.org and try again."
node -e 'const [a,b]=process.versions.node.split(".").map(Number); process.exit(a>20||(a===20&&b>=9)?0:1)' || fail "Node.js 20.9 or newer is needed. Update it from https://nodejs.org"
curl -s -o /dev/null http://127.0.0.1:3000 && fail "Port 3000 is already in use. If the app is already running, open http://127.0.0.1:3000"
if [ ! -d node_modules ]; then npm ci --no-audit --no-fund || { fail "Install failed. Check your internet connection. If it fails again, delete the node_modules folder and retry."; }; fi
npm run build || fail "Build failed. Copy the messages above and share them."
( for i in $(seq 1 60); do sleep 1; if curl -s -o /dev/null http://127.0.0.1:3000; then open http://127.0.0.1:3000; break; fi; done ) &
npm start || fail "The app stopped. See the messages above."
