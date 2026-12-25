@echo off
setlocal
cd /d "%~dp0"
node -e "if(Number(process.versions.node.split('.')[0]) < 24)process.exit(1)" >nul 2>&1
if errorlevel 1 (
  echo Circles requires Node.js 24 LTS or newer from https://nodejs.org/
  echo After installation, close this window and open Start-Circles.cmd again.
  pause
  exit /b 1
)
node desktop.cjs
if errorlevel 1 pause
