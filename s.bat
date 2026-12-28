@echo off
setlocal enableextensions

set "ROOT_DIR=%~dp0"
if "%ROOT_DIR:~-1%"=="\" set "ROOT_DIR=%ROOT_DIR:~0,-1%"
set "BACKEND_DIR=%ROOT_DIR%\backend"
set "FRONTEND_DIR=%ROOT_DIR%\frontend"
set "LOG_DIR=%ROOT_DIR%\logs"
set "BACKEND_LOG=%LOG_DIR%\backend.log"
set "FRONTEND_LOG=%LOG_DIR%\frontend.log"

echo ==================================================
echo   TenantOS Full-Stack Launcher
echo ==================================================
echo Project Root: "%ROOT_DIR%"
echo.

where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js is not installed or not in PATH.
    echo Please install Node.js LTS from https://nodejs.org/ and try again.
    exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
    echo [ERROR] npm is not installed or not in PATH.
    echo Please reinstall Node.js ^(includes npm^) and try again.
    exit /b 1
)

if not exist "%BACKEND_DIR%\package.json" (
    echo [ERROR] Missing "%BACKEND_DIR%\package.json"
    exit /b 1
)

if not exist "%FRONTEND_DIR%\package.json" (
    echo [ERROR] Missing "%FRONTEND_DIR%\package.json"
    exit /b 1
)

if not exist "%BACKEND_DIR%\node_modules" (
    echo [INFO] Installing missing backend dependencies...
    pushd "%BACKEND_DIR%"
    call npm install
    if errorlevel 1 (
        popd
        echo [ERROR] Failed to install backend dependencies.
        exit /b 1
    )
    popd
)

if not exist "%FRONTEND_DIR%\node_modules" (
    echo [ERROR] Frontend dependencies missing. Run: cd /d "%FRONTEND_DIR%" ^&^& npm install
    exit /b 1
)

if not exist "%LOG_DIR%" (
    mkdir "%LOG_DIR%" >nul 2>nul
)

netstat -ano 2>nul | findstr /R /C:":27017 " >nul
if errorlevel 1 (
    exit /b 1
)

:check_backend
node -e "require('http').get('%BACKEND_URL%', r => process.exit(r.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))" >nul 2>nul
if not errorlevel 1 (
    echo [INFO] Backend already running at http://localhost:%BACKEND_PORT%
    goto :check_frontend
)

netstat -ano 2>nul | findstr /R /C:":%BACKEND_PORT% .*LISTENING" >nul
if not errorlevel 1 (
    echo [ERROR] Port %BACKEND_PORT% is already in use by another process.
    exit /b 1
)

echo Starting TenantOS Backend ^(%BACKEND_CMD%^)...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$d=$env:BACKEND_DIR; $l=$env:BACKEND_LOG; $c=$env:BACKEND_CMD; Start-Process -FilePath 'cmd.exe' -WorkingDirectory $d -WindowStyle Hidden -ArgumentList ('/d /c ' + $c + ' > \"' + $l + '\" 2>&1')"

set /a BE_TRIES=0
:wait_backend
set /a BE_TRIES+=1
ping -n 2 127.0.0.1 >nul
node -e "require('http').get('%BACKEND_URL%', r => process.exit(r.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))" >nul 2>nul
if not errorlevel 1 (
    echo [OK] Backend ready at http://localhost:%BACKEND_PORT% ^(log: logs\backend.log^)
    goto :check_frontend
)
if %BE_TRIES% GEQ 15 (
    echo [ERROR] Backend failed to respond on %BACKEND_URL% within 15 seconds.
    if exist "%BACKEND_LOG%" (
        echo --- Last lines of logs\backend.log ---
        powershell -NoProfile -Command "Get-Content -Tail 15 -Path $env:BACKEND_LOG"
    )
    exit /b 1
)
goto :wait_backend

:check_frontend
node -e "require('http').get('%FRONTEND_URL%', r => process.exit(r.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))" >nul 2>nul
if not errorlevel 1 (
    echo [INFO] Frontend already running at %FRONTEND_URL% ^(skipping duplicate launch^)
    goto :open_browser
)

netstat -ano 2>nul | findstr /R /C:":%FRONTEND_PORT% .*LISTENING" >nul
if not errorlevel 1 (
    echo [ERROR] Port %FRONTEND_PORT% is in use, but %FRONTEND_URL% is not responding.
    exit /b 1
)

echo Starting TenantOS Frontend ^(%FRONTEND_CMD%^)...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$d=$env:FRONTEND_DIR; $l=$env:FRONTEND_LOG; $c=$env:FRONTEND_CMD; Start-Process -FilePath 'cmd.exe' -WorkingDirectory $d -WindowStyle Hidden -ArgumentList ('/d /c ' + $c + ' > \"' + $l + '\" 2>&1')"

set /a FE_TRIES=0
:wait_frontend
set /a FE_TRIES+=1
ping -n 2 127.0.0.1 >nul
node -e "require('http').get('%FRONTEND_URL%', r => process.exit(r.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))" >nul 2>nul
if not errorlevel 1 (
    echo [OK] Frontend ready at %FRONTEND_URL% ^(log: logs\frontend.log^)
    goto :open_browser
)
if %FE_TRIES% GEQ 30 (
    echo [ERROR] Frontend failed to respond on %FRONTEND_URL% within 30 seconds.
    if exist "%FRONTEND_LOG%" (
        echo --- Last lines of logs\frontend.log ---
        powershell -NoProfile -Command "Get-Content -Tail 15 -Path $env:FRONTEND_LOG"
    )
    exit /b 1
)
goto :wait_frontend

:done
echo.
echo ==================================================
echo   TenantOS Services Ready
echo ==================================================
echo   Backend  : http://localhost:%BACKEND_PORT% ^(logs\backend.log^)
echo   Frontend : %FRONTEND_URL% ^(logs\frontend.log^)
echo   Tenant A : http://company-a.localhost:%FRONTEND_PORT%/
echo   Tenant B : http://company-b.localhost:%FRONTEND_PORT%/
echo ==================================================
echo.
endlocal
exit /b 0
