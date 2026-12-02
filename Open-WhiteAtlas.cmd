@echo off
setlocal
set "VITE=%~dp0node_modules\vite\bin\vite.js"
if not exist "%VITE%" (
  echo White Atlas dependencies are missing. See README.md.
  pause
  exit /b 1
)
pushd "%~dp0" || exit /b 1
node "%VITE%" --host 127.0.0.1 --port 5173 --strictPort --open
set "RUN_STATUS=%errorlevel%"
popd
if not "%RUN_STATUS%"=="0" pause
exit /b %RUN_STATUS%
