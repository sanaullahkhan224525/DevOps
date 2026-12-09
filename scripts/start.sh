#!/usr/bin/env bash
# =====================================================================
#  Starts JobTrack on Linux.
#  Week 1: this file is NOT executable when you download it.
#  Make it executable first:   chmod +x scripts/start.sh
#  Then run it:                 ./scripts/start.sh
# =====================================================================
set -e

# Always run from the project folder, wherever the script is called from
cd "$(dirname "$0")/.."

if ! command -v node > /dev/null; then
  echo "Node.js is not installed. Install it with:"
  echo "  sudo apt update && sudo apt install -y nodejs npm"
  exit 1
fi

if [ ! -d node_modules ]; then
  echo "Installing packages (first run only)..."
  npm install --omit=dev --no-audit --no-fund
fi

echo "Starting JobTrack with Node $(node --version)..."
exec node src/server.js
