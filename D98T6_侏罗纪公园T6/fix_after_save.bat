@echo off
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0fix_after_save.ps1"
pause
