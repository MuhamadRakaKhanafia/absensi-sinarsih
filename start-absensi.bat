@echo off
net session >nul 2>&1
if %errorlevel% neq 0 (
  powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b
)

cd /d "%~dp0"
if exist "C:\Program Files\nodejs" set "PATH=%PATH%;C:\Program Files\nodejs"
set "XAMPP_DIR="
if exist "D:\xampp\mysql_start.bat" set "XAMPP_DIR=D:\xampp"
if not defined XAMPP_DIR if exist "C:\xampp\mysql_start.bat" set "XAMPP_DIR=C:\xampp"

if defined XAMPP_DIR (
  echo Memulai XAMPP Control, Apache, dan MySQL sebagai Administrator...
  tasklist /FI "IMAGENAME eq xampp-control.exe" | find /I "xampp-control.exe" >nul || (
    if exist "%XAMPP_DIR%\xampp-control.exe" start "XAMPP Control" /MIN "%XAMPP_DIR%\xampp-control.exe"
  )
  tasklist /FI "IMAGENAME eq httpd.exe" | find /I "httpd.exe" >nul || (
    if exist "%XAMPP_DIR%\apache_start.bat" start "Apache" /MIN "%XAMPP_DIR%\apache_start.bat"
  )
  tasklist /FI "IMAGENAME eq mysqld.exe" | find /I "mysqld.exe" >nul || (
    start "MySQL" /MIN "%XAMPP_DIR%\mysql_start.bat"
  )
)

timeout /t 4 /nobreak >nul
echo Menyalakan server Absensi PT Sinarsih Mukti...
start "Server Absensi" /MIN cmd /k "npm start"
timeout /t 2 /nobreak >nul
echo Menyalakan Cloudflare Tunnel dan membuka Microsoft Edge...
if exist tunnel.log del /f /q tunnel.log
set "CF_EXE=cloudflared"
if exist "C:\Program Files (x86)\cloudflared\cloudflared.exe" set "CF_EXE=C:\Program Files (x86)\cloudflared\cloudflared.exe"
if exist "C:\Program Files\cloudflared\cloudflared.exe" set "CF_EXE=C:\Program Files\cloudflared\cloudflared.exe"
start "Cloudflare Tunnel" /MIN cmd /c ""%CF_EXE%" tunnel --url http://localhost:3000 > tunnel.log 2>&1"
powershell -NoProfile -Command "$u=''; for($i=0;$i -lt 60;$i++){ Start-Sleep -Seconds 1; if(Test-Path 'tunnel.log'){ $m=Select-String -Path 'tunnel.log' -Pattern 'https://[a-z0-9-]+\.trycloudflare\.com' -AllMatches; if($m){ $u=$m.Matches[0].Value; break } } }; if($u){ Start-Process 'msedge' $u } else { Write-Host 'GAGAL: URL Cloudflare Tunnel tidak muncul. Pastikan cloudflared sudah terinstall dan internet aktif.'; Get-Content 'tunnel.log' -ErrorAction SilentlyContinue; pause }"
