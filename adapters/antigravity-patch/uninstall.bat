@echo off
setlocal
where py >nul 2>nul
if errorlevel 1 (
  python "%~dp0patch.py" uninstall %*
) else (
  py -3 "%~dp0patch.py" uninstall %*
)
set "rc=%errorlevel%"
pause
exit /b %rc%
