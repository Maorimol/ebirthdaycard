@echo off
cd /d "%~dp0"
if exist .runtime echo stop> .runtime\stop-trial
