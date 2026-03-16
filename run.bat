@echo off
REM ─────────────────────────────────────────────────────────
REM SD Fine-Tune — Windows Setup & Launch
REM Usage:
REM   run.bat setup    — First-time setup
REM   run.bat          — Launch the desktop app
REM   run.bat backend  — Run backend only
REM ─────────────────────────────────────────────────────────

cd /d "%~dp0"

IF "%1"=="setup" GOTO setup
IF "%1"=="backend" GOTO backend
GOTO launch

:setup
echo ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
echo   SD Fine-Tune — First-time setup
echo ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

IF NOT EXIST venv (
    echo [1/3] Creating Python virtual environment...
    python -m venv venv
) ELSE (
    echo [1/3] venv already exists, skipping
)

echo [2/3] Installing Python dependencies...
venv\Scripts\pip install --upgrade pip -q
venv\Scripts\pip install flask flask-cors -q
echo       Core deps installed.

echo [3/3] Installing Node.js dependencies...
call npm install --silent

echo.
echo Setup complete! Run run.bat to launch the app.
GOTO end

:backend
echo Starting Python API server...
venv\Scripts\python backend\server.py
GOTO end

:launch
IF NOT EXIST node_modules (
    echo Run "run.bat setup" first.
    EXIT /B 1
)
echo Launching SD Fine-Tune...
npx electron .

:end
