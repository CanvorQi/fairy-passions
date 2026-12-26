@echo off
title Fairy Passions
cd /d "%~dp0"
where npx >nul 2>nul
if errorlevel 1 (
  echo Node.js is required: https://nodejs.org
  pause
  exit /b 1
)
echo Fairy Passions: http://localhost:3000
echo Close this window to stop the server.
start "" /min powershell -NoProfile -Command "for($i=0;$i -lt 60;$i++){try{$null=Invoke-WebRequest -UseBasicParsing http://localhost:3000;Start-Process http://localhost:3000;break}catch{Start-Sleep 1}}"
call npx --yes serve -l 3000 .
pause