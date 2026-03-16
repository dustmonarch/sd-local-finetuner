#!/bin/bash
# ─────────────────────────────────────────────────────────────
# SD Fine-Tune — Setup & Launch Script
# Usage:
#   ./run.sh setup    — First-time setup (venv + pip + npm)
#   ./run.sh          — Launch the desktop app
#   ./run.sh backend  — Run backend only (for testing)
# ─────────────────────────────────────────────────────────────

set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

setup() {
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo "  SD Fine-Tune — First-time setup"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

  # Python virtual environment
  if [ ! -d "venv" ]; then
    echo "[1/3] Creating Python virtual environment…"
    python3 -m venv venv
  else
    echo "[1/3] Python venv already exists, skipping"
  fi

  echo "[2/3] Installing Python dependencies…"
  ./venv/bin/pip install --upgrade pip -q
  ./venv/bin/pip install flask flask-cors -q
  echo "      Core deps installed."
  echo ""
  echo "      NOTE: ML training libraries (torch, diffusers, etc.) are"
  echo "      NOT installed by default. The app will run in SIMULATION"
  echo "      mode. To enable real training, uncomment the packages in"
  echo "      requirements.txt and run:"
  echo "        ./venv/bin/pip install -r requirements.txt"

  echo "[3/3] Installing Node.js dependencies…"
  npm install --silent

  echo ""
  echo "✓ Setup complete! Run ./run.sh to launch the app."
}

launch_backend() {
  echo "[backend] Starting Python API server on port 7860…"
  ./venv/bin/python backend/server.py
}

launch_app() {
  if [ ! -d "node_modules" ]; then
    echo "Run ./run.sh setup first"
    exit 1
  fi
  if [ ! -d "venv" ]; then
    echo "Run ./run.sh setup first"
    exit 1
  fi
  echo "Launching SD Fine-Tune desktop app…"
  npx electron .
}

case "${1:-launch}" in
  setup)   setup ;;
  backend) launch_backend ;;
  *)       launch_app ;;
esac
