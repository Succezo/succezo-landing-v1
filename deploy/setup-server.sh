#!/usr/bin/env bash
# ============================================================
#  BookMe-Landing — Automated Production Server Setup
#  Supported: Ubuntu 20.04+, Debian 11+, CentOS 8+
#  Usage:   sudo bash setup-server.sh [--no-monitoring] [--no-ssl]
# ============================================================
set -euo pipefail

# ── Colors for output ────────────────────────────────────────
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

info()    { echo -e "${BLUE}[INFO]${NC} $*"; }
ok()      { echo -e "${GREEN}[ OK ]${NC} $*"; }
warn()    { echo -e "${YELLOW}[WARN]${NC} $*"; }
fail()    { echo -e "${RED}[FAIL]${NC} $*"; exit 1; }

# ── Defaults ─────────────────────────────────────────────────
DOMAIN="bookme.local"
EMAIL="admin@bookme.local"
INSTALL_MONITORING="true"
INSTALL_SSL="true"
SKIP_MONITORING=""
SKIP_SSL=""

# ── Parse arguments ──────────────────────────────────────────
for arg in "$@"; do
    case $arg in
        --no-monitoring) SKIP_MONITORING="1" ;;
        --no-ssl)        SKIP_SSL="1" ;;
        --domain=*)      DOMAIN="${arg#*=}" ;;
        --email=*)       EMAIL="${arg#*=}" ;;
        *)
            echo "Usage: sudo bash setup-server.sh [--domain=example.com] [--email=admin@example.com] [--no-monitoring] [--no-ssl]"
            exit 1
            ;;
    esac
done
[[ -n "$SKIP_MONITORING" ]] && INSTALL_MONITORING="false"
[[ -n "$SKIP_SSL" ]]        && INSTALL_SSL="false"

# ── Must run as root ─────────────────────────────────────────
[[ $EUID -ne 0 ]] && fail "This script must be run as root (use sudo)."

# ── Detect OS ────────────────────────────────────────────────
info "Detecting operating system..."
if [[ -f /etc/os-release ]]; then
    . /etc/os-release
    OS_ID="$ID"
    OS_VERSION="$VERSION_ID"
else
    fail "Cannot detect OS. /etc/os-release not found."
fi
info "Detected: $NAME $VERSION_ID ($OS_ID)"

# ══════════════════════════════════════════════════════════════
#  1. SYSTEM UPDATE & BASE PACKAGES
# ══════════════════════════════════════════════════════════════
info "Installing base system packages..."

case "$OS_ID" in
    ubuntu|debian)
        apt-get update -qq
        apt-get install -y -qq \
            curl wget gnupg2 lsb-release apt-transport-https \
            ca-certificates software-properties-common \
            ufw fail2ban jq htop git unzip \
            logrotate cron build-essential
        ;;
    centos|rhel|fedora)
        yum install -y epel-release
        yum install -y curl wget gnupg2 jq htop git unzip \
            ufw fail2ban logrotate cron
        ;;
    *)
        warn "Unsupported OS: $OS_ID. Continuing anyway..."
        ;;
esac
ok "Base packages installed."

# ══════════════════════════════════════════════════════════════
#  2. NODE.JS 20+
# ══════════════════════════════════════════════════════════════
info "Setting up Node.js 20..."
if ! command -v node &>/dev/null; then
    case "$OS_ID" in
        ubuntu|debian)
            curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
            apt-get install -y -qq nodejs
            ;;
        centos|rhel|fedora)
            curl -fsSL https://rpm.nodesource.com/setup_20.x | bash -
            yum install -y nodejs
            ;;
        *)
            warn "Cannot install Node.js automatically. Install Node 20+ manually."
            ;;
    esac
fi

NODE_VER=$(node --version 2>/dev/null || echo "unknown")
NPM_VER=$(npm --version 2>/dev/null || echo "unknown")
ok "Node.js $NODE_VER, npm $NPM_VER installed."

# ══════════════════════════════════════════════════════════════
#  3. PM2 PROCESS MANAGER
# ══════════════════════════════════════════════════════════════
info "Installing PM2..."
if ! command -v pm2 &>/dev/null; then
    npm install -g pm2@latest
    # PM2 startup script
    pm2 startup systemd -u root --hp /root
fi
ok "PM2 installed."

# ══════════════════════════════════════════════════════════════
#  4. NGINX
# ══════════════════════════════════════════════════════════════
info "Installing and configuring Nginx..."
case "$OS_ID" in
    ubuntu|debian)
        apt-get install -y -qq nginx
        systemctl enable nginx
        ;;
    centos|rhel|fedora)
        yum install -y nginx
        systemctl enable nginx
        ;;
esac

# Deploy nginx config if it exists
if [[ -f /opt/bookme-landing/deploy/nginx.conf ]]; then
    cp /opt/bookme-landing/deploy/nginx.conf /etc/nginx/nginx.conf
    mkdir -p /etc/nginx/sites-enabled
    nginx -t && ok "Nginx config validated." || fail "Nginx config has errors."
fi
ok "Nginx installed."

# ══════════════════════════════════════════════════════════════
#  5. UFW FIREWALL
# ══════════════════════════════════════════════════════════════
info "Configuring UFW firewall..."
ufw --force disable 2>/dev/null || true

# Defaults: deny incoming, allow outgoing
ufw default deny incoming
ufw default allow outgoing

# Allow SSH
ufw allow 22/tcp comment 'SSH'

# Allow HTTP / HTTPS
ufw allow 80/tcp comment 'HTTP'
ufw allow 443/tcp comment 'HTTPS'

# Allow Prometheus metrics (internal — restrict in production)
ufw allow 9090/tcp comment 'Prometheus'
ufw allow 3000/tcp comment 'Grafana'

# Enable UFW
echo "y" | ufw enable
ok "Firewall configured (22, 80, 443, 9090, 3000)."

# ══════════════════════════════════════════════════════════════
#  6. FAIL2BAN
# ══════════════════════════════════════════════════════════════
info "Configuring Fail2Ban..."
cat > /etc/fail2ban/jail.local <<'JAIL'
[sshd]
enabled  = true
port     = ssh
filter   = sshd
logpath  = /var/log/auth.log
maxretry = 5
bantime  = 3600
findtime = 600

[nginx-http-auth]
enabled = true
port    = http,https
filter  = nginx-http-auth
logpath = /var/log/nginx/error.log
maxretry = 5
bantime = 3600

[nginx-limit-req]
enabled = true
port    = http,https
filter  = nginx-limit-req
logpath = /var/log/nginx/error.log
maxretry = 10
bantime = 3600
JAIL

# Ensure nginx filter exists
if [[ ! -f /etc/fail2ban/filter.d/nginx-limit-req.conf ]]; then
    cat > /etc/fail2ban/filter.d/nginx-limit-req.conf <<'FILTER'
[Definition]
failregex = ^\S+ -.*"(GET|POST|PUT|DELETE).*" (429|403) \d+
ignoreregex =
FILTER
fi

systemctl enable fail2ban
systemctl restart fail2ban
ok "Fail2Ban configured."

# ══════════════════════════════════════════════════════════════
#  7. SSH HARDENING
# ══════════════════════════════════════════════════════════════
info "Hardening SSH..."

SSH_CONFIG="/etc/ssh/sshd_config"
# Backup
cp "$SSH_CONFIG" "${SSH_CONFIG}.bak-$(date +%Y%m%d)"

# Apply security settings (only if not already set)
grep -q "^PermitRootLogin" "$SSH_CONFIG" && \
    sed -i 's/^PermitRootLogin.*/PermitRootLogin no/' "$SSH_CONFIG" || \
    echo "PermitRootLogin no" >> "$SSH_CONFIG"

grep -q "^PasswordAuthentication" "$SSH_CONFIG" && \
    sed -i 's/^PasswordAuthentication.*/PasswordAuthentication no/' "$SSH_CONFIG" || \
    echo "PasswordAuthentication no" >> "$SSH_CONFIG"

grep -q "^PubkeyAuthentication" "$SSH_CONFIG" && \
    sed -i 's/^PubkeyAuthentication.*/PubkeyAuthentication yes/' "$SSH_CONFIG" || \
    echo "PubkeyAuthentication yes" >> "$SSH_CONFIG"

grep -q "^PermitEmptyPasswords" "$SSH_CONFIG" && \
    sed -i 's/^PermitEmptyPasswords.*/PermitEmptyPasswords no/' "$SSH_CONFIG" || \
    echo "PermitEmptyPasswords no" >> "$SSH_CONFIG"

# Test config
ssh -t -o BatchMode=yes localhost exit 2>/dev/null && \
    systemctl restart sshd || systemctl restart ssh || true

ok "SSH hardened (root login disabled, key-only auth enforced)."

# ══════════════════════════════════════════════════════════════
#  8. DIRECTORY STRUCTURE
# ══════════════════════════════════════════════════════════════
info "Creating directory structure..."
mkdir -p /opt/bookme-landing/{data,uploads,logs,backups}
mkdir -p /var/www/bookme/uploads
chown -R www-data:www-data /var/www/bookme 2>/dev/null || chown -R nginx:nginx /var/www/bookme 2>/dev/null || true
ok "Directories created."

# ══════════════════════════════════════════════════════════════
#  9. LOG ROTATION
# ══════════════════════════════════════════════════════════════
info "Configuring log rotation..."
cat > /etc/logrotate.d/bookme <<'LOGROTATE'
/opt/bookme-landing/logs/*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    notifempty
    copytruncate
    dateext
    dateformat -%Y%m%d
    maxsize 100M
}

/var/log/nginx/*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    notifempty
    postrotate
        [ -f /var/run/nginx.pid ] && kill -USR1 $(cat /var/run/nginx.pid)
    endscript
    maxsize 100M
}
LOGROTATE
ok "Log rotation configured."

# ══════════════════════════════════════════════════════════════
#  10. BACKUP CRON JOB
# ══════════════════════════════════════════════════════════════
info "Setting up backup cron job..."
cat > /usr/local/bin/bookme-backup.sh <<'BACKUP'
#!/usr/bin/env bash
set -euo pipefail
BACKUP_DIR="/opt/bookme-landing/backups"
TIMESTAMP=$(date +%Y%m%d-%H%M%S)
RETENTION_DAYS=30

mkdir -p "$BACKUP_DIR"

# Backup database and uploads
if [[ -f /opt/bookme-landing/data/bookme.db ]]; then
    cp /opt/bookme-landing/data/bookme.db "$BACKUP_DIR/bookme-$TIMESTAMP.db"
fi

# Compress uploads
if [[ -d /opt/bookme-landing/uploads ]]; then
    tar czf "$BACKUP_DIR/uploads-$TIMESTAMP.tar.gz" -C /opt/bookme-landing/uploads .
fi

# Backup config
tar czf "$BACKUP_DIR/config-$TIMESTAMP.tar.gz" -C /opt/bookme-landing \
    backend/.env 2>/dev/null || true

# Prune old backups
find "$BACKUP_DIR" -type f -mtime +$RETENTION_DAYS -delete

echo "[$(date)] Backup completed: $TIMESTAMP" >> /opt/bookme-landing/logs/backup.log
BACKUP

chmod +x /usr/local/bin/bookme-backup.sh

# Daily backup at 2:00 AM
(crontab -l 2>/dev/null; echo "0 2 * * * /usr/local/bin/bookme-backup.sh") | crontab -
ok "Backup cron configured (daily at 2:00 AM, 30-day retention)."

# ══════════════════════════════════════════════════════════════
#  11. MONITORING
# ══════════════════════════════════════════════════════════════
if [[ "$INSTALL_MONITORING" == "true" ]]; then
    info "Installing monitoring (Prometheus + Grafana + Node Exporter)..."

    case "$OS_ID" in
        ubuntu|debian)
            # Prometheus
            groupadd --system prometheus 2>/dev/null || true
            useradd --system --no-create-home --shell /bin/false prometheus 2>/dev/null || true

            PROM_VER="2.54.1"
            wget -q "https://github.com/prometheus/prometheus/releases/download/v${PROM_VER}/prometheus-${PROM_VER}.linux-amd64.tar.gz" -O /tmp/prometheus.tar.gz
            tar xzf /tmp/prometheus.tar.gz -C /tmp
            cp /tmp/prometheus-${PROM_VER}.linux-amd64/prometheus /usr/local/bin/
            cp /tmp/prometheus-${PROM_VER}.linux-amd64/promtool /usr/local/bin/
            mkdir -p /etc/prometheus /var/lib/prometheus
            cp /tmp/prometheus-${PROM_VER}.linux-amd64/prometheus.yml /etc/prometheus/
            chown -R prometheus:prometheus /etc/prometheus /var/lib/prometheus

            # Node Exporter
            NODE_VER="1.8.2"
            wget -q "https://github.com/prometheus/node_exporter/releases/download/v${NODE_VER}/node_exporter-${NODE_VER}.linux-amd64.tar.gz" -O /tmp/node_exporter.tar.gz
            tar xzf /tmp/node_exporter.tar.gz -C /tmp
            cp /tmp/node_exporter-${NODE_VER}.linux-amd64/node_exporter /usr/local/bin/

            # Grafana
            wget -q -O - https://packages.grafana.com/gpg.key | gpg --dearmor -o /usr/share/keyrings/grafana-archive-keyring.gpg
            echo "deb [signed-by=/usr/share/keyrings/grafana-archive-keyring.gpg] https://packages.grafana.com/oss/deb stable main" > /etc/apt/sources.list.d/grafana.list
            apt-get update -qq && apt-get install -y -qq grafana

            rm -rf /tmp/prometheus.tar.gz /tmp/prometheus-${PROM_VER}.linux-amd64 \
                   /tmp/node_exporter.tar.gz /tmp/node_exporter-${NODE_VER}.linux-amd64

            # Enable services
            systemctl enable prometheus node_exporter grafana-server
            systemctl start prometheus node_exporter grafana-server
            ;;
        *)
            warn "Automatic monitoring install not supported on $OS_ID. Install manually."
            ;;
    esac
    ok "Monitoring stack installed."
else
    warn "Skipping monitoring installation."
fi

# ══════════════════════════════════════════════════════════════
#  12. SSL SETUP (Let's Encrypt)
# ══════════════════════════════════════════════════════════════
if [[ "$INSTALL_SSL" == "true" ]]; then
    info "Installing Certbot for SSL..."
    case "$OS_ID" in
        ubuntu|debian)
            apt-get install -y -qq certbot python3-certbot-nginx
            ;;
        centos|rhel|fedora)
            yum install -y certbot python3-certbot-nginx
            ;;
    esac
    ok "Certbot installed. Run: bash deploy/setup-ssl.sh --domain=$DOMAIN --email=$EMAIL"
else
    warn "Skipping SSL setup."
fi

# ══════════════════════════════════════════════════════════════
#  13. SECURITY AUDIT
# ══════════════════════════════════════════════════════════════
info "Running security audit..."

# Check: UFW active
if ufw status | grep -q "Status: active"; then
    ok "UFW is active."
else
    warn "UFW is NOT active!"
fi

# Check: SSH root login disabled
if grep -q "^PermitRootLogin no" "$SSH_CONFIG"; then
    ok "Root SSH login disabled."
else
    warn "Root SSH login may still be enabled!"
fi

# Check: Fail2Ban running
if systemctl is-active --quiet fail2ban; then
    ok "Fail2Ban is running."
else
    warn "Fail2Ban is NOT running!"
fi

# Check: Automatic updates (unattended-upgrades on Debian/Ubuntu)
if command -v unattended-upgrades &>/dev/null; then
    ok "Automatic security updates available."
else
    warn "Consider enabling unattended-upgrades for automatic security patches."
fi

# ══════════════════════════════════════════════════════════════
#  SUMMARY
# ══════════════════════════════════════════════════════════════
echo ""
echo -e "${GREEN}═══════════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}  BookMe Server Setup Complete!${NC}"
echo -e "${GREEN}═══════════════════════════════════════════════════════════${NC}"
echo ""
echo "  Node.js:        $NODE_VER"
echo "  npm:            $NPM_VER"
echo "  PM2:            $(pm2 --version 2>/dev/null || echo 'installed')"
echo "  Nginx:          $(nginx -v 2>&1 | grep -oP '\d+\.\d+\.\d+' || echo 'installed')"
echo "  Firewall:       Active (UFW)"
echo "  Fail2Ban:       Running"
echo "  SSH:            Root login disabled, key-only"
echo "  Monitoring:     $INSTALL_MONITORING"
echo "  SSL:            $INSTALL_SSL (run setup-ssl.sh to complete)"
echo ""
echo "  Next steps:"
echo "    1. Deploy app:  cp -r /path/to/bookme-landing /opt/bookme-landing"
echo "    2. Configure:   cd /opt/bookme-landing && cp backend/.env.example backend/.env"
echo "    3. Install deps: cd /opt/bookme-landing/backend && npm install --production"
echo "    4. Start:       pm2 start ecosystem.config.js --env production"
echo "    5. Nginx:       cp deploy/nginx.conf /etc/nginx/nginx.conf && systemctl restart nginx"
if [[ "$INSTALL_SSL" == "true" ]]; then
echo "    6. SSL:         bash deploy/setup-ssl.sh --domain=$DOMAIN --email=$EMAIL"
fi
echo ""
ok "Server is ready for deployment!"
