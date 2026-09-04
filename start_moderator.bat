@echo off
title CyberShield Moderator Launcher
color 0B

echo ===================================================
echo     CyberShield Moderation API & Discord Bot
echo ===================================================
echo.
echo [1] Start Moderation API (Port 8000)
echo [2] Start Discord Bot
echo [3] Start Both (API + Bot)
echo [4] Test API Locally
echo.
set /p opt="Choose an option [1-4] (default: 1): "

set "ROOT_DIR=%~dp0"
set "MOD_API_DIR=%ROOT_DIR%cybershield-moderator\cybershield-moderator\api"
set "MOD_BOT_DIR=%ROOT_DIR%cybershield-moderator\cybershield-moderator\bot"

if "%opt%"=="" set opt=1

if "%opt%"=="1" (
    echo Starting Moderation API...
    cd /d "%MOD_API_DIR%"
    python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
)

if "%opt%"=="2" (
    echo Starting Discord Bot...
    cd /d "%MOD_BOT_DIR%"
    python bot.py
    pause
)

if "%opt%"=="3" (
    echo Starting API in background window...
    start "CyberShield Moderation API" /D "%MOD_API_DIR%" cmd /k "python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000"
    timeout /t 3 /nobreak > nul
    echo Starting Discord Bot...
    cd /d "%MOD_BOT_DIR%"
    python bot.py
    pause
)

if "%opt%"=="4" (
    echo Running API verification...
    python -c "
import requests
url = 'http://localhost:8000/moderate'
headers = {'x-api-key': 'dev-key-change-me'}
tests = ['you are so stupid nobody likes you', 'Have a wonderful day and good luck!']
for t in tests:
    try:
        r = requests.post(url, json={'text': t}, headers=headers, timeout=5)
        print('Input:', t)
        print('Response:', r.json(), '\n')
    except Exception as e:
        print('Error:', e)
"
    pause
)
