@echo off
rem koubo-kit one-click install for Windows. Double-click this file (mainland China network is the default: -China).
rem Overseas network: install-windows.cmd -Global
chcp 65001 >nul
cd /d "%~dp0\.."
set "ARGS=-China"
if /i "%~1"=="-Global" (set "ARGS=") else (set "ARGS=-China %*")
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install.ps1" %ARGS%
echo.
pause
