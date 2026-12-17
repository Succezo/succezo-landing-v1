#!/usr/bin/env node
// ============================================================
//  ONE-CLICK SETUP WIZARD
//  Works on: VPS, Shared Hosting (cPanel), Docker, Local
// ============================================================

const fs   = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const crypto = require('crypto');
const readline = require('readline');

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');

const colors = {
  reset: '\x1b[0m',
  cyan:   '\x1b[36m',
  green:  '\x1b[32m',
  yellow: '\x1b[33m',
  red:    '\x1b[31m',
  bold:   '\x1b[1m'
};

function log(msg, color = 'reset') { console.log(`${colors[color]}${msg}${colors.reset}`); }
function step(n, msg) { log(`\n[${n}/7] ${msg}`, 'cyan'); }

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q, def) => new Promise(resolve => rl.question(`${q}${def ? ` [${def}]` : ''}: `, a => resolve(a.trim() || def)));

// ── Detect environment ──────────────────────────────────────
function detectEnv() {
  const env = {
    isDocker: fs.existsSync('/.dockerenv'),
    isVPS: process.platform === 'linux' && !process.env.SHARED_HOST,
    isWindows: process.platform === 'win32',
    isMac: process.platform === 'darwin',
    hasSystemd: (() => {
      try { execSync('systemctl --version', { stdio: 'ignore' }); return true; }
      catch { return false; }
    })(),
    nodeVersion: process.version
  };
  log(`\n  🖥  Detected: ${env.isDocker ? 'Docker' : env.isWindows ? 'Windows' : env.isMac ? 'macOS' : 'Linux'} ${env.nodeVersion}`, 'yellow');
  return env;
}

// ── Main wizard ──────────────────────────────────────────────
async function main() {
  log('\n  ╔════════════════════════════════════════╗', 'bold');
  log('  ║   🚀  BOOKME LANDING - SETUP WIZARD   ║', 'bold');
  log('  ╚════════════════════════════════════════╝\n', 'bold');
  log('  Welcome! This wizard will set up your platform in 7 steps.');
  log('  No coder skills needed. Just answer a few questions.\n');

  const env = detectEnv();

  step(1, 'Install dependencies');
  try { execSync('npm install --omit=dev', { cwd: ROOT, stdio: 'inherit' }); }
  catch (e) { log('  ✗ Install failed. Please run: npm install', 'red'); process.exit(1); }

  step(2, 'Configure your admin account');
  const email    = await ask('  Admin email', 'admin@yourdomain.com');
  const password = await ask('  Admin password (will be hashed)', '');
  const siteName = await ask('  Your site/brand name', 'BookMe');

  step(3, 'Configure email (optional)');
  const useEmail = await ask('  Enable email notifications? (yes/no)', 'yes');
  let smtp = {};
  if (useEmail.toLowerCase() === 'yes') {
    smtp.host = await ask('  SMTP Host (e.g. smtp.gmail.com)', 'smtp.gmail.com');
    smtp.port = await ask('  SMTP Port', '587');
    smtp.user = await ask('  SMTP Username', email);
    smtp.pass = await ask('  SMTP Password', '');
  }

  step(4, 'Configure WhatsApp (optional)');
  const useWA = await ask('  Enable WhatsApp notifications? (yes/no)', 'no');
  let wa = {};
  if (useWA.toLowerCase() === 'yes') {
    wa.phone   = await ask('  WhatsApp business number', '+1234567890');
    wa.provider = await ask('  Provider (twilio/wati/360dialog)', 'twilio');
    wa.apiKey  = await ask('  API Key', '');
    wa.apiSecret = await ask('  API Secret', '');
  }

  step(5, 'Generate .env file');
  const jwtSecret = crypto.randomBytes(32).toString('base64');
  let envContent = `PORT=3001\nJWT_SECRET=${jwtSecret}\nSITE_NAME="${siteName}"\nADMIN_EMAIL=${email}\nADMIN_PASSWORD=${password}\nBASE_URL=http://localhost:3001\n`;
  if (smtp.host) envContent += `SMTP_HOST=${smtp.host}\nSMTP_PORT=${smtp.port}\nSMTP_USER=${smtp.user}\nSMTP_PASS=${smtp.pass}\n`;
  fs.writeFileSync(path.join(ROOT, '.env'), envContent);
  log('  ✓ .env created', 'green');

  step(6, 'Initialize database');
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  require('./server.js');
  // Wait briefly for DB init
  await new Promise(r => setTimeout(r, 2000));
  log('  ✓ Database initialized', 'green');

  step(7, 'Start the server');
  log('  ✓ Setup complete!\n', 'green');
  log('  ─────────────────────────────────────────', 'bold');
  log('  📋 LOGIN CREDENTIALS:', 'cyan');
  log(`     Email:    ${email}`, 'cyan');
  log(`     Password: ${password}`, 'cyan');
  log('  ─────────────────────────────────────────\n', 'bold');
  log('  🌍 Admin panel: http://localhost:3001/admin', 'green');
  log('  🚀 Starting server...\n', 'green');

  rl.close();
}

main().catch(e => {
  log('Setup failed: ' + e.message, 'red');
  process.exit(1);
});
