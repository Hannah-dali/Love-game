@echo off
title Cronica de Matias y Hannah
cd /d "%~dp0"
echo Iniciando servidor local en http://localhost:8080 ...
echo (No cierres esta ventana mientras estes jugando)
start "" "http://localhost:8080"
python -m http.server 8080 --bind 127.0.0.1
