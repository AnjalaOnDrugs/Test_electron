@echo off
echo ========================================
echo   Building ImageAI Organizer for Windows
echo ========================================
echo.
echo This will take 3-5 minutes...
echo.
echo Step 1: Installing dependencies...
call npm install
echo.
echo Step 2: Building the app...
call npm run build:win
echo.
echo ========================================
echo   Build Complete!
echo ========================================
echo.
echo Your installer is ready at:
echo dist\ImageAI Organizer Setup 2.0.0.exe
echo.
echo Double-click the installer to install your app!
echo.
pause