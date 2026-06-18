@echo off
title Sales Management System Web App Launcher
echo ====================================================
echo    SALES MANAGEMENT SYSTEM - INSTALLING DEPENDENCIES
echo ====================================================
echo.

echo 1/2: Installing Backend Packages...
cd /d "%~dp0\backend"
call npm install

echo.
echo 2/2: Installing Frontend Packages...
cd /d "%~dp0\frontend"
call npm install

echo.
echo ====================================================
echo    STARTING DEVELOPMENT SERVERS
echo ====================================================
echo.

echo Starting Backend Server on http://localhost:5000...
start "Sales DB Backend" cmd /k "cd /d %~dp0\backend && npm start"

echo Starting Frontend Dev Server on http://localhost:5173...
start "Sales DB Frontend" cmd /k "cd /d %~dp0\frontend && npm run dev"

echo.
echo Setup completed! Please wait a few seconds, then open:
echo 👉 http://localhost:5173
echo.
pause
