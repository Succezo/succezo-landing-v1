#!/bin/bash
# ============================================================
#  BOOKME LANDING - UNIVERSAL DEPLOY SCRIPT
#  Supports: VPS, Cloud (DigitalOcean/AWS/Linode), Shared Hosting (cPanel)
# ============================================================

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
APP_NAME="bookme-landing"
APP_DIR="/opt/bookme-landing"
DATA_DIR="$APP_DIR/data"
PORT=3001

RED='\033[0;31m'
GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${CYAN}"
echo "  ╔══════════════════════════════════════════════╗"
echo "  ║      🚀 BOOKME LANDING - DEPLOY WIZARD      ║"
echo "  ╚══════════════════════════════════════════════╝"
echo -e "${NC}"

# ── Check requirements ──────────────────────────────────────
echo -e "${YELLOW}Checking requirements...${NC}"
command -v node >/dev/null 2>&1 || { echo -e "${RED}✗ Node.js not found. Install from nodejs.org${NC}"; exit 1; }
NODE_VERSION=$(node -v)
echo -e "${GREEN}✓ Node.js $NODE_VERSION found${NC}"

command -v npm >/dev/null 2>&1 || { echo -e "${RED}✗ npm not found${NC}"; exit 1; }
echo -e "${GREEN}✓ npm found${NC}"

command -v git >/dev/null 2>&1 && echo -e "${GREEN}✓ git found${NC}" || echo -e "${YELLOW}! git not found (optional)${NC}"

# ── Check for PM2 ──────────────────────────────────────────
if ! command -v pm2 >/dev/null 2>&1; then
    echo -e "${YELLOW}PM2 not found. Installing PM2 for process management...${NC}"
    sudo npm install -g pm2 2>/dev/null || npm install -g pm2
    echo -e "${GREEN}✓ PM2 installed${NC}"
else
    echo -e "${GREEN}✓ PM2 found${NC}"
fi

# ── Directory setup ────────────────────────────────────────
echo -e "\n${YELLOW}Setting up directories...${NC}"
sudo mkdir -p $APP_DIR/data/uploads 2>/dev/null || mkdir -p $APP_DIR/data/uploads
sudo chown -R $USER:$USER $APP_DIR 2>/dev/null || true

# ── Install dependencies ───────────────────────────────────
echo -e "${YELLOW}Installing dependencies...${NC}"
cp "$SCRIPT_DIR/package.json" "$APP_DIR/package.json"
cd $APP_DIR
npm install --omit=dev 2>&1 | tail -3
echo -e "${GREEN}✓ Dependencies installed${NC}"

# ── Copy server files ──────────────────────────────────────
cp "$SCRIPT_DIR/server.js" "$APP_DIR/server.js"

# ── Environment setup ──────────────────────────────────────
if [ ! -f "$APP_DIR/.env" ]; then
    echo -e "${YELLOW}Creating .env file...${NC}"
    JWT_SECRET=$(openssl rand -base64 32 2>/dev/null || node -e "console.log(require('crypto').randomBytes(32).toString('base64'))")
    cat > "$APP_DIR/.env" << ENVEOF
PORT=$PORT
NODE_ENV=production
JWT_SECRET=$JWT_SECRET
BASE_URL=http://localhost:$PORT
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
ENVEOF
    echo -e "${GREEN}✓ .env created at $APP_DIR/.env${NC}"
fi

# ── Start with PM2 ─────────────────────────────────────────
echo -e "${YELLOW}Starting BookMe API...${NC}"
cd $APP_DIR
pm2 stop $APP_NAME 2>/dev/null || true
pm2 delete $APP_NAME 2>/dev/null || true
pm2 start ecosystem.config.js --env production
pm2 save

# Setup PM2 startup (so it survives reboots)
echo -e "${YELLOW}Configuring auto-start on boot...${NC}"
pm2 startup | grep -v "sudo" | bash 2>/dev/null || true

echo -e "\n${GREEN}╔══════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║  ✅  DEPLOYMENT COMPLETE!                    ║${NC}"
echo -e "${GREEN}╚══════════════════════════════════════════════╝${NC}"
echo -e "\n  📡 API Server:   http://localhost:$PORT"
echo -e "  🔌 WebSocket:    ws://localhost:$PORT/ws"
echo -e "  📁 Data:         $DATA_DIR"
echo -e "  📋 PM2 Status:   pm2 status"
echo -e "  📊 Logs:         pm2 logs $APP_NAME"
echo -e "\n  ───────────────────────────────────────────────"
echo -e "  Default login: admin@bookme.local / admin123"
echo -e "  ⚠️  Change password after first login!"
echo -e "  ───────────────────────────────────────────────\n"

echo -e "${CYAN}Quick commands:${NC}"
echo -e "  pm2 restart $APP_NAME    # Restart"
echo -e "  pm2 stop $APP_NAME       # Stop"
echo -e "  pm2 logs $APP_NAME       # View logs"
echo -e "  pm2 monit                # Monitor\n"
