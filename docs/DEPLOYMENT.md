# BookMe Landing Platform — Deployment Guide

Complete deployment instructions for every environment.

---

## Table of Contents

1. [Quick Deploy (5 minutes)](#1-quick-deploy-5-minutes)
2. [VPS / Cloud Server (Ubuntu)](#2-vps--cloud-server-ubuntu)
3. [Shared Hosting (cPanel)](#3-shared-hosting-cpanel)
4. [Docker](#4-docker)
5. [Cloud Platforms (Railway/Render/Fly.io)](#5-cloud-platforms)
6. [Post-Deployment Checklist](#6-post-deployment-checklist)
7. [SSL Configuration](#7-ssl-configuration)
8. [Scaling & Performance](#8-scaling--performance)

---

## 1. Quick Deploy (5 Minutes)

### Prerequisites
- Node.js 18+ installed
- npm or yarn
- Terminal access

```bash
# 1. Clone and navigate
git clone <your-repo-url> && cd bookme-landing

# 2. Install dependencies
cd backend && npm install
cd ../frontend && npm install

# 3. Configure backend
cd ../backend
cp .env.example .env
# Edit .env with your values (JWT_SECRET required)

# 4. Build frontend
cd ../frontend && npm run build

# 5. Start backend
cd ../backend && npm start
# Server runs on http://localhost:3001
# Frontend served via Vite dev server on :3000 (or build at dist/)

# 6. First login
# Email: admin@bookme.local
# Password: (shown in terminal on first run)
```

---

## 2. VPS / Cloud Server (Ubuntu 22.04+)

### Step 1: Server Setup

```bash
# SSH into your server
ssh root@your-server-ip

# Update packages
apt update && apt upgrade -y

# Install Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
apt install -y nodejs

# Install nginx
apt install -y nginx

# Install PM2 (process manager)
npm install -g pm2

# Install git
apt install -y git
```

### Step 2: Deploy Application

```bash
# Create app directory
mkdir -p /var/www/bookme && cd /var/www/bookme

# Clone repository
git clone <your-repo-url> .

# Install backend dependencies
cd backend && npm install --production
cd ../frontend && npm install && npm run build
cd ../backend
```

### Step 3: Configure Environment

```bash
# Create .env file
nano backend/.env
```

```env
PORT=3001
JWT_SECRET=<generate-with-openssl-rand-base64-32>
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
EMAIL_FROM=noreply@yourdomain.com
FRONTEND_URL=https://yourdomain.com
BASE_URL=https://yourdomain.com
BCRYPT_ROUNDS=12
CORS_ORIGIN=https://yourdomain.com
```

### Step 4: Configure Nginx

```bash
nano /etc/nginx/sites-available/bookme
```

```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    # Frontend static files
    root /var/www/bookme/frontend/dist;
    index index.html;

    # Gzip compression
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;
    gzip_min_length 1000;

    # Cache static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # API proxy
    location /api/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        client_max_body_size 50M;
    }

    # WebSocket proxy
    location /ws/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host $host;
    }

    # SPA fallback
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

```bash
# Enable site
ln -s /etc/nginx/sites-available/bookme /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default

# Test and restart
nginx -t && systemctl restart nginx
```

### Step 5: Setup PM2

```bash
cd /var/www/bookme/backend

# Create ecosystem file
pm2 init
# Edit ecosystem.config.js:
nano ecosystem.config.js
```

```javascript
module.exports = {
  apps: [{
    name: 'bookme',
    script: './server.js',
    cwd: '/var/www/bookme/backend',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '512M',
    env: {
      NODE_ENV: 'production',
      PORT: 3001
    },
    error_file: '/var/log/bookme/error.log',
    out_file: '/var/log/bookme/out.log',
    log_file: '/var/log/bookme/combined.log',
    time: true
  }]
};
```

```bash
# Create log directory
mkdir -p /var/log/bookme

# Start application
pm2 start ecosystem.config.js

# Save PM2 config
pm2 save

# Setup auto-start on boot
pm2 startup systemd
# Run the command it outputs, then:
pm2 save

# Verify running
pm2 status
pm2 logs bookme
```

### Step 6: Firewall

```bash
# Enable firewall
ufw allow 22/tcp      # SSH
ufw allow 80/tcp      # HTTP
ufw allow 443/tcp     # HTTPS
ufw enable
```

---

## 3. Shared Hosting (cPanel)

### Prerequisites
- cPanel with Node.js support (or SSH access)
- Node.js 18+ available

### Step 1: Upload Files

```bash
# From your local machine
# Upload via FTP/SFTP to public_html/ or a subdirectory
# Maintain this structure:
public_html/
├── index.html          (from frontend/dist/)
├── assets/             (from frontend/dist/assets/)
├── api/                (backend/ directory)
│   ├── server.js
│   ├── package.json
│   ├── data/           (create, 755 permissions)
│   ├── uploads/        (create, 755 permissions)
│   ├── backups/        (create, 755 permissions)
│   └── .env
```

### Step 2: Setup via cPanel

1. Login to cPanel
2. Go to **Setup Node.js App** (or **Application Manager**)
3. Create application:
   - Node.js version: 18+
   - Application mode: Production
   - Application root: `public_html/api`
   - Application URL: yourdomain.com
   - Application startup file: `server.js`

4. Install dependencies:
```bash
# Via cPanel Terminal
cd public_html/api
npm install --production
```

5. Create .env file:
```bash
cd public_html/api
nano .env
# Paste your environment variables
```

### Step 3: Configure .htaccess

```apache
# In public_html/.htaccess
RewriteEngine On

# API proxy to Node.js
RewriteRule ^api/(.*)$ http://localhost:3001/api/$1 [P,L]

# Frontend SPA fallback
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^ index.html [L]
```

### Step 4: Cron Jobs (Backups)

```
# In cPanel → Cron Jobs → Add New Cron Job
# Daily at 2:00 AM
0 2 * * * cd /home/username/public_html/api && /usr/local/bin/node server.js -e "require('./services/backup-service.js')" >/dev/null 2>&1
```

---

## 4. Docker

### Dockerfile

```dockerfile
# backend/Dockerfile
FROM node:20-alpine

WORKDIR /app

# Install dependencies
COPY backend/package*.json ./
RUN npm ci --production

# Copy application
COPY backend/ ./

# Create data directories
RUN mkdir -p data uploads backups

# Expose port
EXPOSE 3001

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3001/api/health', (r) => { process.exit(r.statusCode === 200 ? 0 : 1); })"

# Start application
CMD ["node", "server.js"]
```

### Docker Compose

```yaml
# docker-compose.yml
version: '3.8'

services:
  bookme:
    build: .
    ports:
      - "3001:3001"
    volumes:
      - ./data:/app/data
      - ./uploads:/app/uploads
      - ./backups:/app/backups
    environment:
      - NODE_ENV=production
      - JWT_SECRET=${JWT_SECRET}
      - SMTP_HOST=${SMTP_HOST}
      - SMTP_PORT=${SMTP_PORT}
      - SMTP_USER=${SMTP_USER}
      - SMTP_PASS=${SMTP_PASS}
      - EMAIL_FROM=${EMAIL_FROM}
      - PORT=3001
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "node", "-e", "require('http').get('http://localhost:3001/api/health')"]
      interval: 30s
      timeout: 5s
      retries: 3
```

### Deploy with Docker

```bash
# Build and start
docker compose up -d --build

# View logs
docker compose logs -f bookme

# Stop
docker compose down

# Backup volumes
docker run --rm -v bookme_data:/data -v $(pwd):/backup alpine tar czf /backup/data.tar.gz /data
```

---

## 5. Cloud Platforms

### Railway

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login and deploy
railway login
railway init
railway up
```

Add environment variables via Railway dashboard.

### Render

1. Connect GitHub repository
2. Create new Web Service
3. Build command: `cd backend && npm install`
4. Start command: `cd backend && node server.js`
5. Add environment variables in dashboard
6. Add persistent disk for `data/`, `uploads/`, `backups/`

### Fly.io

```bash
# Install flyctl
curl -L https://fly.io/install.sh | sh

# Deploy
fly launch
# Choose: Node.js app
# Set volume for data persistence
fly volumes create bookme_data --size 1

# Set secrets
fly secrets set JWT_SECRET=... SMTP_HOST=...

# Deploy
fly deploy
```

### DigitalOcean App Platform

1. Connect GitHub repo
2. Select backend/ as component
3. Run command: `npm start`
4. HTTP port: 3001
4. Add environment variables
5. Add persistent storage (1GB volume)

---

## 6. Post-Deployment Checklist

- [ ] Change default admin password
- [ ] Configure SMTP for email notifications
- [ ] Set up SSL certificate
- [ ] Configure CORS_ORIGIN
- [ ] Test booking flow end-to-end
- [ ] Test WhatsApp integration
- [ ] Verify backup is running
- [ ] Set up monitoring (UptimeRobot, Pingdom)
- [ ] Configure rate limits
- [ ] Test file uploads
- [ ] Verify WebSocket connection
- [ ] Check audit logs are recording
- [ ] Set up cron for cleanup tasks
- [ ] Configure VAPID keys for push notifications
- [ ] Test payment webhook (Stripe)
- [ ] Review error logs

---

## 7. SSL Configuration

### Let's Encrypt (Recommended)

```bash
# Install Certbot
apt install -y certbot python3-certbot-nginx

# Get certificate
certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Auto-renewal (certbot handles this automatically)
# Test renewal:
certbot renew --dry-run
```

### Cloudflare SSL

1. Add domain to Cloudflare
2. Change nameservers
3. Set SSL/TLS to "Full (strict)"
4. Enable "Always Use HTTPS"

---

## 8. Scaling & Performance

### Vertical Scaling
```bash
# Increase PM2 instances (cluster mode)
pm2 scale bookme 4
```

### Horizontal Scaling

For multiple servers, add Redis for shared session state:

```bash
npm install connect-redis redis
```

### Database Optimization

```sql
-- Enable WAL mode for better concurrency
PRAGMA journal_mode = WAL;

-- Vacuum periodically
VACUUM;

-- Analyze for query optimization
ANALYZE;

-- Create indexes for common queries
CREATE INDEX IF NOT EXISTS idx_bookings_page_date ON bookings(page_id, date);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_contacts_email ON contacts(email);
CREATE INDEX IF NOT EXISTS idx_audit_admin ON audit_log(admin_id, created_at);
```

### CDN for Static Assets

```nginx
# Upload frontend/dist to Cloudflare R2 or similar
# Set CNAME to CDN endpoint
# Update CORS to allow CDN origin
```

### Monitoring

```bash
# PM2 monitoring
pm2 install pm2-server-monit

# Log rotation
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size    50M
pm2 set pm2-logrotate:retain      14
```

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Port already in use | `lsof -ti:3001 \| xargs kill` then restart |
| Permission denied (uploads/) | `chmod 755 uploads/ backups/ data/` |
| JWT_SECRET missing | Add to .env: `JWT_SECRET=$(openssl rand -base64 32)` |
| SMTP connection failed | Check SMTP credentials, enable "less secure apps" |
| Frontend 404 on refresh | Ensure Nginx SPA fallback is configured |
| Database locked | Run `PRAGMA journal_mode=WAL;` |
| High memory usage | Reduce PM2 instances or increase server RAM |
| Slow queries | Add indexes, enable WAL mode, run ANALYZE |

---

## Backup Strategy

### Automated (Daily)
```bash
# Already configured in backup-service.js
# Runs daily at 2 AM via node-cron
# 7-day retention policy
```

### Manual Backup
```bash
# Create backup
curl -X POST http://localhost:3001/api/admin/backups/create \
  -H "Authorization: Bearer $TOKEN"

# Download backup
scp root@server:/var/www/bookme/backups/bookme-backup-*.db ./backups/
```

### Restore
```bash
# Upload backup to server
scp ./bookme-backup.db root@server:/var/www/bookme/backups/

# Restore via API
curl -X POST http://localhost:3001/api/admin/backups/restore/bookme-backup.db \
  -H "Authorization: Bearer $TOKEN"

# Or manually:
cp /var/www/bookme/backups/bookme-backup.db /var/www/bookme/data/bookme.db
pm2 restart bookme
```
