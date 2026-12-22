@echo off
cd /d "%~dp0"
set "XAMPP_DIR="
if exist "D:\xampp\mysql_start.bat" set "XAMPP_DIR=D:\xampp"
if not defined XAMPP_DIR if exist "C:\xampp\mysql_start.bat" set "XAMPP_DIR=C:\xampp"

if defined XAMPP_DIR (
  echo Memulai XAMPP Control, Apache, dan MySQL...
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
start "Cloudflare Tunnel" /MIN cmd /c ""C:\Program Files (x86)\cloudflared\cloudflared.exe" tunnel --url http://localhost:3000 > tunnel.log 2>&1"
powershell -NoProfile -Command "$u=''; for($i=0;$i -lt 30;$i++){ Start-Sleep -Seconds 1; if(Test-Path 'tunnel.log'){ $m=Select-String -Path 'tunnel.log' -Pattern 'https://[a-z0-9-]+\.trycloudflare\.com' -AllMatches; if($m){ $u=$m.Matches[0].Value; break } } }; if(-not $u){ $u='http://localhost:3000' }; Start-Process 'msedge' $u"
