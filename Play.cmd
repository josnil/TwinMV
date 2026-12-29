@echo off
cd /d "%~dp0"
choice /c 01 /n /m "0 - The World   1 - PlayAgain  "
if errorlevel 2 (node run.cjs 1) else (node run.cjs 0)
if errorlevel 1 pause
