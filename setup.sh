#!/bin/bash
# ============================================================
#  BookMe Landing Page Platform — Complete Setup Script
#  One command to deploy anywhere: VPS, Cloud, Shared hosting
# ============================================================
set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${GREEN}╔══════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║    🚀 BookMe Landing Page Platform Installer      ║${NC}"
echo -e "${GREEN}╚══════════════════════════════════════════════════╝${NC}"
echo ""

# ── Check prerequisites ───────────────────────────────────────
echo -e "${YELLOW}📋 Checking prerequisites...${NC}"

command -v node >/dev/null 2>&1 && echo "  ✓ Node.js $(node -v)" || { echo -e "${RED}✗ Node.js not found. Install Node.js 18+ first.${NC}"; exit 1; }
command -v npm >/dev/null 2>&1 && echo "  ✓ npm $(npm -v)" || echo -e "${YELLOW}  ⚠ npm not found${NC}"
command -v npx >/dev/null 2>&1 && echo "  ✓ npx" || echo -e "${YELLOW}  ⚠ npx not found${NC}"

if command -v docker >/dev/null 2>&1; then
  echo "  ✓ Docker $(docker -v)"
  HAS_DOCKER=true
else
  echo -e "${YELLOW}  ⚠ Docker not found. Will use Node.js direct mode.${NC}"
  HAS_DOCKER=false
fi

# ── Configuration ─────────────────────────────────────────────
echo ""
echo -e "${YELLOW}⚙️  Configuration${NC}"

# Ask for installation type
if [ "$HAS_DOCKER" = true ]; then
  echo ""
  echo "Select installation method:"
  echo "  1) Docker Compose (recommended)"
  echo "  2) Node.js direct (bare metal/VPS)"
  read -p "Choice [1-2]: " install_choice
else
  install_choice=2
fi

if [ "$install_choice" = "1" ]; then
  INSTALL_MODE="docker"
else
  INSTALL_MODE="node"
fi

# Domain configuration
echo ""
read -p "Enter your domain (or IP address) [default: localhost]: " DOMAIN
DOMAIN=${DOMAIN:-localhost}

read -p "Enter your email for SSL certificate (Leave empty for HTTP only): " EMAIL_FOR_SSL

read -p "Admin email [default: admin@bookme.local]: " ADMIN_EMAIL
ADMIN_EMAIL=${ADMIN_EMAIL:-admin@bookme.local}

read -p "Admin password [default: admin123]: " ADMIN_PASSWORD
ADMIN_PASSWORD=${ADMIN_PASSWORD:-admin123}

# Generate JWT secret
JWT_SECRET=$(openssl rand -hex 32 2>/dev/null || echo "bookme-$(date +%s)-$(openssl rand -hex 16 2>/dev/null || echo random)")

echo ""
echo -e "${YELLOW}🔑 Generating secure credentials...${NC}"
echo "  JWT Secret: ${JWT_SECRET:0:16}... (saved to .env)"

# ── Create .env file ──────────────────────────────────────────
echo ""
echo -e "${YELLOW}📝 Creating .env configuration...${NC}"

cat > .env << 'ENVEOF'
# ══════════════════════════════════════════════════════════════
#  BookMe Landing Page Platform — Environment Configuration
# ══════════════════════════════════════════════════════════════

# ── Core ──────────────────────────────────────────────────────
NODE_ENV=production
PORT=3000
DATABASE_PATH=/app/data/bookme.db
JWT_SECRET=

# ── URLs ──────────────────────────────────────────────────────
PUBLIC_URL=http://localhost:3000
ALLOWED_ORIGINS=*

# ── Admin credentials (change on first login!) ────────────────
ADMIN_EMAIL=admin@bookme.local
ADMIN_PASSWORD=admin123
DEFAULT_ADMIN_NAME=Administrator

# ── WhatsApp Business API (cloud-api.facebook.com) ────────────
WHATSAPP_API_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_BUSINESS_ACCOUNT_ID=
WHATSAPP_WEBHOOK_VERIFY_TOKEN=
WHATSAPP_WEBHOOK_URL=

# ── AI Providers (connect any one) ───────────────────────────
OPENAI_API_KEY=
ANTHROPIC_API_KEY=
GEMINI_API_KEY=
GROQ_API_KEY=
DEEPSEEK_API_KEY=
AI_DEFAULT_PROVIDER=openai

# ── Email Providers (connect at least one) ───────────────────
RESEND_API_KEY=
SENDGRID_API_KEY=
MAILGUN_API_KEY=
MAILGUN_DOMAIN=
SENDINBLUE_API_KEY=
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=

# ── SMS Providers ────────────────────────────────────────────
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_PHONE_NUMBER=
NEXMO_API_KEY=
NEXMO_API_SECRET=

# ── Calendar Integrations ────────────────────────────────────
GOOGLE_CALENDAR_CLIENT_ID=
GOOGLE_CALENDAR_CLIENT_SECRET=
GOOGLE_MEET_ENABLED=true
ZOOM_API_KEY=
ZOOM_API_SECRET=
ZOOM_WEBHOOK_SECRET=

# ── Video Conferencing ───────────────────────────────────────
GOOGLE_MEET_ENABLED=true
MICROSOFT_TEAMS_WEBHOOK=
JITSI_SERVER=https://meet.jit.si

# ── Payment Providers ────────────────────────────────────────
STRIPE_SECRET_KEY=
STRIPE_PUBLISHABLE_KEY=
STRIPE_WEBHOOK_SECRET=
PAYPAL_CLIENT_ID=
PAYPAL_CLIENT_SECRET=
PAYPAL_MODE=sandbox
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=

# ── Shipping / Logistics ─────────────────────────────────────
SHIPROCKET_EMAIL=
SHIPROCKET_PASSWORD=
DELHIVR_API_KEY=
FEDEX_API_KEY=
DHL_API_KEY=
UPS_API_KEY=

# ── CRM / Sales ──────────────────────────────────────────────
HUBSPOT_API_KEY=
HUBSPOT_PORTAL_ID=
PIPEDRIVE_API_TOKEN=
AIRTABLE_API_KEY=
AIRTABLE_BASE_ID=
NOTION_API_TOKEN=
SALESFORCE_CLIENT_ID=
SALESFORCE_CLIENT_SECRET=

# ── Messaging Platforms ─────────────────────────────────────
TELEGRAM_BOT_TOKEN=
SLACK_BOT_TOKEN=
SLACK_SIGNING_SECRET=
SLACK_DEFAULT_CHANNEL=
DISCORD_BOT_TOKEN=
DISCORD_DEFAULT_CHANNEL_ID=
FACEBOOK_ACCESS_TOKEN=
FACEBOOK_PAGE_ID=
INSTAGRAM_ACCESS_TOKEN=

# ── Cloud Storage ───────────────────────────────────────────
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_REGION=us-east-1
AWS_S3_BUCKET=
GOOGLE_STORAGE_BUCKET=

# ── Social Media ────────────────────────────────────────────
TWITTER_BEARER_TOKEN=
TWITTER_API_KEY=
TWITTER_API_SECRET=
LINKEDIN_CLIENT_ID=
LINKEDIN_CLIENT_SECRET=
YOUTUBE_API_KEY=

# ── Analytics ────────────────────────────────────────────────
GOOGLE_ANALYTICS_ID=
GOOGLE_ANALYTICS_MEASUREMENT_ID=
MIXPANEL_TOKEN=
AMPLITUDE_API_KEY=

# ── Feature Flags ────────────────────────────────────────────
ENABLE_CHAT=true
ENABLE_AI_CHAT=true
ENABLE_WHATAPP=true
ENABLE_VIDEO_CONFERENCE=true
ENABLE_WAITLIST=true
ENABLE_PAYMENTS=true
ENABLE_BLOG=true
ENABLE_GALLERY=true
ENABLE_PRODUCTS=true
ENABLE_MARKETING=true
ENABLE_CRM=true
ENABLE_SHIPPING=true
ENABLE_SURVEYS=true
ENABLE_ANALYTICS=true
ENABLE_API=true
ENABLE_WEBHOOKS=true

# ── Performance ──────────────────────────────────────────────
CACHE_TTL=3600
MAX_UPLOAD_SIZE=10485760
SESSION_TIMEOUT=86400000
RATE_LIMIT_WINDOW=900000
RATE_LIMIT_MAX=100

# ── Security ─────────────────────────────────────────────────
ENCRYPTION_KEY=
BCRYPT_ROUNDS=12
SESSION_SECRET=
CSRF_SECRET=
ENVEOF

# Replace JWT_SECRET and ADMIN_EMAIL in .env
sed -i "s/^JWT_SECRET=$/JWT_SECRET=${JWT_SECRET}/" .env
sed -i "s/^ADMIN_EMAIL=.*$/ADMIN_EMAIL=${ADMIN_EMAIL}/" .env
sed -i "s/^ADMIN_PASSWORD=.*$/ADMIN_PASSWORD=${ADMIN_PASSWORD}/" .env

if [ -n "$EMAIL_FOR_SSL" ]; then
  sed -i "s|PUBLIC_URL=http://localhost:3000|PUBLIC_URL=https://${DOMAIN}|" .env
  sed -i "s|^ALLOWED_ORIGINS=\*|ALLOWED_ORIGINS=https://${DOMAIN}|" .env
else
  sed -i "s|PUBLIC_URL=http://localhost:3000|PUBLIC_URL=http://${DOMAIN}:3000|" .env
fi

echo -e "${GREEN}  ✓ .env created${NC}"

# ── Install dependencies ──────────────────────────────────────
if [ "$INSTALL_MODE" = "docker" ]; then
  echo ""
  echo -e "${YELLOW}🐳 Building Docker image...${NC}"
  docker compose build --no-cache
  echo ""
  echo -e "${YELLOW}🚀 Starting BookMe...${NC}"
  docker compose up -d
  echo ""
  sleep 5
  echo -e "${GREEN}✓ BookMe is starting...${NC}"
  echo ""
  echo -e "${GREEN}📋 Setup Complete!${NC}"
  echo ""
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo -e "  🌐 Admin Panel:    ${GREEN}http://${DOMAIN}:3000/admin${NC}"
  echo -e "  👤 Admin Email:    ${ADMIN_EMAIL}"
  echo -e "  🔑 Admin Password: ${ADMIN_PASSWORD}"
  echo ""
  echo "  📋 Useful commands:"
  echo "    docker compose logs -f          # View logs"
  echo "    docker compose restart          # Restart"
  echo "    docker compose down             # Stop"
  echo "    docker compose up -d            # Start"
  echo ""
  echo "  📖 Docs: https://bookme.dev/docs"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

  # SSL Setup
  if [ -n "$EMAIL_FOR_SSL" ]; then
    echo ""
    read -p "Setup SSL with Let's Encrypt? (y/n) [default: y]: " ssl_choice
    if [ "${ssl_choice:-y}" = "y" ]; then
      echo -e "${YELLOW}🔒 Setting up SSL with Let's Encrypt...${NC}"
      # Add nginx reverse proxy with certbot
      cat > docker-compose.ssl.yml << 'SSL_EOF'
services:
  nginx:
    image: nginx:alpine
    container_name: bookme-nginx
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/conf.d/default.conf:ro
      - certbot-www:/var/www/certbot
      - certbot-etc:/etc/letsencrypt
    depends_on:
      - bookme
  certbot:
    image: certbot/certbot
    container_name: bookme-certbot
    volumes:
      - certbot-etc:/etc/letsencrypt
      - certbot-www:/var/www/certbot
    entrypoint: "/bin/sh -c 'trap exit TERM; while :; do certbot renew; sleep 12h & wait $${!}; done;'"
volumes:
  certbot-www:
  certbot-etc:
SSL_EOF

      cat > nginx.conf << NGINXEOF
server {
    listen 80;
    server_name ${DOMAIN};
    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }
    location / {
        return 301 https://\$host\$request_uri;
    }
}
server {
    listen 443 ssl http2;
    server_name ${DOMAIN};

    ssl_certificate /etc/letsencrypt/live/${DOMAIN}/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/${DOMAIN}/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    client_max_body_size 50M;

    location / {
        proxy_pass http://bookme:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
        proxy_read_timeout 86400;
    }
}
NGINXEOF

      docker compose -f docker-compose.yml -f docker-compose.ssl.yml up -d nginx certbot
      # Get initial certificate
      docker exec bookme-certbot certbot certonly --webroot -w /var/www/certbot --email "${EMAIL_FOR_SSL}" --agree-tos --no-eff-email -d "${DOMAIN}"
      docker compose restart nginx
      echo -e "${GREEN}✓ SSL configured!${NC}"
    fi
  fi

else
  # ── Node.js direct install ───────────────────────────────────
  echo ""
  echo -e "${YELLOW}📦 Installing dependencies...${NC}"

  # Backend
  echo "  Installing backend dependencies..."
  cd backend
  npm install 2>&1 | tail -5
  cd ..

  # Frontend
  echo "  Installing frontend dependencies..."
  cd frontend
  npm install 2>&1 | tail -5
  npm run build 2>&1 | tail -5
  cd ..

  # Create PM2 ecosystem file for production
  cat > ecosystem.config.js << 'ECOEOF'
module.exports = {
  apps: [{
    name: 'bookme-backend',
    script: './server.js',
    cwd: './backend',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '500M',
    env: {
      NODE_ENV: 'production'
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true
  }]
};
ECOEOF

  mkdir -p logs

  # Start with PM2
  if command -v pm2 >/dev/null 2>&1; then
    echo "  Starting with PM2..."
    pm2 start ecosystem.config.js
    pm2 save
    pm2 startup
  else
    echo -e "${YELLOW}  ⚠ PM2 not found. Install it: npm install -g pm2${NC}"
    echo "  Starting in background..."
    node backend/server.js > logs/out.log 2>&1 &
  fi

  sleep 3

  echo ""
  echo -e "${GREEN}📋 Setup Complete!${NC}"
  echo ""
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo -e "  🌐 Admin Panel:    ${GREEN}http://${DOMAIN}:3000/admin${NC}"
  echo -e "  👤 Admin Email:    ${ADMIN_EMAIL}"
  echo -e "  🔑 Admin Password: ${ADMIN_PASSWORD}"
  echo ""
  echo "  📋 Useful commands:"
  echo "    pm2 status              # Check process"
  echo "    pm2 restart bookme-backend  # Restart"
  echo "    pm2 logs bookme-backend     # View logs"
  echo ""
  echo "  📖 Docs: https://bookme.dev/docs"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
fi

# ── Post-installation tips ────────────────────────────────────
echo ""
echo -e "${YELLOW}📌 Next Steps:${NC}"
echo "  1. Login at the URL above with admin credentials"
echo "  2. Go to Integrations Hub and connect your services"
echo "  3. Configure WhatsApp API for chat/notifications"
echo "  4. Set up calendar sync (Google Calendar/Zoom)"
echo "  5. Create your first landing page"
echo ""
echo -e "${YELLOW}🔒 Security:${NC}"
echo "  • Change admin password immediately"
echo "  • Set strong JWT_SECRET (auto-generated above)"
echo "  • Enable HTTPS with SSL certificate"
echo "  • Configure ALLOWED_ORIGINS for production"
echo ""
echo -e "${GREEN}Happy building! 🚀${NC}"
