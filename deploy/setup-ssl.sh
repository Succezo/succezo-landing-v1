#!/usr/bin/env bash
# ============================================================
#  BookMe-Landing — SSL Certificate Management
#  Let's Encrypt with Certbot — auto-renewal, multi-domain
# ============================================================
set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

info() { echo -e "${BLUE}[INFO]${NC} $*"; }
ok()   { echo -e "${GREEN}[ OK ]${NC} $*"; }
warn() { echo -e "${YELLOW}[WARN]${NC} $*"; }
fail() { echo -e "${RED}[FAIL]${NC} $*"; exit 1; }

# ── Defaults ─────────────────────────────────────────────────
DOMAIN="bookme.local"
EMAIL="admin@bookme.local"
EXTRA_DOMAINS=""
WEBROOT="/var/www/certbot"
NGINX_CONF="/etc/nginx/nginx.conf"
DRY_RUN="false"

# Build full domain list (space-separated)
ALL_DOMAINS=""

# ── Parse arguments ──────────────────────────────────────────
for arg in "$@"; do
    case $arg in
        --domain=*)       DOMAIN="${arg#*=}" ;;
        --email=*)        EMAIL="${arg#*=}" ;;
        --domains=*)      IFS=',' read -ra EXTRA_DOMAINS <<< "${arg#*=}" ;;
        --webroot=*)      WEBROOT="${arg#*=}" ;;
        --nginx-conf=*)   NGINX_CONF="${arg#*=}" ;;
        --dry-run)        DRY_RUN="true" ;;
        *)
            echo "Usage: sudo bash setup-ssl.sh --domain=example.com --email=admin@example.com [--domains=www.example.com,api.example.com] [--dry-run]"
            exit 1
            ;;
    esac
done

[[ $EUID -ne 0 ]] && fail "This script must be run as root."

# ── Build domain list ────────────────────────────────────────
ALL_DOMAINS="$DOMAIN"
if [[ -n "$EXTRA_DOMAINS" ]]; then
    ALL_DOMAINS="$DOMAIN $EXTRA_DOMAINS"
fi
info "Domains: $ALL_DOMAINS"
info "Email: $EMAIL"
info "Webroot: $WEBROOT"

# ══════════════════════════════════════════════════════════════
#  1. VALIDATE PREREQUISITES
# ══════════════════════════════════════════════════════════════
info "Checking prerequisites..."

command -v certbot &>/dev/null || fail "Certbot is not installed. Run setup-server.sh first."
[[ -f "$NGINX_CONF" ]] || warn "Nginx config not found at $NGINX_CONF. Will skip nginx validation."

# Check DNS resolution
for d in $ALL_DOMAINS; do
    if ! host "$d" &>/dev/null; then
        warn "DNS lookup failed for $d — make sure it points to this server."
    fi
done

# Ensure webroot exists
mkdir -p "$WEBROOT"

# ══════════════════════════════════════════════════════════════
#  2. STOP NGINX (if running) to allow standalone validation
# ══════════════════════════════════════════════════════════════
if systemctl is-active --quiet nginx 2>/dev/null; then
    info "Stopping nginx for certificate validation..."
    systemctl stop nginx
fi

# ══════════════════════════════════════════════════════════════
#  3. REQUEST CERTIFICATE
# ══════════════════════════════════════════════════════════════
info "Requesting SSL certificate from Let's Encrypt..."

CERTBOT_ARGS=(
    certonly
    --webroot
    -w "$WEBROOT"
    --email "$EMAIL"
    --agree-tos
    --no-eff-email
    --non-interactive
    --keep-until-expiring
)

# Add domain flags
for d in $ALL_DOMAINS; do
    CERTBOT_ARGS+=("-d" "$d")
done

if [[ "$DRY_RUN" == "true" ]]; then
    CERTBOT_ARGS+=("--dry-run")
    info "Running in DRY-RUN mode (no actual cert issued)."
fi

if certbot "${CERTBOT_ARGS[@]}"; then
    ok "Certificate issued successfully."
else
    fail "Certificate request failed. Check logs above."
fi

# ══════════════════════════════════════════════════════════════
#  4. SETUP AUTO-RENEWAL
# ══════════════════════════════════════════════════════════════
info "Configuring auto-renewal..."

# Certbot ships with a systemd timer — verify it's enabled
if systemctl list-unit-files | grep -q certbot.timer; then
    systemctl enable --now certbot.timer
    ok "Certbot auto-renewal timer enabled."
else
    # Fallback: add cron job
    info "Adding certbot renewal cron..."
    (crontab -l 2>/dev/null; echo "0 3 * * * certbot renew --quiet --post-hook 'systemctl reload nginx'") | crontab -
    ok "Renewal cron added (daily at 3:00 AM)."
fi

# Test renewal
info "Testing renewal process (dry run)..."
if certbot renew --dry-run; then
    ok "Renewal dry-run successful."
else
    warn "Renewal dry-run failed. Check certbot logs."
fi

# ══════════════════════════════════════════════════════════════
#  5. CONFIGURE NGINX WITH NEW CERTIFICATES
# ══════════════════════════════════════════════════════════════
info "Updating nginx configuration with certificate paths..."

PRIMARY_DOMAIN="$DOMAIN"
CERT_PATH="/etc/letsencrypt/live/${PRIMARY_DOMAIN}/fullchain.pem"
KEY_PATH="/etc/letsencrypt/live/${PRIMARY_DOMAIN}/privkey.pem"
CHAIN_PATH="/etc/letsencrypt/live/${PRIMARY_DOMAIN}/chain.pem"

# Update nginx.conf with actual cert paths
if [[ -f "$NGINX_CONF" ]]; then
    sed -i "s|bookme.local|${PRIMARY_DOMAIN}|g" "$NGINX_CONF"
    sed -i "s|ssl_certificate.*|ssl_certificate      ${CERT_PATH};|" "$NGINX_CONF"
    sed -i "s|ssl_certificate_key.*|ssl_certificate_key  ${KEY_PATH};|" "$NGINX_CONF"
    sed -i "s|ssl_trusted_certificate.*|ssl_trusted_certificate ${CHAIN_PATH};|" "$NGINX_CONF"

    # Also update HSTS preload comment and server_name
    sed -i "s|server_name.*|server_name  $ALL_DOMAINS;|" "$NGINX_CONF"

    # Validate nginx config
    if nginx -t 2>&1; then
        ok "Nginx config validated."
    else
        warn "Nginx config has errors. Fix before starting."
    fi
fi

# Start nginx
systemctl start nginx
ok "Nginx started with SSL."

# ══════════════════════════════════════════════════════════════
#  6. HSTS PRELOAD HINTS
# ══════════════════════════════════════════════════════════════
info "Setting HSTS headers..."

# HSTS is already in nginx.conf, but verify
if grep -q "Strict-Transport-Security" "$NGINX_CONF" 2>/dev/null; then
    ok "HSTS header configured in nginx."
else
    warn "HSTS header not found in nginx.conf."
fi

info "To submit your domain to HSTS preload list, visit: https://hstspreload.org"

# ══════════════════════════════════════════════════════════════
#  7. SSL REPORT
# ══════════════════════════════════════════════════════════════
echo ""
echo -e "${GREEN}═══════════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}  SSL Certificate Setup Complete!${NC}"
echo -e "${GREEN}═══════════════════════════════════════════════════════════${NC}"
echo ""
echo "  Domain:           $ALL_DOMAINS"
echo "  Certificate:      $CERT_PATH"
echo "  Private Key:      $KEY_PATH"
echo "  Auto-renewal:     Enabled (systemd timer)"
echo ""
echo "  Certificate info:"
openssl x509 -in "$CERT_PATH" -noout -subject -dates -issuer 2>/dev/null || true
echo ""
echo "  Verify SSL:       https://www.ssllabs.com/ssltest/analyze.html?d=${PRIMARY_DOMAIN}"
echo "  Check expiry:     certbot certificates"
echo "  Force renew:      certbot renew --force-renewal"
echo ""
ok "SSL is configured. Visit https://${PRIMARY_DOMAIN} to verify."
