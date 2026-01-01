@echo off
echo =======================================
echo   Starting SastaEkCart Server
echo =======================================
echo.

cd backend
echo [STEP 1/2] Installing Node.js dependencies...
call npm install
echo.

echo [STEP 2/2] Starting server...
echo Server will run on: http://localhost:3000
echo.
echo Press Ctrl+C to stop the server
echo =======================================
echo.

node server.js
