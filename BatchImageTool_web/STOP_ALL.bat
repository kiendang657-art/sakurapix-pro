@echo off
chcp 65001 >nul
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3000 " ^| findstr "LISTENING"') do taskkill /F /PID %%a >nul 2>&1
echo Da dung SakuraPix Node.js server tren cong 3000.
pause
