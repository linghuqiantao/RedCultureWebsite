@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion
title 红色文化传承网 - 本地服务
cd /d "%~dp0"

set "PORT=%~1"
if "%PORT%"=="" set "PORT=8080"

echo ============================================
echo    红色文化传承网  本地服务启动器
echo    项目目录：%CD%
echo    访问地址：http://localhost:%PORT%
echo ============================================
echo.

rem ---------- 1. 检查 Node.js ----------
where node >nul 2>nul
if errorlevel 1 (
    echo [错误] 没有找到 Node.js。
    echo        请先安装 Node.js 22 或更高版本：https://nodejs.org/
    goto :fail
)
for /f "delims=" %%v in ('node -v') do set "NODEV=%%v"

rem ---------- 2. 检查 node:sqlite（Node 22 起自带） ----------
node -e "require('node:sqlite')" >nul 2>nul
if errorlevel 1 (
    echo [错误] 当前 Node.js 版本 %NODEV% 过旧，缺少 node:sqlite 模块。
    echo        请升级到 Node.js 22 以上；
    echo        或改为直接双击 index.html 使用离线模式。
    goto :fail
)
echo [1/3] Node.js %NODEV% 已就绪

rem ---------- 3. 检查数据库，没有就建库 ----------
if not exist "data\site.db" (
    echo [2/3] 未发现数据库，正在建库并写入初始内容...
    node db\init_db.js
    if errorlevel 1 (
        echo [错误] 建库失败，请检查 db\seed.json 是否存在。
        goto :fail
    )
) else (
    echo [2/3] 已找到数据库 data\site.db
)

rem ---------- 4. 启动服务并自动打开浏览器 ----------
echo [3/3] 正在启动服务...
echo.
echo   * 浏览器会在两秒后自动打开，也可手动访问上面的地址
echo   * 关闭本窗口或按 Ctrl+C 即停止服务
echo.
start "" /min cmd /c "timeout /t 2 >nul & rundll32 url.dll,FileProtocolHandler http://localhost:%PORT%"
node server.js %PORT%

echo.
if errorlevel 1 (
    echo [提示] 服务异常退出。若提示端口被占用，可换个端口重试：
    echo        %~nx0 8090
    echo.
)
echo 服务已停止。
pause
exit /b 0

:fail
echo.
pause
exit /b 1
