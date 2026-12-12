@echo off
cd /d "%~dp0"
set "NODE=node"
where node.exe >nul 2>nul
if errorlevel 1 set "NODE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
"%NODE%" start.cjs
pause
