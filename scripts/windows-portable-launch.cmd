@echo off
setlocal
if not exist "%~dp0runtime\node.exe" goto missing
if not exist "%~dp0site\index.html" goto missing
if not exist "%~dp0windows-portable-server.mjs" goto missing
set "NODE_OPTIONS="
set "NODE_PATH="
"%~dp0runtime\node.exe" "%~dp0windows-portable-server.mjs"
if errorlevel 1 pause
exit /b

:missing
echo Please extract the entire ZIP and keep all files together, then double-click Open-WhiteAtlas-Portable.cmd again.
pause
exit /b 1
