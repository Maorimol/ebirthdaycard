@echo off
cd /d "%~dp0"
chcp 65001 >nul
echo 仅供非敏感测试。请保持窗口开启，按 Ctrl+C 结束。
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File "tools\quick-test.ps1"
if errorlevel 30 goto failed
if errorlevel 29 (
 echo Cloudflare 当前限流，请稍后再试。可双击「启动贺卡工作台」在本机测试。
 goto end
)
if errorlevel 1 goto failed
goto end
:failed
echo 启动未成功。请查看上方提示。
:end
pause
