# Google Business Profile + Microsoft 365 + Cloud Storage + Workflow Engine

## Google Business Profile Integration

### What it does
Full management of your Google Business Profile (formerly Google My Business):
- Reviews management (read, reply, flag, auto-reply)
- Post scheduling (Updates, Events, Offers, Products)
- Q&A management (read, answer, auto-answer)
- Performance insights (views, clicks, calls, directions)
- Media management (photos, videos)
- Workflow automation on Google events

### Setup (3 clicks)

1. **Connect** — Go to Admin Panel → Google Business → Click "Connect Account"
2. **Login** — You'll be redirected to Google. Login with your Google Business Profile owner email.
3. **Approve** — Click "Allow" to grant the app permission to manage your profile.

That's it. No API keys, no config files, no technical setup.

### Features

**Posts**
- Schedule posts in advance (set date/time, it auto-publishes)
- Post types: Update, Event, Offer, Product
- Industry-specific templates (auto-suggests post content for your industry)
- CTA buttons: Book, Buy, Learn More, Sign Up, Call, etc.
- Add images/videos
- Publish Now or Schedule
- View analytics per post (views, clicks, call clicks, direction requests)

**Reviews**
- All reviews appear in your dashboard in real-time
- Reply to reviews directly from the platform
- Star rating display
- Sentiment analysis (positive/neutral/negative)
- Bulk reply: select multiple reviews, write one message, send to all
- Auto-reply settings: AI-powered replies to positive/negative reviews
- Industry-specific reply templates
- Review analytics: average rating, reviews per month

**Q&A**
- See all questions customers ask about your business
- Answer them directly
- Auto-answer for common questions
- Bulk answer mode

**Insights**
- Views over time (last 30/90 days)
- Phone calls, direction requests, website clicks
- Search terms that bring customers to your profile
- Day of week breakdown
- Device breakdown (mobile vs desktop)
- Period comparison (this month vs last month)

**Workflows**
- "New negative review" → auto-reply + alert manager + create CRM task
- "New positive review" → auto-thank + CRM log
- "New question" → auto-answer if FAQ match
- "Post published" → share to social media

### API Routes (66 endpoints)
- Accounts: 8 routes
- Posts: 14 routes (CRUD, publish, cancel, bulk schedule, analytics)
- Reviews: 14 routes (CRUD, reply, bulk reply, by-rating, analytics, sentiment)
- Q&A: 10 routes (CRUD, unanswered, answer, bulk answer)
- Insights: 8 routes (daily, weekly, monthly, by-metric, comparison, sync)
- Workflows: 10 routes (CRUD, run, logs, toggle, templates)
- Media: 10 routes (CRUD, upload, bulk upload, categories, reorder, sync)
- Attributes: 6 routes (CRUD, sync from Google)

---

## Microsoft 365 Integration

### What it does
Full Microsoft 365 integration — Outlook email, Teams, OneDrive/SharePoint, Microsoft Bookings, Calendar, Tasks:

**Outlook Email**
- Send/receive emails from your Outlook account
- Send with attachments
- Reply/forward
- Browse inbox, sent, drafts
- Industry templates for common emails

**Calendar**
- Sync bookings with your Outlook calendar
- Create calendar events
- Auto-generate Teams meeting links
- Recurring events
- Availability check
- 1-click "add to calendar" for customers

**OneDrive / SharePoint**
- Upload files to cloud storage
- Create folders
- Search files
- Share files with link
- Auto-backup invoices/reports to cloud
- Sync with other storage providers

**Teams**
- Send Teams messages
- Create group chats
- Notify team members
- Meeting scheduling

**Microsoft Bookings**
- Sync bookings with Microsoft Bookings
- Staff availability
- Auto-confirm bookings

**To-Do Tasks**
- Create tasks from CRM
- Assign to team members
- Set reminders
- Mark complete

### Setup (3 clicks)

1. **Connect** — Go to Admin Panel → Microsoft 365 → Click "Connect"
2. **Login** — Login with your Microsoft/Office 365 account
3. **Approve** — Click "Allow" for the requested permissions

### API Routes (72 endpoints)
- Accounts: 8
- OAuth: 4
- Email: 10
- Calendar: 12
- Files: 14
- Teams: 10
- Bookings: 8
- Tasks: 8
- Workflows: 10

---

## Cloud Storage Integration

### What it does
Connect ANY cloud storage provider — upload, sync, share, manage files:

**Supported Providers:**
- Amazon S3 (and compatible: DigitalOcean Spaces, Wasabi, MinIO, Backblaze B2)
- Cloudinary (CDN for images/videos)
- Google Drive
- Microsoft OneDrive
- Dropbox (coming soon)

### Features
- Connect multiple providers simultaneously
- One-click connection (enter credentials, done)
- Upload files from any module
- Sync rules: auto-upload uploads/ folder to S3/Cloudinary
- Generate share links with optional password and expiry
- File management: upload, rename, move, delete, search
- Usage tracking: storage used, bandwidth, API requests
- Webhook notifications on file changes

### Setup (2 minutes)

1. **S3** — Go to AWS → IAM → Create User → Copy Access Key + Secret Key → Paste in platform
2. **Cloudinary** — Go to Cloudinary Dashboard → Copy Cloud Name + API Key → Paste in platform
3. **Google Drive** — Click "Connect" → Google OAuth → Done
4. **OneDrive** — Click "Connect" → Microsoft OAuth → Done

### API Routes (36 endpoints)
- Accounts: 5
- Files: 6 (list, get, upload, link, delete, preview)
- Sync Rules: 3
- Links: 3
- Usage: 1
- Webhooks: 1
- Provider connections: 4

---

## Universal Workflow Engine

### What it does
Connect ALL services together with visual workflow automation. One trigger → many actions across multiple services.

### 8 Pre-Built Templates

1. **New Booking → Calendar + Email + SMS + WhatsApp + CRM**
   - When a booking is made:
     - Creates calendar event (Outlook)
     - Sends confirmation email
     - Sends WhatsApp message
     - Sends SMS
     - Updates CRM contact

2. **Negative Review → Auto-Reply + Alert + CRM Task**
   - When a negative review appears on Google:
     - Auto-replies with apology
     - Sends Slack/Teams alert
     - Creates high-priority CRM task

3. **New Lead → Score + Segment + Nurture + Email + WhatsApp**
   - When a lead is captured:
     - Calculates lead score
     - Assigns to segment
     - Sends welcome email
     - Sends WhatsApp welcome
     - Enrolls in nurturing sequence

4. **Order Placed → Payment + Invoice + Cloud + Email + SMS**
   - When an order is placed:
     - Processes payment
     - Generates invoice
     - Uploads invoice to cloud storage
     - Sends confirmation email with attachment
     - Sends SMS tracking link

5. **Social Mention → CRM + Auto-Reply + Log**
   - When your brand is mentioned on social:
     - Looks up contact in CRM
     - Auto-replies to the mention
     - Logs interaction in CRM

6. **Weekly Report → PDF → Cloud + Email**
   - Every week:
     - Generates analytics PDF
     - Uploads to cloud storage
     - Emails to team

7. **Booking Reminder → Multi-Channel**
   - 24 hours before booking:
     - WhatsApp reminder
     - Email reminder
     - SMS reminder

8. **High Churn Risk → Re-engagement**
   - When churn risk is detected:
     - Gets contact info
     - Sends win-back email
     - Sends WhatsApp offer
     - Creates follow-up task

### How It Works

```
Trigger → Condition Check → Action 1 → Action 2 → Action 3 → ... → Done
```

**Trigger Types:**
- booking_created, booking_cancelled, booking_reminder
- lead_created, lead_scored, churn_risk_high
- order_placed, order_shipped, order_delivered
- review_positive, review_negative, review_new
- social_mention, social_comment, new_follower
- post_published, campaign_started
- schedule_daily, schedule_weekly, schedule_monthly
- webhook_received (external trigger)

**Action Types (40+):**
- email_send (via Outlook/SendGrid/Mailgun)
- sms_send (via Twilio)
- whatsapp_send
- push_send
- calendar_create (Outlook)
- calendar_event (Google Calendar)
- storage_upload
- crm_update, crm_create_task, crm_calculate_score, crm_enroll_nurture
- google_reply, google_post, google_sync
- social_auto_reply, social_schedule_post
- payment_process, invoice_generate
- analytics_generate
- notification (Teams, Slack, in-app)
- webhook (call external URL)
- wait (pause for X minutes)
- branch (conditional logic)
- teams_notify, teams_create_chat

### Custom Workflow Builder
1. Click "Workflows" in sidebar
2. Click "+ New Workflow"
3. Name it + pick a trigger
4. Add actions one by one (each is a step card)
5. Set delays between steps
6. Activate
7. Done

### API Routes (38 endpoints)
- Workflows: 6 (CRUD + toggle)
- Run: 2 (run, runs list)
- Logs: 2 (logs list)
- Templates: 3 (list, use, industries)
- Integrations: 4 (CRUD + test)
- Webhooks: 2 (register, trigger)

---

## Cross-Service Data Flow

This is how all services connect through the workflow engine and CRM:

```
Customer Action Flow:
───────────────────────────────────────────────────────────
Landing Page Form
    ↓
CRM (contact created, deduplicated, scored)
    ↓
Workflow Triggered (new_lead)
    ↓
├─→ Outlook: Send welcome email
├─→ WhatsApp: Send welcome message
├─→ Calendar: Schedule follow-up call
├─→ Social Media: Enroll in nurturing sequence
├─→ OneDrive: Create customer folder
└─→ Teams: Notify sales team


Booking Flow:
───────────────────────────────────────────────────────────
Booking Form / Calendar
    ↓
Booking Confirmed
    ↓
Workflow Triggered (booking_created)
    ↓
├─→ Outlook: Calendar event + meeting link
├─→ WhatsApp: Confirmation + reminder
├─→ SMS: Confirmation message
├─→ Google Calendar: Add event
├─→ CRM: Update last_booking_at
├─→ Cloud Storage: Save booking record
└─→ Email: Confirmation with .ics attachment


Order Flow:
───────────────────────────────────────────────────────────
E-Commerce Checkout
    ↓
Order Placed
    ↓
Workflow Triggered (order_placed)
    ↓
├─→ Payment: Process via Razorpay/Stripe
├─→ Invoice: Generate PDF
├─→ Cloud Storage: Upload invoice
├─→ Outlook: Send confirmation + attachment
├─→ SMS: Tracking link
├─→ CRM: Update total_orders, total_revenue
└─→ Analytics: Record revenue event


Review Flow:
───────────────────────────────────────────────────────────
Google Business: New Review
    ↓
Workflow Triggered (review_negative)
    ↓
├─→ Google: Auto-reply with apology
├─→ Teams: Alert manager
├─→ CRM: Create follow-up task
├─→ Email: Send to management
└─→ Social Media: Monitor sentiment
```

---

## Connection Setup (One Click Per Service)

| Service | Connection Steps | Time |
|---------|-----------------|------|
| Google Business Profile | Click "Connect" → Google OAuth → Allow | 30 seconds |
| Microsoft 365 | Click "Connect" → Microsoft OAuth → Allow | 30 seconds |
| Google Drive | Click "Connect" → Google OAuth → Allow | 30 seconds |
| OneDrive | Click "Connect" → Microsoft OAuth → Allow | 30 seconds |
| Amazon S3 | Paste Access Key + Secret Key + Bucket | 1 minute |
| Cloudinary | Paste Cloud Name + API Key | 30 seconds |
| WhatsApp Business | Paste API Token + Phone Number ID | 1 minute |
| Razorpay/Stripe/PayU | Paste API Key + Secret | 1 minute each |

All connections are stored securely (encrypted in database).

## Storage Access (No Hassles)

All file operations are unified:
- Upload from ANY module (products, invoices, media, forms)
- Files automatically sync to connected cloud storage
- Share links: right-click → "Get Link" → copy URL
- Organized by: module name / date / file type
- Search across ALL storage providers

## Environment Variables (For Cloud Deployment)

```env
# Required
JWT_SECRET=your_64_char_random_secret_here

# Optional (for production)
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
MICROSOFT_CLIENT_ID=your_ms_client_id
MICROSOFT_CLIENT_SECRET=your_ms_client_secret
AWS_ACCESS_KEY=your_s3_key
AWS_SECRET_KEY=your_s3_secret
AWS_REGION=us-east-1
AWS_BUCKET=your-bucket
CLOUDINARY_CLOUD_NAME=your_name
CLOUDINARY_API_KEY=your_key
CLOUDINARY_API_SECRET=your_secret
RAZORPAY_KEY_ID=your_key
RAZORPAY_KEY_SECRET=your_secret
STRIPE_SECRET_KEY=your_key
STRIPE_WEBHOOK_SECRET=your_webhook_secret
SENDGRID_API_KEY=your_sendgrid_key
TWILIO_ACCOUNT_SID=your_sid
TWILIO_AUTH_TOKEN=your_token
TWILIO_WHATSAPP_NUMBER=+14155238886
```

## Database Tables Added This Session

| Table | Module | Purpose |
|-------|--------|---------|
| google_business_accounts | Google Business | OAuth accounts |
| google_business_posts | Google Business | Scheduled/published posts |
| google_business_reviews | Google Business | Reviews management |
| google_business_qa | Google Business | Q&A management |
| google_business_insights | Google Business | Performance metrics |
| google_business_workflows | Google Business | Google-specific workflows |
| google_business_media | Google Business | Photos/videos |
| google_business_attributes | Google Business | Business attributes |
| ms365_accounts | MS 365 | OAuth accounts |
| ms365_emails | MS 365 | Email storage |
| ms365_calendar_events | MS 365 | Calendar sync |
| ms365_files | MS 365 | OneDrive/SharePoint files |
| ms365_teams_chats | MS 365 | Teams chat threads |
| ms365_teams_messages | MS 365 | Teams messages |
| ms365_bookings | MS 365 | MS Bookings sync |
| ms365_todo_tasks | MS 365 | To-Do tasks |
| ms365_workflows | MS 365 | MS-specific workflows |
| cloud_storage_accounts | Storage | Provider accounts |
| cloud_storage_files | Storage | File metadata |
| cloud_storage_links | Storage | Share links |
| cloud_storage_sync_rules | Storage | Auto-sync configs |
| cloud_storage_webhooks | Storage | Change notifications |
| cloud_storage_usage | Storage | Usage tracking |
| workflows | Engine | Workflow definitions |
| workflow_runs | Engine | Execution history |
| workflow_templates | Engine | Pre-built templates |
| workflow_logs | Engine | Debug logs |
| workflow_schedules | Engine | Cron schedules |
| workflow_webhooks | Engine | External triggers |
| workflow_integrations | Engine | Service connections |

**Total: 28 new tables this session**
