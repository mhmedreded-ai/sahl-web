@echo off
chcp 65001 >nul
title SAHL (سهل) - Smart Setup (Windows)
setlocal enabledelayedexpansion

cd /d "%~dp0"

echo ═══════════════════════════════════════════
echo   SAHL (سهل) - تهيئة بيئة التشغيل
echo   Smart Environment Setup (Windows)
echo ═══════════════════════════════════════════

REM -----------------------------------------------------------
REM 1) Node.js
REM -----------------------------------------------------------
echo.
echo [1/5] فحص Node.js ...

where node >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo ⚠ Node.js غير مثبت.
    echo يرجى تثبيت Node.js v18+ من الرابط أدناه:
    echo   https://nodejs.org
    echo بعد التثبيت، أعد تشغيل هذا السكريبت.
    pause
    exit /b 1
)

for /f "tokens=1 delims=v." %%a in ('node -v') do set NODE_MAJOR=%%a
echo ✅ Node.js v%NODE_MAJOR% مثبت

if %NODE_MAJOR% lss 18 (
    echo ⚠ الإصدار %NODE_MAJOR% قديم. الإصدار v18+ مطلوب.
    echo يرجى الترقية من https://nodejs.org
    pause
    exit /b 1
)

REM -----------------------------------------------------------
REM 2) npm
REM -----------------------------------------------------------
echo.
echo [2/5] فحص npm ...

where npm >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo ⚠ npm غير موجود. يرجى إعادة تثبيت Node.js (يتضمن npm).
    pause
    exit /b 1
)

for /f %%a in ('npm -v') do set NPM_VER=%%a
echo ✅ npm %NPM_VER% مثبت

REM -----------------------------------------------------------
REM 3) package.json
REM -----------------------------------------------------------
echo.
echo [3/5] فحص package.json ...

if not exist "package.json" (
    echo ⚠ ملف package.json غير موجود!
    pause
    exit /b 1
)

for /f %%a in ('powershell -NoProfile -Command "try { $p = Get-Content 'package.json' -Raw | ConvertFrom-Json; $d = ($p.dependencies.PSObject.Properties | Measure-Object).Count; $dd = ($p.devDependencies.PSObject.Properties | Measure-Object).Count; Write-Output ($d + $dd) } catch { Write-Output 0 }"') do set DEPS_COUNT=%%a
echo ✅ تم العثور على package.json (عدد المكتبات: %DEPS_COUNT%)

REM -----------------------------------------------------------
REM 4) Install dependencies
REM -----------------------------------------------------------
echo.
echo [4/5] فحص المكتبات (node_modules) ...

if not exist "node_modules" (
    echo ⚠ المكتبات غير موجودة. جاري التثبيت ...

    where bun >nul 2>nul
    if !ERRORLEVEL! equ 0 (
        echo → باستخدام Bun (أسرع) ...
        call bun install
    ) else (
        echo → باستخدام npm install ...
        call npm install
    )

    echo ✅ تم تثبيت جميع المكتبات
) else (
    echo ✅ المكتبات موجودة مسبقاً
)

REM -----------------------------------------------------------
REM 5) Port check and start
REM -----------------------------------------------------------
echo.
echo [5/5] فحص المنافذ ...

set PORT=8080
set MAX_PORT=8090

:CHECK_PORT
powershell -NoProfile -Command "
$p = %PORT%;
try {
    $l = [System.Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties();
    $active = $l.GetActiveTcpListeners();
    $inUse = $active | Where-Object { $_.Port -eq $p };
    if ($inUse) { exit 1 } else { exit 0 }
} catch { exit 0 }
" >nul 2>nul

if %ERRORLEVEL% neq 0 (
    echo ⚠ المنفذ %PORT% مشغول ← فحص المنفذ التالي ...
    set /a PORT=PORT+1
    if !PORT! gtr %MAX_PORT% (
        echo ⚠ لم يتم العثور على منفذ متاح (حتى %MAX_PORT%)
        pause
        exit /b 1
    )
    goto CHECK_PORT
)

echo ✅ المنفذ %PORT% متاح

echo.
echo ═══════════════════════════════════════════
echo  ✅ البيئة جاهزة! جاري تشغيل الخادم ...
echo.
echo  📍 الرابط المحلي:    http://localhost:%PORT%
echo.
echo  🔑 حساب الأدمن:      admin@test.com / admin123
echo ═══════════════════════════════════════════
echo.

call npm run dev -- --port %PORT%
pause
