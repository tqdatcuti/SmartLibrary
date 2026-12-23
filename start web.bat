@echo off
chcp 65001 >nul
title SmartLibrary - Start Web
cd /d "%~dp0"

echo ============================================
echo   SmartLibrary - dang khoi dong web...
echo ============================================
echo.

REM --- Kiem tra Node.js ---
where npm >nul 2>&1
if errorlevel 1 goto :no_node

REM --- MongoDB (service co san tren may): chua chay thi thu khoi dong ---
powershell -NoProfile -Command "if((Get-Service MongoDB -ErrorAction SilentlyContinue).Status -ne 'Running'){ try{ Start-Service MongoDB -ErrorAction Stop }catch{ exit 1 } }"
if errorlevel 1 (
    echo [!] MongoDB chua chay va khong tu khoi dong duoc.
    echo     Cach 1: mo CMD bang quyen Admin, goi:  net start MongoDB
    echo     Cach 2: dung Docker:                   docker compose up -d
    echo     Web van se mo, nhung se bao loi du lieu cho den khi MongoDB chay.
    echo.
)

REM --- Cai thu vien neu thieu (may da cai san thi bo qua) ---
if not exist "backend\node_modules" (
    echo [*] Dang cai thu vien backend ^(npm install^)...
    npm --prefix backend install
)
if not exist "frontend\node_modules" (
    echo [*] Dang cai thu vien frontend ^(npm install^)...
    npm --prefix frontend install
)

REM --- Backend :8000 (bo qua neu da chay) ---
powershell -NoProfile -Command "try{$c=New-Object Net.Sockets.TcpClient;$c.Connect('127.0.0.1',8000);$c.Close();exit 0}catch{exit 1}"
if not errorlevel 1 (
    echo [*] Backend da chay o cong 8000 - bo qua.
) else (
    echo [*] Dang mo backend o cong 8000...
    start "SmartLibrary Backend :8000" /D "%~dp0backend" cmd /k npm start
)

REM --- Frontend :5173 (bo qua neu da chay; kiem tra HTTP vi Vite chi bind IPv6 ::1) ---
powershell -NoProfile -Command "try{ $r=Invoke-WebRequest -UseBasicParsing -TimeoutSec 3 http://localhost:5173/; if($r.StatusCode -eq 200){exit 0}else{exit 1} }catch{exit 1}"
if not errorlevel 1 (
    echo [*] Frontend da chay o cong 5173 - bo qua.
) else (
    echo [*] Dang mo frontend o cong 5173...
    start "SmartLibrary Frontend :5173" /D "%~dp0frontend" cmd /k npm run dev
)

REM --- Cho web san sang roi mo trinh duyet ---
echo [*] Dang cho web san sang...
powershell -NoProfile -Command "for($i=0;$i -lt 30;$i++){ try{ $r=Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 http://localhost:5173/; if($r.StatusCode -eq 200){exit 0} }catch{}; Start-Sleep -Seconds 1 }; exit 1"
if errorlevel 1 (
    echo [!] Web chua phan hoi sau 30 giay - xem loi trong 2 cua so Backend/Frontend.
) else (
    start "" http://localhost:5173
)

echo.
echo ============================================
echo   XONG! Web:            http://localhost:5173
echo   Backend API health: http://localhost:8000/api/health
echo   De tat web: dong 2 cua so Backend/Frontend dang mo.
echo ============================================
pause
exit /b 0

:no_node
echo [!] Khong tim thay Node.js/npm. Cai Node.js LTS tu nodejs.org, roi chay lai file nay.
pause
exit /b 1
