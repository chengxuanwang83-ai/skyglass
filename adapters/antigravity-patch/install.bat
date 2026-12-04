@echo off
setlocal
where py >nul 2>nul
if errorlevel 1 (
  python "%~dp0patch.py" install %*
) else (
  py -3 "%~dp0patch.py" install %*
)
set "rc=%errorlevel%"
pause
exit /b %rc%
