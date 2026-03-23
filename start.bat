@echo off
echo 🚀 Starting Liam's Auto Track System...
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Node.js is not installed. Please install Node.js first.
    exit /b 1
)

REM Check if dependencies are installed
if not exist "node_modules" (
    echo 📦 Installing dependencies...
    call npm install
)

echo 📊 Starting backend server...
echo    API will be available at: http://localhost:3000
echo.
echo 🌐 Open frontend/index.html in your browser
echo.

REM Start the server
node backend/server.js
