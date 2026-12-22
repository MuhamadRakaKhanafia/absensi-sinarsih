@echo off
cd /d "%~dp0"
echo Memulai MySQL XAMPP (jika belum aktif)...
if exist "C:\xampp\mysql\bin\mysqld.exe" (
  tasklist /FI "IMAGENAME eq mysqld.exe" | find /I "mysqld.exe" >nul || start "MySQL" /MIN "C:\xampp\mysql_start.bat"
)
timeout /t 3 /nobreak >nul
echo Menyalakan server Absensi PT Sinarsih Mukti...
start "Server Absensi" cmd /k "npm start"
timeout /t 2 /nobreak >nul
echo Menyalakan Cloudflare Tunnel...
start "Cloudflare Tunnel" cmd /k ""C:\Program Files (x86)\cloudflared\cloudflared.exe" tunnel --url http://localhost:3000"
