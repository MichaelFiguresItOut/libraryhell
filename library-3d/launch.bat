@echo off
rem Starts a local web server for the 3D Library and opens it in your browser.
cd /d "%~dp0"
start "Library Server" /min python -m http.server 8787
timeout /t 1 >nul
start "" http://localhost:8787/