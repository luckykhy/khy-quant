@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 测试AKShare K线数据获取...
echo.
py src/services/akshareService.py kline 000001 daily 20260101 > test-output.txt 2>&1
echo.
echo 输出已保存到 test-output.txt
echo 文件大小:
dir test-output.txt | findstr test-output
echo.
echo 前100行:
type test-output.txt | more
pause
