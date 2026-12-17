# BookMe Landing Platform — Deployment Guide

Complete platform for creating customizable landing pages with chat wizard, WhatsApp integration, booking, scheduling, and an admin panel.

## What's Included

- **Landing Page Builder** — drag-and-drop sections, themes, animations
- **Form Wizard** — multi-step forms with chat wizard mode
- **Booking & Calendar** — time slots, availability, confirmation, reminders
- **WhatsApp Integration** — contacts, templates, flows, QR codes, webhook
- **Video Meetings** — Google Meet trigger, Jitsi embed, join link sharing
- **Notifications** — email, SMS, WhatsApp, in-app with prior alert scheduling
- **Admin Panel** — full customization of every element, roles, audit logs
- **CRM** — leads, deals, contacts, companies, tasks, calendar, reports
- **Marketing** — campaigns, automations, sequences, A/B testing
- **E-Commerce** — products, coupons, taxes, invoices, shipments
- **CMS** — blog, products gallery, media library
- **SEO, Analytics, Webhooks, PWA, i18n** — full featured

## Prerequisites

- Node.js 18+ and npm
- SQLite (built into better-sqlite3, no separate install)
- Internet for npm install
- Optional: WhatsApp Business API account, email SMTP credentials

## Quick Start

### 1. Install

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure Environment

```bash
# In backend/, copy the example env file
cp .env.example .env
# Edit .env with your settings (see below)
```

Required env vars:
```
PORT=3001
JWT_SECRET=your-very-long-random-secret-here
# Optional (for email notifications)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
# Optional (WhatsApp Business API)
WA_API_URL=https://graph.facebook.com/v17.0
WA_PHONE_ID=your-phone-id
WA_TOKEN=your-whatsapp-token
# Optional (Google Meet)
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-client-secret
```

### 3. Run

```bash
# Terminal 1 — Backend
cd backend
npm start

# Terminal 2 — Frontend
cd frontend
npm run dev
```

Open http://localhost:5173 for the admin panel, and visit any landing page slug at `/p/your-slug`.

## Production Deployment

### Option A: Single VPS (Ubuntu 22.04+)

```bash
# 1. Install Node.js
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo bash -
sudo apt-get install -y nodejs

# 2. Clone your project
git clone <your-repo-url> /opt/bookme-landing
cd /opt/bookme-landing

# 3. Install both
cd backend && npm install --production && cd ..
cd frontend && npm install && npm run build && cd ..

# 4. Configure
cp backend/.env.example backend/.env
nano backend/.env  # set JWT_SECRET, SMTP, etc.

# 5. Start with PM2
sudo npm install -g pm2
cd backend
pm2 start server.js --name bookme-backend
pm2 startup
pm2 save
```

Add Nginx reverse proxy (recommended):

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    # Admin + API
    location /api/ {
        proxy_pass http://localhost:3001/api/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
    }
    location /uploads/ {
        proxy_pass http://localhost:3001/uploads/;
    }
    location /ws/ {
        proxy_pass http://localhost:3001/ws/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
    }
    location / {
        root /opt/bookme-landing/frontend/dist;
        try_files $uri /index.html;
    }
}
```

SSL with Let's Encrypt:
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

### Option B: Shared Hosting (cPanel)

**Backend:**
1. Upload the `backend/` folder contents to a subdirectory
2. Run `npm install --production` via SSH or cPanel Terminal
3. In cPanel → Setup Node.js App, point to `backend/server.js`
4. Set environment variables in the cPanel env editor
5. Run the app (it will auto-start)

**Frontend:**
1. Run `npm run build` locally (or on the server)
2. Upload `frontend/dist/` contents to `public_html/admin/`
3. Your admin panel is at yourdomain.com/admin/

API calls from the admin will automatically hit the backend via the Node.js app subdomain or configure the API proxy in cPanel.

### Option C: Docker

```bash
# Using docker-compose
docker-compose up -d
```

```yaml
# docker-compose.yml (if not present)
version: '3.8'
services:
  backend:
    build: ./backend
    ports: ["3001:3001"]
    volumes: ["./backend/data:/app/data"]
    environment:
      - JWT_SECRET=${JWT_SECRET}
      - SMTP_HOST=${SMTP_HOST}
      - SMTP_USER=${SMTP_USER}
      - SMTP_PASS=${SMTP_PASS}
    restart: always

  frontend:
    build: ./frontend
    ports: ["80:80"]
    depends_on: [backend]
    restart: always
```

Create `backend/Dockerfile`:
```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
EXPOSE 3001
CMD ["node", "server.js"]
```

Create `frontend/Dockerfile`:
```dockerfile
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
```

Create `frontend/nginx.conf`:
```nginx
server {
    listen 80;
    root /usr/share/nginx/html;
    index index.html;
    location / {
        try_files $uri $uri/ /index.html;
    }
    location /api/ { proxy_pass http://backend:3001/api/; }
    location /uploads/ { proxy_pass http://backend:3001/uploads/; }
}
```

### Option D: VPS with Vercel (frontend) + Railway/Render (backend)

**Backend on Railway:**
1. Push backend to GitHub
2. Connect Railway, deploy from GitHub
3. Set env vars in Railway dashboard
4. Deploy

**Frontend on Vercel:**
1. Push frontend to GitHub
2. Connect Vercel, set root to `frontend/`
3. Set `REACT_APP_API_URL` to your Railway backend URL
4. Deploy

### Option E: Cloudflare Pages + Cloudflare Workers

For Workers backend (requires converting Express to Hono/Workers format), or use Cloudflare Pages with Functions for the backend API.

## Post-Installation

1. Open the admin panel
2. Login with default credentials or create admin via the setup wizard
3. Create your first landing page
4. Customize sections, forms, booking, WhatsApp
5. Publish and share the link

## Security Notes

- Change the default `JWT_SECRET` to a long random string (use `openssl rand -hex 32`)
- Enable HTTPS with Let's Encrypt (certbot)
- For production, set `NODE_ENV=production`
- Restrict file upload size in the backend if needed
- Enable rate limiting in production (nginx or cloudflare)

## No-Code Setup

The admin panel includes:
- One-click page creation from templates
- Visual section editor (drag to reorder, click to edit)
- Form builder (add fields, set validation, style)
- Booking calendar (set availability, time slots)
- WhatsApp setup (connect number, upload contacts, create flows)
- Notification center (email, SMS, WhatsApp templates)
- Theme editor (colors, fonts, animations)
- Roles & permissions (admin, editor, viewer)
- Export/Import (backup all data)

## Support

Check logs:
```bash
# Backend
pm2 logs bookme-backend
tail -f backend/data/logs/app.log

# Frontend build errors
npm run build 2>&1
```

## Troubleshooting

**Port already in use:**
```bash
sudo lsof -i :3001
sudo kill -9 <PID>
```

**Database locked (better-sqlite3 WAL):**
```bash
cd backend/data
ls -la *.db-wal
rm -f bookme.db-wal bookme.db-shm
```

**Frontend shows blank page:**
- Check browser console for JS errors
- Ensure backend is running on port 3001
- Check that `REACT_APP_API_URL` is correct
