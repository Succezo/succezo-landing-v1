#!/bin/bash
# BookMe Landing Platform — One-Click Installer
# macOS / Linux / VPS / Cloud / Docker host

set -e
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

clear
echo -e "${BLUE}"
cat << 'EOF'
╔════════════════════════════════════════════════════════════╗
║   BookMe Landing Page Platform — Installer                 ║
║   Universal Setup · Zero Configuration                      ║
╚════════════════════════════════════════════════════════════╝
EOF
echo -e "${NC}"

# ── Step 1: Node.js ──────────────────────────────────────────
echo -e "${BLUE}[1/5] Checking Node.js...${NC}"
if ! command -v node &> /dev/null; then
  echo -e "${YELLOW}Node.js not found.${NC}"
  if [[ "$OSTYPE" == "darwin"* ]]; then
    echo "Installing via brew..."
    brew install node || { echo -e "${RED}Install Node.js 18+ from https://nodejs.org${NC}"; exit 1; }
  elif command -v apt &> /dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt-get install -y nodejs
  else
    echo -e "${RED}Please install Node.js 18+ from https://nodejs.org${NC}"
    exit 1
  fi
fi
NODE_VERSION=$(node -v)
echo -e "${GREEN}✅ Node.js $NODE_VERSION detected${NC}"

# ── Step 2: .env ─────────────────────────────────────────────
echo
echo -e "${BLUE}[2/5] Generating secure credentials...${NC}"
JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(48).toString('hex'))")
SESSION_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")

cat > .env << EOF
JWT_SECRET=${JWT_SECRET}
SESSION_SECRET=${SESSION_SECRET}
PORT=3001
NODE_ENV=production
ADMIN_EMAIL=admin@mydomain.com
BUSINESS_NAME=My Business
DATABASE_PATH=./data/bookme.db
UPLOAD_PATH=./data/uploads
EOF

if [[ -z "${JWT_SECRET}" ]]; then
  JWT_SECRET="$(head -c 96 /dev/urandom | base64 | tr -d '\n' | cut -c1-96)"
  echo "JWT_SECRET=${JWT_SECRET}" > .env
fi
echo -e "${GREEN}✅ .env created with secure JWT_SECRET${NC}"

# ── Step 3: Dependencies ─────────────────────────────────────
echo
echo -e "${BLUE}[3/5] Installing dependencies...${NC}"
npm install --no-audit --no-fund --silent 2>&1 | tail -3
echo -e "${GREEN}✅ Dependencies installed${NC}"

# ── Step 4: Data directory ───────────────────────────────────
echo
echo -e "${BLUE}[4/5] Setting up data directory...${NC}"
mkdir -p data/uploads data/backups
echo -e "${GREEN}✅ Data directory ready${NC}"

# ── Step 5: First start info ─────────────────────────────────
echo
echo -e "${BLUE}[5/5] Setup complete!${NC}"
echo
echo -e "${GREEN}╔════════════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║   🎉 Installation Complete!                                ║${NC}"
echo -e "${GREEN}╠════════════════════════════════════════════════════════════╣${NC}"
echo -e "${GREEN}║                                                            ║${NC}"
echo -e "${GREEN}║   Start:  ${YELLOW}npm start${GREEN}                                       ║${NC}"
echo -e "${GREEN}║   Open:   ${YELLOW}http://localhost:3001${GREEN}                          ║${NC}"
echo -e "${GREEN}║                                                            ║${NC}"
echo -e "${GREEN}║   ${RED}⚠️  Save the admin password shown in console${GREEN}            ║${NC}"
echo -e "${GREEN}║      on first start. Change immediately via Settings.      ║${NC}"
echo -e "${GREEN}║                                                            ║${NC}"
echo -e "${GREEN}║   Deployment guide: DEPLOY.md                              ║${NC}"
echo -e "${GREEN}╚════════════════════════════════════════════════════════════╝${NC}"
echo
