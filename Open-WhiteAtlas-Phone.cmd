@echo off
setlocal
set "TSX=%~dp0node_modules\tsx\dist\cli.mjs"
if not exist "%TSX%" (
  echo White Atlas dependencies are missing. See README.md.
  pause
  exit /b 1
)
pushd "%~dp0" || exit /b 1
call npm.cmd run build
if errorlevel 1 goto build_failed
node "%TSX%" "%~dp0scripts\start-phone-preview.ts"
set "RUN_STATUS=%errorlevel%"
popd
if not "%RUN_STATUS%"=="0" pause
exit /b %RUN_STATUS%

:build_failed
popd
echo White Atlas could not be built.
pause
exit /b 1
