# BookMe Landing Platform — Quick Setup Guide

## What is this?
A complete business platform with: landing pages, booking, CRM, e-commerce, social media management, SEO, omnichannel communication, and a 360° customer view.

## Before You Start
- Your computer or server must have Node.js 18+ installed.
- A web browser.
- 10 minutes of your time.

## Installation (Choose One)

### Option A: Double-Click (Windows)
1. Double-click `install.bat`
2. Wait for it to finish
3. A password will appear in the console — write it down
4. Open http://localhost:3001 in your browser
5. Login with `admin@bookme.local` and the password from step 3

### Option B: Terminal (macOS / Linux)
1. Open Terminal
2. Navigate to the project folder:
   ```
   cd ~/Downloads/bookme-landing
   ```
3. Run the installer:
   ```
   bash install.sh
   ```
4. A password will appear in the terminal — write it down
5. Open http://localhost:3001 in your browser
6. Login with `admin@bookme.local` and the password

### Option C: Cloud / VPS (Ubuntu/Debian)
```bash
# 1. Upload files to /var/www/bookme-landing/
# 2. Run:
sudo bash install.sh

# 3. Run as service:
sudo npm install -g pm2
pm2 start server.js --name bookme
pm2 save
pm2 startup

# 4. Access via: http://YOUR_SERVER_IP:3001
```

### Option D: Docker
```bash
# Coming in next update — currently use Option A/B/C
```

## First Steps (5 Minutes)

### 1. Change Your Password
- Go to Settings → Admin Settings
- Click "Change Password"
- Enter the default password from first login, then your new password

### 2. Select Your Industry
- Go to Settings → Industry Setup
- Pick your industry (Healthcare, Real Estate, E-commerce, etc.)
- This auto-configures: form fields, booking types, CRM stages, tax rules, social templates

### 3. Create Your First Landing Page
- Go to "Page Templates"
- Click "New Page"
- Pick a template for your industry
- Edit text, images, colors
- Click "Publish"
- Your page is live at: http://localhost:3001/page/your-page-slug

### 4. Connect Social Media
- Go to "Social Media"
- Click "Connect Account" on each platform you use
- Follow the OAuth login (Facebook, Instagram, LinkedIn, etc.)
- Post, schedule, and see analytics — all in one place

### 5. Set Up E-Commerce (if needed)
- Go to "E-Commerce" → "Settings"
- Add your payment gateway (Razorpay/Stripe/PayU)
- Add GST rates for your state
- Create product categories
- Add your first product

## Using the Platform

### Left Sidebar = Everything You Need
| Menu Item | What It Does |
|-----------|-------------|
| Dashboard | Overview of all your stats |
| Pages | Create and manage landing pages |
| Leads | People who filled your forms |
| Bookings | Appointments and reservations |
| Customers | Your customer database |
| Social Media | Post and schedule on 8 platforms |
| Social Advanced | AI auto-reply, DMs, workflows |
| Omnichannel | Email, SMS, WhatsApp, Push unified |
| CRM 360° | Complete customer intelligence |
| E-Commerce | Products, orders, payments |
| SEO Suite | Search engine optimization |
| Analytics | Reports and insights |
| Marketing | Email, SMS, WhatsApp campaigns |
| Inventory | Stock and warehouse management |
| POS | Point of sale |
| Settings | Configure everything |

### Creating a Landing Page — Step by Step
1. Click "Page Templates" in sidebar
2. Click "+ New Page"
3. Choose a template (industry-specific)
4. Click "Customize" to edit sections
5. For each section: change text, images, buttons
6. Click "SEO" tab to set Google search preview
7. Click "Publish" when ready
8. Share the link anywhere

### Managing Bookings
1. Click "Bookings" in sidebar
2. Set your services and time slots in Settings
3. Share your booking link
4. Customers book automatically
5. You get email + WhatsApp notification
6. Calendar link sent to customer

### Social Media Posting
1. Click "Social Media"
2. Select platforms to post on (Facebook, Instagram, etc.)
3. Write your post
4. Add images/video
5. Click "Schedule" to set a date/time
6. Or click "Publish Now"

### Receiving Customer Messages
1. Go to "Social Advanced" → "DMs"
2. Or "Omnichannel" → Unified Inbox
3. All messages from: Facebook, Instagram, WhatsApp, email, SMS
4. They all appear in one conversation list
5. Click any conversation to reply

### Creating a Marketing Campaign
1. Click "Marketing"
2. Select campaign type: Email / SMS / WhatsApp
3. Choose who to send to (a "Segment")
4. Write message or pick template
5. Schedule or send now
6. View results in Analytics

### Viewing Reports
1. Click "Analytics"
2. See: Website visitors, Sales, Social media stats, SEO rankings
3. All in one dashboard
4. Pick date range: Last 7 days / 30 days / 90 days

## Industry Setup Wizard
On first login, you'll see a setup wizard:
1. Enter your business name
2. Pick your industry
3. The platform auto-configures:
   - Form fields (what info to collect from customers)
   - Booking types (what services you offer)
   - CRM stages (how to track your customers)
   - Social templates (pre-written posts)
   - Tax rules (GST/VAT)
   - SEO settings

## Social Media — All Platforms
- **Facebook**: Page posts, stories, events
- **Instagram**: Posts, stories, reels
- **LinkedIn**: Posts, articles
- **YouTube**: Video uploads, shorts
- **Twitter/X**: Posts, threads
- **Pinterest**: Pins, boards
- **TikTok**: Short videos
- **WhatsApp Business**: Broadcasts, catalog

Connect all of them from "Social Media" → "Accounts".

## Omnichannel — All Communication Channels
- **Email**: Newsletter, transactional, automated
- **SMS**: Bulk, transactional, reminders
- **WhatsApp**: Business API, chatbots, broadcasts
- **Push Notifications**: Web, mobile
- **Voice Calls**: Logs, IVR, transcription
- **In-App Chat**: Live chat widget on your site
- **Social DMs**: Facebook, Instagram, Twitter messages

All appear in one unified inbox.

## CRM 360° — Complete Customer View
Every customer has:
- Contact info (email, phone, social accounts)
- Order history
- Booking history
- All messages (across all channels)
- Lead score (how likely to buy)
- CLV prediction (how much they'll spend)
- Churn risk (how likely to leave)
- AI insights (what to do next)

## E-Commerce Features
- Products with variants (size, color, etc.)
- Shopping cart and checkout
- 5 payment gateways: Razorpay, Stripe, PayU, Cashfree, PayPal
- Automatic GST calculation
- Coupons and discounts
- Order tracking
- Returns and refunds
- Customer reviews

## SEO & Search Console
- Auto-generate meta tags for Google
- Schema.org structured data (rich results)
- Keyword rank tracking
- Google Search Console integration
- Sitemap generation
- Site audit with scoring
- Backlink monitoring

## Analytics & Reports
- Website: visitors, page views, bounce rate
- E-Commerce: revenue, orders, conversion rate
- Social: engagement, followers, reach
- CRM: leads, deals, pipeline
- SEO: rankings, organic traffic
- All in one dashboard

## Troubleshooting

### "Cannot connect to database"
→ Make sure the `data/` folder exists and is writable.

### "Port 3001 already in use"
→ Change `PORT=3001` to `PORT=3002` in your `.env` file.

### "JWT_SECRET is required"
→ Your `.env` file is missing. Run the installer again.

### "Forgot my admin password"
→ Delete `data/bookme.db` file and restart. A new admin will be created with a fresh password shown in console.

### "Social media posts not publishing"
→ Make sure you've connected the account and the access token hasn't expired. Re-connect from Social Media → Accounts.

## Getting Help
- Full API docs: See `backend/routes/`
- Component docs: See `frontend/src/`
- Deployment: See `DEPLOY.md`
