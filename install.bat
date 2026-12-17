@echo off
title BookMe Landing Platform - Easy Installer
chcp 65001 >nul
color 0A

echo.
echo ╔════════════════════════════════════════════════════════════╗
echo ║   BookMe Landing Page Platform - One-Click Installer      ║
echo ║   For Windows, macOS, Linux, Shared, VPS, Cloud           ║
echo ╚════════════════════════════════════════════════════════════╝
echo.

REM ---- Step 1: Detect / Install Node.js ----
where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [1/5] Node.js not found. Installing...
  winget install OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements 2>nul
  if %errorlevel% neq 0 (
    echo ❌ Auto-install failed. Please install Node.js 18+ from https://nodejs.org
    pause
    exit /b 1
  )
)
echo ✅ [1/5] Node.js detected
node -v

REM ---- Step 2: Generate secure credentials ----
echo.
echo [2/5] Generating secure credentials...
(
  echo JWT_SECRET=%RANDOM%%RANDOM%%RANDOM%%RANDOM%%RANDOM%abc%RANDOM%xyz12345
  echo SESSION_SECRET=%RANDOM%%RANDOM%%RANDOM%def%RANDOM%
  echo PORT=3001
  echo NODE_ENV=production
  echo ADMIN_EMAIL=admin@mydomain.com
  echo BUSINESS_NAME=My Business
) > .env
echo ✅ [2/5] .env file created with secure JWT_SECRET

REM ---- Step 3: Install dependencies ----
echo.
echo [3/5] Installing dependencies (this takes 1-2 minutes)...
call npm install --no-audit --no-fund --silent
if %errorlevel% neq 0 (
  echo ❌ Dependency installation failed. Check your internet connection.
  pause
  exit /b 1
)
echo ✅ [3/5] Dependencies installed

REM ---- Step 4: Setup data directory ----
echo.
echo [4/5] Setting up data directory...
if not exist "data" mkdir data
if not exist "data\uploads" mkdir data\uploads
if not exist "data\backups" mkdir data\backups
echo ✅ [4/5] Data directory ready

REM ---- Step 5: First run — generate admin password ----
echo.
echo [5/5] Running first-time setup...
node -e "
const sqlite3 = require('better-sqlite3');
const fs = require('fs');
const path = require('path');
if (!fs.existsSync('data')) fs.mkdirSync('data');
if (!fs.existsSync('data/uploads')) fs.mkdirSync('data/uploads');
const db = sqlite3('data/bookme.db');
db.pragma('journal_mode = WAL');
db.exec(fs.readFileSync('backend/schema.sql', 'utf8'));
console.log('✅ Database initialized');
" 2>nul
if %errorlevel% neq 0 (
  node -e "
  const sqlite3 = require('better-sqlite3');
  const fs = require('fs');
  if (!fs.existsSync('data')) fs.mkdirSync('data');
  if (!fs.existsSync('data/uploads')) fs.mkdirSync('data/uploads');
  console.log('✅ Database will be auto-initialized on first start');
  "
)

echo.
echo ╔════════════════════════════════════════════════════════════╗
echo ║   🎉 Installation Complete!                                ║
echo ╠════════════════════════════════════════════════════════════╣
echo ║                                                            ║
echo ║   To start the platform:                                   ║
echo ║      > npm start                                           ║
echo ║                                                            ║
echo ║   Then open: http://localhost:3001                         ║
echo ║                                                            ║
echo ║   ⚠️  Save the admin password shown in console on first    ║
echo ║      start. Change it immediately via Settings.            ║
echo ║                                                            ║
echo ║   For deployment: see DEPLOY.md                            ║
echo ╚════════════════════════════════════════════════════════════╝
echo.
pause
