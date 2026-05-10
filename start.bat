@echo off
title CyberShield Launcher
color 0A

echo ============================================
echo         CyberShield - Starting Up
echo ============================================
echo.

echo [1/2] Starting Backend (FastAPI) on port 8000...
start "CyberShield Backend" cmd /k "cd /d "%~dp0backend" && python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload"

timeout /t 3 /nobreak > nul

echo [2/2] Starting Frontend (HTTP Server) on port 3000...
start "CyberShield Frontend" cmd /k "cd /d "%~dp0frontend" && python -m http.server 3000"

timeout /t 2 /nobreak > nul

echo.
echo ============================================
echo   CyberShield is running!
echo.
echo   Frontend : http://localhost:3000/index.html
echo   Backend  : http://localhost:8000
echo   API Docs : http://localhost:8000/docs
echo ============================================
echo.

start http://localhost:3000/index.html

pause
