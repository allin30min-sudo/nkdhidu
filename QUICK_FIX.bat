@echo off
echo ========================================
echo   SastaEkCart - Quick Fix Script
echo ========================================
echo.

echo [1/3] Refreshing browser cache...
echo Please:
echo   1. Press Ctrl+Shift+Delete in browser
echo   2. Select "Cached images and files"
echo   3. Click Clear data
echo   OR just press Ctrl+F5 (hard refresh)
echo.

echo [2/3] Checking server status...
curl -s http://localhost:3000/api/search?query=test^&pincode=400001 > nul
if %errorlevel% neq 0 (
    echo ERROR: Server not running!
    echo Please start server with: START_SERVER.bat
    pause
    exit /b 1
)
echo Server is running!
echo.

echo [3/3] Testing search...
echo Opening browser to test...
start "" "file:///%CD:\=/%/index.html"
echo.

echo ========================================
echo   DONE! 
echo ========================================
echo.
echo Next steps:
echo 1. Wait for browser to open
echo 2. Press Ctrl+F5 (hard refresh)
echo 3. Search for "egg" or "milk"
echo 4. Check if:
echo    - Premium background shows
echo    - Products load
echo    - Images appear
echo.
pause
