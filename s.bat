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
    echo [INFO] Installing missing frontend dependencies...
    pushd "%FRONTEND_DIR%"
    call npm install
    if errorlevel 1 (
        popd
        echo [ERROR] Failed to install frontend dependencies.
        exit /b 1
    )
    popd
)

if not exist "%BACKEND_DIR%\.env" (
    echo [ERROR] Missing backend environment file: "%BACKEND_DIR%\.env"
    echo Create it from the template before starting TenantOS:
    echo   copy backend\.env.example backend\.env
    echo Then set a strong JWT_SECRET and verify MONGO_URI inside backend\.env.
    exit /b 1
)

if not exist "%FRONTEND_DIR%\.env" (
    echo [ERROR] Missing frontend environment file: "%FRONTEND_DIR%\.env"
    echo Create it from the template before starting TenantOS:
    echo   copy frontend\.env.example frontend\.env
    exit /b 1
)

node -e "const fs=require('fs'), crypto=require('crypto'), env=require(process.argv[1]); const envPath=env.BACKEND_ENV_PATH; if(fs.existsSync(envPath)){const raw=fs.readFileSync(envPath,'utf8'); if(/^JWT_SECRET\s*=\s*(replace_with_a_strong_random_secret)?\s*$/m.test(raw)){const secret=crypto.randomBytes(32).toString('hex'); const updated=raw.replace(/^JWT_SECRET\s*=\s*(replace_with_a_strong_random_secret)?\s*$/m, 'JWT_SECRET='+secret); fs.writeFileSync(envPath, updated, 'utf8'); console.log('[INFO] Generated a strong random JWT_SECRET in backend\\.env');}} try{env.validateBackendEnv({requireJwtSecret:true});}catch(e){console.error('[ERROR] '+e.message); process.exit(1);}" "%BACKEND_DIR%\config\env.js"
if errorlevel 1 (
    exit /b 1
)

if not exist "%LOG_DIR%" (
    mkdir "%LOG_DIR%" >nul 2>nul
)

set "BACKEND_CMD=node server.js"
for /f "usebackq delims=" %%C in (`node -e "const p=require(process.argv[1]); const s=p.scripts||{}; console.log(s.start ? 'npm start' : (s.dev ? 'npm run dev' : 'node server.js'));" "%BACKEND_DIR%\package.json"`) do set "BACKEND_CMD=%%C"

set "FRONTEND_CMD=npm run dev"
for /f "usebackq delims=" %%C in (`node -e "const p=require(process.argv[1]); const s=p.scripts||{}; console.log(s.dev ? 'npm run dev' : (s.start ? 'npm start' : 'npx vite'));" "%FRONTEND_DIR%\package.json"`) do set "FRONTEND_CMD=%%C"

set "BACKEND_PORT=5000"
for /f "usebackq delims=" %%P in (`node -e "const env=require(process.argv[1]); console.log(env.validateBackendEnv({ requireJwtSecret: true }).port);" "%BACKEND_DIR%\config\env.js"`) do set "BACKEND_PORT=%%P"

set "FRONTEND_PORT=5173"
if exist "%FRONTEND_DIR%\vite.config.js" (
    for /f "usebackq delims=" %%P in (`node -e "const fs=require('fs'); const m=fs.readFileSync(process.argv[1],'utf8').match(/port\s*:\s*(\d+)/); if(m) console.log(m[1]);" "%FRONTEND_DIR%\vite.config.js"`) do set "FRONTEND_PORT=%%P"
)

set "BACKEND_URL=http://127.0.0.1:%BACKEND_PORT%/health"
set "FRONTEND_URL=http://localhost:%FRONTEND_PORT%/"

node -e "const net=require('net'); const env=require(process.argv[1]); const uri=env.getMongoUri(); if(/^mongodb\+srv:\/\//i.test(uri)){console.log('[INFO] Using mongodb+srv:// remote cluster.'); process.exit(0);} const m=uri.match(/^mongodb:\/\/(?:[^@\/]+@)?([^:\/?,]+)(?::(\d+))?/i); const host=(m&&m[1])||'127.0.0.1'; const port=Number((m&&m[2])||27017); const sock=net.connect({host,port,timeout:2500},()=>{sock.destroy(); process.exit(0);}); const fail=(msg)=>{console.error('[ERROR] Cannot reach MongoDB at '+host+':'+port+' ('+msg+').'); console.error('Start MongoDB (e.g. net start MongoDB) or update MONGO_URI in backend\\.env, then run ./s.bat again.'); process.exit(1);}; sock.on('timeout',()=>{sock.destroy(); fail('connection timed out');}); sock.on('error',(err)=>fail(err.code||err.message));" "%BACKEND_DIR%\config\env.js"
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

:open_browser
set "CHROME_EXE="
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "CHROME_EXE=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined CHROME_EXE if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "CHROME_EXE=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined CHROME_EXE if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" set "CHROME_EXE=%LocalAppData%\Google\Chrome\Application\chrome.exe"

if defined CHROME_EXE (
    echo Opening %FRONTEND_URL% in Google Chrome...
    powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath $env:CHROME_EXE -ArgumentList $env:FRONTEND_URL" >nul 2>nul
    if errorlevel 1 start "" "%CHROME_EXE%" "%FRONTEND_URL%"
    goto :services_ready
)

echo Opening %FRONTEND_URL% in Google Chrome...
powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath 'chrome.exe' -ArgumentList $env:FRONTEND_URL" >nul 2>nul
if not errorlevel 1 goto :services_ready

echo [WARN] Google Chrome not found. Falling back to your default browser...
powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath $env:FRONTEND_URL" >nul 2>nul
if errorlevel 1 start "" "%FRONTEND_URL%"

:services_ready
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
