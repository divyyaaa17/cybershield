@echo off
title CyberShield Launcher
color 0A

echo ===================================================
echo             CyberShield - Starting Up
echo ===================================================
echo.

set "PROJECT_ROOT=%~dp0"
set "BACKEND_DIR=%PROJECT_ROOT%backend"
set "FRONTEND_DIR=%PROJECT_ROOT%frontend"

echo [1/2] Starting CyberShield Server on port 8000...
start "CyberShield Backend" /D "%BACKEND_DIR%" cmd /k "python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload"

echo [2/2] Starting Frontend Web Server on port 3000...
start "CyberShield Frontend" /D "%FRONTEND_DIR%" cmd /k "python -m http.server 3000 --bind 127.0.0.1"

echo.
echo Waiting 3 seconds for server startup...
timeout /t 3 /nobreak > nul

echo.
echo ===================================================
echo   CyberShield is RUNNING!
echo.
echo   Main App  : http://localhost:8000/index.html
echo   Alt Port  : http://127.0.0.1:3000/index.html
echo   API Docs  : http://localhost:8000/docs
echo ===================================================
echo.

echo Opening CyberShield in your web browser...
start "" "http://localhost:8000/index.html"

pause
