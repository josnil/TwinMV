@echo off
cd /d "%~dp0"
if exist TwinMV.exe (
 start "" "%~dp0TwinMV.exe"
 exit /b
)
node run.cjs
if errorlevel 1 pause
