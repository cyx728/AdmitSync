@echo off
setlocal
set "ADMITSYNC_PYTHON="
set "ADMITSYNC_PY_ARGS="

py.exe -3 -c "from http.server import ThreadingHTTPServer" >nul 2>&1
if not errorlevel 1 (
  set "ADMITSYNC_PYTHON=py.exe"
  set "ADMITSYNC_PY_ARGS=-3"
  goto launch_python
)

python.exe -c "from http.server import ThreadingHTTPServer" >nul 2>&1
if not errorlevel 1 (
  set "ADMITSYNC_PYTHON=python.exe"
  goto launch_python
)

for /d %%I in ("%LOCALAPPDATA%\Programs\Python\Python3*") do (
  if exist "%%~fI\python.exe" set "ADMITSYNC_PYTHON=%%~fI\python.exe"
)
if defined ADMITSYNC_PYTHON goto launch_python
where node.exe >nul 2>&1
if not errorlevel 1 goto launch_node

echo Install Python 3 or Node.js to start the local AdmitSync preview.
pause
exit /b 1

:launch_python
"%ADMITSYNC_PYTHON%" %ADMITSYNC_PY_ARGS% "%~dp0scripts\serve.py"
goto finish

:launch_node
node.exe "%~dp0scripts\serve.cjs"

:finish
set "ADMITSYNC_EXIT=%ERRORLEVEL%"
if not "%ADMITSYNC_EXIT%"=="0" pause
exit /b %ADMITSYNC_EXIT%
