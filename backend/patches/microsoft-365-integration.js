/**
 * MICROSOFT 365 INTEGRATION
 * Outlook email, OneDrive storage, SharePoint, Microsoft Teams,
 * Microsoft Bookings, Outlook Calendar, To-Do tasks.
 * Full OAuth2 flow (Microsoft Graph) and automation.
 */
const crypto = require('crypto');

// ─── Encryption helpers ────────────────────────────────────────────────────
function encryptField(data) {
  if (!data) return '';
  const iv = crypto.randomBytes(16).toString('hex');
  const key = crypto.createHash('sha256')
    .update(process.env.ENCRYPTION_KEY || 'bookme-default-key').digest();
  const cipher = crypto.createCipheriv('aes-256-cbc', key, Buffer.from(iv, 'hex'));
  let enc = cipher.update(String(data), 'utf8', 'hex');
  enc += cipher.final('hex');
  return iv + ':' + enc;
}

function decryptField(encrypted) {
  if (!encrypted || !encrypted.includes(':')) return encrypted || '';
  const [iv, data] = encrypted.split(':');
  const key = crypto.createHash('sha256')
    .update(process.env.ENCRYPTION_KEY || 'bookme-default-key').digest();
  try {
    const decipher = crypto.createDecipheriv('aes-256-cbc', key, Buffer.from(iv, 'hex'));
    let dec = decipher.update(data, 'hex', 'utf8');
    dec += decipher.final('utf8');
    return dec;
  } catch (_) { return ''; }
}

// ─── Microsoft Graph Configuration ────────────────────────────────────────
const MS_GRAPH_BASE = 'https://graph.microsoft.com/v1.0';
const MS_AUTH_BASE = 'https://login.microsoftonline.com';

const MS_SCOPES = [
  'offline_access',
  'User.Read',
  'User.ReadBasic.All',
  'Mail.Read',
  'Mail.ReadWrite',
  'Mail.Send',
  'Calendars.Read',
  'Calendars.ReadWrite',
  'Files.Read',
  'Files.ReadWrite',
  'Files.Read.All',
  'Sites.Read.All',
  'Sites.ReadWrite.All',
  'OnlineMeetings.ReadWrite',
  'Bookings.ReadWrite.All',
  'Tasks.ReadWrite',
];

function getMSConfig() {
  return {
    client_id: process.env.MS365_CLIENT_ID || '',
    client_secret: process.env.MS365_CLIENT_SECRET || '',
    tenant_id: process.env.MS365_TENANT_ID || 'common',
    redirect_uri: process.env.MS365_REDIRECT_URI
      || (process.env.BASE_URL || 'http://localhost:3001') + '/api/ms365/oauth/callback',
  };
}

// ─── Industry Automations ─────────────────────────────────────────────────
const MS365_INDUSTRY_AUTOMATIONS = {
  healthcare_pharma: [
    { name: 'Save booking to OneDrive', action: 'save_appointment_to_onedrive' },
    { name: 'Send Teams notification to doctor', action: 'teams_notify_staff' },
    { name: 'Create To-Do for follow-up', action: 'create_followup_todo' },
  ],
  real_estate: [
    { name: 'Auto-create SharePoint folder for new lead', action: 'create_sharepoint_folder' },
    { name: 'Save contracts to OneDrive', action: 'onedrive_upload_contract' },
    { name: 'Schedule site visit in Outlook', action: 'outlook_create_sitevisit' },
  ],
  ecommerce_retail: [
    { name: 'Sync invoices to OneDrive', action: 'onedrive_save_invoice' },
    { name: 'Send shipping emails via Outlook', action: 'outlook_send_shipping_email' },
    { name: 'Track order in To-Do', action: 'todo_track_order' },
  ],
  hospitality_hotels: [
    { name: 'Save reservation receipt to OneDrive', action: 'onedrive_save_receipt' },
    { name: 'Teams notify front desk', action: 'teams_notify_frontdesk' },
  ],
  education: [
    { name: 'Create SharePoint class folder', action: 'sharepoint_create_class_folder' },
    { name: 'Outlook invite to class', action: 'outlook_class_invite' },
  ],
  beauty_wellness: [
    { name: 'Outlook booking confirmation', action: 'outlook_send_confirmation' },
    { name: 'OneDrive client history', action: 'onedrive_client_history' },
  ],
};

// ═══════════════════════════════════════════════════════════════════════════
//   SCHEMA
// ═══════════════════════════════════════════════════════════════════════════
const schema = `
  CREATE TABLE IF NOT EXISTS ms365_accounts (
    id                TEXT PRIMARY KEY,
    page_id           TEXT,
    user_id           TEXT,
    ms_tenant_id      TEXT DEFAULT '',
    ms_user_id        TEXT DEFAULT '',
    ms_email          TEXT DEFAULT '',
    ms_display_name   TEXT DEFAULT '',
    access_token      TEXT DEFAULT '',
    refresh_token     TEXT DEFAULT '',
    token_expires_at  TEXT,
    scopes            TEXT DEFAULT '[]',
    account_type      TEXT DEFAULT 'personal',
    active            INTEGER DEFAULT 1,
    last_sync_at      TEXT,
    industry_key      TEXT DEFAULT '',
    created_at        TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS ms365_emails (
    id                 TEXT PRIMARY KEY,
    account_id         TEXT NOT NULL,
    ms_message_id      TEXT UNIQUE,
    subject            TEXT DEFAULT '',
    from_address       TEXT DEFAULT '',
    from_name          TEXT DEFAULT '',
    to_addresses       TEXT DEFAULT '[]',
    cc_addresses       TEXT DEFAULT '[]',
    body_preview       TEXT DEFAULT '',
    body_html          TEXT DEFAULT '',
    body_text          TEXT DEFAULT '',
    attachments        TEXT DEFAULT '[]',
    folder             TEXT DEFAULT 'inbox',
    is_read            INTEGER DEFAULT 0,
    is_flagged         INTEGER DEFAULT 0,
    importance         TEXT DEFAULT 'normal',
    has_attachments    INTEGER DEFAULT 0,
    received_at        TEXT,
    thread_id          TEXT DEFAULT '',
    conversation_id    TEXT DEFAULT '',
    industry_key       TEXT DEFAULT '',
    synced_at          TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS ms365_calendar_events (
    id                       TEXT PRIMARY KEY,
    account_id               TEXT NOT NULL,
    ms_event_id              TEXT UNIQUE,
    subject                  TEXT DEFAULT '',
    body                     TEXT DEFAULT '',
    location                 TEXT DEFAULT '',
    start_datetime           TEXT,
    end_datetime             TEXT,
    timezone                 TEXT DEFAULT 'UTC',
    all_day                  INTEGER DEFAULT 0,
    attendees                TEXT DEFAULT '[]',
    organizer                TEXT DEFAULT '',
    online_meeting_url       TEXT DEFAULT '',
    online_meeting_provider  TEXT DEFAULT '',
    recurrence               TEXT DEFAULT '',
    reminder_minutes         INTEGER DEFAULT 15,
    show_as                  TEXT DEFAULT 'busy',
    categories               TEXT DEFAULT '[]',
    sensitivity              TEXT DEFAULT 'normal',
    status                   TEXT DEFAULT 'confirmed',
    booking_id               TEXT,
    industry_key             TEXT DEFAULT '',
    created_at               TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS ms365_files (
    id                  TEXT PRIMARY KEY,
    account_id          TEXT NOT NULL,
    drive_type          TEXT DEFAULT 'onedrive',
    drive_id            TEXT DEFAULT '',
    item_id             TEXT UNIQUE,
    file_name           TEXT NOT NULL,
    file_path           TEXT DEFAULT '',
    file_size           INTEGER DEFAULT 0,
    mime_type           TEXT DEFAULT '',
    web_url             TEXT DEFAULT '',
    download_url        TEXT DEFAULT '',
    thumbnail_url       TEXT DEFAULT '',
    parent_folder_id    TEXT DEFAULT '',
    parent_folder_path  TEXT DEFAULT '',
    tags                TEXT DEFAULT '[]',
    industry_key        TEXT DEFAULT '',
    synced_at           TEXT DEFAULT (datetime('now')),
    created_at          TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS ms365_teams_chats (
    id                   TEXT PRIMARY KEY,
    account_id           TEXT NOT NULL,
    chat_id              TEXT NOT NULL,
    chat_type            TEXT DEFAULT 'oneOnOne',
    topic                TEXT DEFAULT '',
    members              TEXT DEFAULT '[]',
    last_message_at      TEXT,
    last_message_preview TEXT DEFAULT '',
    unread_count         INTEGER DEFAULT 0,
    industry_key         TEXT DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS ms365_teams_messages (
    id           TEXT PRIMARY KEY,
    chat_id      TEXT NOT NULL,
    message_id   TEXT UNIQUE,
    sender_id    TEXT DEFAULT '',
    sender_name  TEXT DEFAULT '',
    body_text    TEXT DEFAULT '',
    body_html    TEXT DEFAULT '',
    attachments  TEXT DEFAULT '[]',
    mentions     TEXT DEFAULT '[]',
    importance   TEXT DEFAULT 'normal',
    sent_at      TEXT
  );

  CREATE TABLE IF NOT EXISTS ms365_bookings (
    id              TEXT PRIMARY KEY,
    account_id      TEXT NOT NULL,
    ms_booking_id   TEXT UNIQUE,
    business_name   TEXT DEFAULT '',
    business_email  TEXT DEFAULT '',
    service_name    TEXT DEFAULT '',
    customer_name   TEXT DEFAULT '',
    customer_email  TEXT DEFAULT '',
    customer_phone  TEXT DEFAULT '',
    staff_id        TEXT,
    start_time      TEXT,
    end_time        TEXT,
    duration_min    INTEGER DEFAULT 30,
    price           REAL DEFAULT 0,
    currency        TEXT DEFAULT 'INR',
    notes           TEXT DEFAULT '',
    status          TEXT DEFAULT 'pending',
    service_id      TEXT,
    industry_key    TEXT DEFAULT '',
    synced_at       TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS ms365_todo_tasks (
    id                 TEXT PRIMARY KEY,
    account_id         TEXT NOT NULL,
    list_id            TEXT,
    ms_task_id         TEXT UNIQUE,
    title              TEXT NOT NULL,
    body               TEXT DEFAULT '',
    due_datetime       TEXT,
    reminder_datetime  TEXT,
    importance         TEXT DEFAULT 'normal',
    status             TEXT DEFAULT 'notStarted',
    completed_at       TEXT,
    categories         TEXT DEFAULT '[]',
    linked_booking_id  TEXT,
    industry_key       TEXT DEFAULT '',
    synced_at          TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS ms365_workflows (
    id                 TEXT PRIMARY KEY,
    page_id            TEXT,
    name               TEXT NOT NULL,
    description        TEXT DEFAULT '',
    trigger_event      TEXT NOT NULL,
    trigger_conditions TEXT DEFAULT '{}',
    ms_actions         TEXT DEFAULT '[]',
    active             INTEGER DEFAULT 1,
    run_count          INTEGER DEFAULT 0,
    industry_key       TEXT DEFAULT '',
    created_at         TEXT DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_ms_acct_user      ON ms365_accounts(user_id);
  CREATE INDEX IF NOT EXISTS idx_ms_emails_acct    ON ms365_emails(account_id, folder);
  CREATE INDEX IF NOT EXISTS idx_ms_cal_acct       ON ms365_calendar_events(account_id, start_datetime);
  CREATE INDEX IF NOT EXISTS idx_ms_files_acct     ON ms365_files(account_id);
  CREATE INDEX IF NOT EXISTS idx_ms_teams_chats    ON ms365_teams_chats(account_id);
  CREATE INDEX IF NOT EXISTS idx_ms_bookings_acct  ON ms365_bookings(account_id);
  CREATE INDEX IF NOT EXISTS idx_ms_todo_acct      ON ms365_todo_tasks(account_id);
  CREATE INDEX IF NOT EXISTS idx_ms_wf_page        ON ms365_workflows(page_id);
`;

// ═══════════════════════════════════════════════════════════════════════════
//   SEED
// ═══════════════════════════════════════════════════════════════════════════
function seed(db) {
  // placeholder for future default records; nothing required to seed right now
  return true;
}

// ═══════════════════════════════════════════════════════════════════════════
//   INIT – registers all routes
// ═══════════════════════════════════════════════════════════════════════════
function init(app, db, auth, audit, uuidv4) {

  // ─── audit helper ────────────────────────────────────────────────────────
  const _logAudit = typeof audit === 'function'
    ? audit
    : (adminId, action, details) => {
        try {
          db.prepare('INSERT INTO audit_log (id,admin_id,action,details) VALUES (?,?,?,?)')
            .run(uuidv4(), adminId || 'system', action, details || '');
        } catch (_) {}
      };

  // ─── thin JSON parser ────────────────────────────────────────────────────
  const J = (v, fb) => {
    if (v == null) return fb;
    if (typeof v !== 'string') return v;
    try { return JSON.parse(v); } catch (_) { return fb; }
  };
  const safeArr = (v) => {
    const r = J(v, []);
    return Array.isArray(r) ? r : [];
  };

  // ─── Microsoft Graph HTTP wrapper ────────────────────────────────────────
  async function msFetch(accountId, path, opts = {}) {
    const token = getMSAccessToken(accountId);
    if (!token) throw new Error('Account not connected');
    const url = path.startsWith('http') ? path : `${MS_GRAPH_BASE}${path}`;
    const headers = {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(opts.headers || {}),
    };
    const res = await fetch(url, { ...opts, headers });
    if (res.status === 401) {
      // try one refresh
      const refreshed = await refreshMSToken(accountId);
      if (refreshed) {
        const tok2 = getMSAccessToken(accountId);
        const res2 = await fetch(url, { ...opts, headers: { ...headers, 'Authorization': `Bearer ${tok2}` } });
        return res2;
      }
    }
    return res;
  }

  // ─── rate limit tracking (Microsoft allows ~30 req/sec per app) ─────────
  const rateState = { tokens: 30, lastRefill: Date.now() };
  async function rateLimit() {
    const now = Date.now();
    const elapsed = (now - rateState.lastRefill) / 1000;
    if (elapsed > 1) {
      rateState.tokens = Math.min(30, rateState.tokens + elapsed * 30);
      rateState.lastRefill = now;
    }
    if (rateState.tokens < 1) {
      const wait = (1 - rateState.tokens / 30) * 1000;
      await new Promise(r => setTimeout(r, wait));
    }
    rateState.tokens -= 1;
  }

  // ─── HELPER FUNCTIONS (also exported via module.exports below) ───────────

  function getMSAccessToken(accountId) {
    try {
      const acc = db.prepare('SELECT * FROM ms365_accounts WHERE id=? LIMIT 1').get(accountId);
      if (!acc) return '';
      return decryptField(acc.access_token);
    } catch (_) { return ''; }
  }

  function getMSAccount(accountId) {
    try {
      const acc = db.prepare('SELECT * FROM ms365_accounts WHERE id=? LIMIT 1').get(accountId);
      if (!acc) return null;
      return {
        ...acc,
        access_token: decryptField(acc.access_token),
        refresh_token: decryptField(acc.refresh_token),
      };
    } catch (_) { return null; }
  }

  async function refreshMSToken(accountId) {
    let acc;
    try {
      acc = db.prepare('SELECT * FROM ms365_accounts WHERE id=? LIMIT 1').get(accountId);
    } catch (_) { return false; }
    if (!acc) return false;
    const cfg = getMSConfig();
    if (!acc.refresh_token || !cfg.client_id || !cfg.client_secret) return false;
    const tenantSegment = acc.ms_tenant_id || cfg.tenant_id || 'common';
    const body = new URLSearchParams({
      client_id: cfg.client_id,
      client_secret: cfg.client_secret,
      refresh_token: decryptField(acc.refresh_token),
      grant_type: 'refresh_token',
      scope: MS_SCOPES.join(' '),
    });
    try {
      const res = await fetch(`${MS_AUTH_BASE}/${tenantSegment}/oauth2/v2.0/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
      });
      const data = await res.json();
      if (data.access_token) {
        const expiresAt = new Date(Date.now() + (data.expires_in || 3600) * 1000).toISOString();
        db.prepare(`UPDATE ms365_accounts
                    SET access_token=?, refresh_token=?, token_expires_at=?
                    WHERE id=?`)
          .run(
            encryptField(data.access_token),
            data.refresh_token ? encryptField(data.refresh_token) : acc.refresh_token,
            expiresAt,
            accountId
          );
        return true;
      }
      return false;
    } catch (e) {
      console.error('[MS365] refresh error', e.message);
      return false;
    }
  }

  // ─── Email ───────────────────────────────────────────────────────────────
  async function sendEmail(accountId, message) {
    await rateLimit();
    const payload = {
      message: {
        subject: message.subject || '',
        body: {
          contentType: message.isHtml ? 'HTML' : 'Text',
          content: message.body || '',
        },
        toRecipients: (message.to || []).map(a => ({
          emailAddress: typeof a === 'string' ? { address: a } : a,
        })),
      },
      saveToSentItems: message.saveToSentItems !== false,
    };
    const res = await msFetch(accountId, '/me/sendMail', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return { ok: res.ok, status: res.status };
  }

  function formatOutlookEmail(data) {
    if (!data) return null;
    const from = data.from && data.from.emailAddress
      ? data.from.emailAddress
      : { address: '', name: '' };
    const toArr = (data.toRecipients || []).map(r => r.emailAddress && r.emailAddress.address).filter(Boolean);
    const ccArr = (data.ccRecipients || []).map(r => r.emailAddress && r.emailAddress.address).filter(Boolean);
    return {
      ms_message_id: data.id,
      subject: data.subject || '',
      from_address: from.address || '',
      from_name: from.name || '',
      to_addresses: JSON.stringify(toArr),
      cc_addresses: JSON.stringify(ccArr),
      body_preview: data.bodyPreview || '',
      body_html: (data.body && data.body.contentType === 'HTML') ? data.body.content : '',
      body_text: (data.body && data.body.contentType === 'Text') ? data.body.content : data.bodyPreview || '',
      folder: (data.parentFolderId || 'inbox').toLowerCase().includes('sent') ? 'sent' : 'inbox',
      is_read: data.isRead ? 1 : 0,
      is_flagged: data.flag && data.flag.flagStatus === 'flagged' ? 1 : 0,
      importance: data.importance || 'normal',
      has_attachments: data.hasAttachments ? 1 : 0,
      received_at: data.receivedDateTime || data.sentDateTime || null,
      thread_id: data.conversationId || '',
      conversation_id: data.conversationId || '',
    };
  }

  async function syncEmail(accountId, since) {
    await rateLimit();
    const filter = since
      ? `?$filter=receivedDateTime ge ${since}&$top=100&$orderby=receivedDateTime desc`
      : '?$top=50&$orderby=receivedDateTime desc';
    const res = await msFetch(accountId, `/me/messages${filter}`);
    if (!res.ok) return { synced: 0, error: res.status };
    const json = await res.json();
    const list = json.value || [];
    let n = 0;
    const upsert = db.prepare(`
      INSERT INTO ms365_emails (id, account_id, ms_message_id, subject, from_address, from_name,
        to_addresses, cc_addresses, body_preview, body_html, body_text, attachments,
        folder, is_read, is_flagged, importance, has_attachments, received_at,
        thread_id, conversation_id, synced_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, datetime('now'))
      ON CONFLICT(ms_message_id) DO UPDATE SET
        subject=excluded.subject, is_read=excluded.is_read, is_flagged=excluded.is_flagged,
        folder=excluded.folder, synced_at=datetime('now')`);
    for (const msg of list) {
      const f = formatOutlookEmail(msg);
      upsert.run(
        uuidv4(), accountId, f.ms_message_id, f.subject, f.from_address, f.from_name,
        f.to_addresses, f.cc_addresses, f.body_preview, f.body_html, f.body_text,
        '[]', f.folder, f.is_read, f.is_flagged, f.importance, f.has_attachments,
        f.received_at, f.thread_id, f.conversation_id
      );
      n += 1;
    }
    db.prepare(`UPDATE ms365_accounts SET last_sync_at=datetime('now') WHERE id=?`).run(accountId);
    return { synced: n };
  }

  // ─── Calendar ────────────────────────────────────────────────────────────
  function formatOutlookEvent(data) {
    if (!data) return null;
    const att = (data.attendees || []).map(a => ({
      email: a.emailAddress && a.emailAddress.address,
      name: a.emailAddress && a.emailAddress.name,
      response: a.status && a.status.response,
    }));
    const meeting = data.onlineMeeting || null;
    return {
      ms_event_id: data.id,
      subject: data.subject || '',
      body: (data.body && data.body.content) || '',
      location: data.location && data.location.displayName ? data.location.displayName : '',
      start_datetime: data.start && data.start.dateTime,
      end_datetime: data.end && data.end.dateTime,
      timezone: (data.start && data.start.timeZone) || 'UTC',
      all_day: data.isAllDay ? 1 : 0,
      attendees: JSON.stringify(att),
      organizer: data.organizer && data.organizer.emailAddress
        ? data.organizer.emailAddress.address : '',
      online_meeting_url: meeting ? meeting.joinUrl : (data.onlineMeetingUrl || ''),
      online_meeting_provider: meeting ? 'teams' : '',
      recurrence: data.recurrence ? JSON.stringify(data.recurrence) : '',
      reminder_minutes: data.reminderMinutesBeforeStart != null ? data.reminderMinutesBeforeStart : 15,
      show_as: data.showAs || 'busy',
      categories: JSON.stringify(data.categories || []),
      sensitivity: data.sensitivity || 'normal',
      status: data.showAs === 'free' ? 'tentative' : 'confirmed',
    };
  }

  async function syncCalendar(accountId, since) {
    await rateLimit();
    const filter = since
      ? `?$filter=start/dateTime ge '${since}'&$top=200&$orderby=start/dateTime asc`
      : '?$top=100&$orderby=start/dateTime asc';
    const res = await msFetch(accountId, `/me/events${filter}`);
    if (!res.ok) return { synced: 0, error: res.status };
    const json = await res.json();
    const list = json.value || [];
    const upsert = db.prepare(`
      INSERT INTO ms365_calendar_events (id, account_id, ms_event_id, subject, body, location,
        start_datetime, end_datetime, timezone, all_day, attendees, organizer,
        online_meeting_url, online_meeting_provider, recurrence, reminder_minutes,
        show_as, categories, sensitivity, status, created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, datetime('now'))
      ON CONFLICT(ms_event_id) DO UPDATE SET
        subject=excluded.subject, start_datetime=excluded.start_datetime,
        end_datetime=excluded.end_datetime, location=excluded.location,
        status=excluded.status`);
    for (const ev of list) {
      const f = formatOutlookEvent(ev);
      upsert.run(
        uuidv4(), accountId, f.ms_event_id, f.subject, f.body, f.location,
        f.start_datetime, f.end_datetime, f.timezone, f.all_day, f.attendees,
        f.organizer, f.online_meeting_url, f.online_meeting_provider, f.recurrence,
        f.reminder_minutes, f.show_as, f.categories, f.sensitivity, f.status
      );
    }
    db.prepare(`UPDATE ms365_accounts SET last_sync_at=datetime('now') WHERE id=?`).run(accountId);
    return { synced: list.length };
  }

  async function createCalendarEvent(accountId, event) {
    await rateLimit();
    const payload = {
      subject: event.subject,
      body: { contentType: event.isHtml ? 'HTML' : 'Text', content: event.body || '' },
      start: { dateTime: event.start, timeZone: event.timezone || 'UTC' },
      end: { dateTime: event.end, timeZone: event.timezone || 'UTC' },
      location: event.location ? { displayName: event.location } : undefined,
      attendees: (event.attendees || []).map(a => ({
        emailAddress: typeof a === 'string' ? { address: a } : a,
        type: 'required',
      })),
      isOnlineMeeting: !!event.onlineMeeting,
    };
    if (event.recurrence) payload.recurrence = event.recurrence;
    const res = await msFetch(accountId, '/me/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.id) {
      const f = formatOutlookEvent(json);
      db.prepare(`
        INSERT INTO ms365_calendar_events (id, account_id, ms_event_id, subject, body, location,
          start_datetime, end_datetime, timezone, all_day, attendees, organizer,
          online_meeting_url, online_meeting_provider, recurrence, reminder_minutes,
          show_as, categories, sensitivity, status, booking_id, created_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, datetime('now'))`)
        .run(uuidv4(), accountId, f.ms_event_id, f.subject, f.body, f.location,
          f.start_datetime, f.end_datetime, f.timezone, f.all_day, f.attendees,
          f.organizer, f.online_meeting_url, f.online_meeting_provider, f.recurrence,
          f.reminder_minutes, f.show_as, f.categories, f.sensitivity, f.status,
          event.booking_id || null);
    }
    return { ok: res.ok, data: json };
  }

  async function createTeamsMeeting(accountId, event) {
    // Step 1: create calendar event with isOnlineMeeting = true
    const calRes = await createCalendarEvent(accountId, { ...event, onlineMeeting: true });
    return calRes;
  }

  // ─── OneDrive / SharePoint Files ────────────────────────────────────────
  async function syncFiles(accountId) {
    await rateLimit();
    const res = await msFetch(accountId, '/me/drive/root/children?$top=200');
    if (!res.ok) return { synced: 0, error: res.status };
    const json = await res.json();
    const list = json.value || [];
    let n = 0;
    const upsert = db.prepare(`
      INSERT INTO ms365_files (id, account_id, drive_type, drive_id, item_id, file_name,
        file_path, file_size, mime_type, web_url, download_url, thumbnail_url,
        parent_folder_id, parent_folder_path, tags, synced_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, datetime('now'))
      ON CONFLICT(item_id) DO UPDATE SET
        file_name=excluded.file_name, file_size=excluded.file_size,
        web_url=excluded.web_url, synced_at=datetime('now')`);
    for (const it of list) {
      if (it.file) {
        upsert.run(uuidv4(), accountId, 'onedrive', '', it.id, it.name,
          it.parentReference ? it.parentReference.path : '',
          it.size || 0,
          it.file.mimeType || '',
          it.webUrl || '',
          (it['@microsoft.graph.downloadUrl']) || '',
          (it.thumbnails && it.thumbnails.cUrl) || '',
          it.parentReference ? it.parentReference.id : '',
          it.parentReference ? it.parentReference.path : '',
          '[]');
        n += 1;
      }
    }
    db.prepare(`UPDATE ms365_accounts SET last_sync_at=datetime('now') WHERE id=?`).run(accountId);
    return { synced: n };
  }

  async function uploadToOneDrive(accountId, file) {
    // file: { name, contentBase64, folder }
    await rateLimit();
    const folder = file.folder || 'BookMe';
    // ensure folder exists (best effort)
    await msFetch(accountId,
      `/me/drive/root:/${encodeURIComponent(folder)}:/children`, { method: 'GET' }).catch(() => null);
    const buf = Buffer.from(file.contentBase64 || '', 'base64');
    const res = await fetch(`${MS_GRAPH_BASE}/me/drive/root:/${encodeURIComponent(folder)}/${encodeURIComponent(file.name)}:/content`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${getMSAccessToken(accountId)}`,
        'Content-Type': file.mimeType || 'application/octet-stream',
      },
      body: buf,
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.id) {
      db.prepare(`
        INSERT INTO ms365_files (id, account_id, drive_type, drive_id, item_id, file_name,
          file_path, file_size, mime_type, web_url, download_url, parent_folder_id,
          parent_folder_path, tags, synced_at, created_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?, datetime('now'), datetime('now'))`)
        .run(uuidv4(), accountId, 'onedrive', '', json.id, json.name || file.name,
          json.parentReference ? json.parentReference.path : '',
          json.size || buf.length,
          json.file ? json.file.mimeType : (file.mimeType || ''),
          json.webUrl || '', '',
          json.parentReference ? json.parentReference.id : '',
          json.parentReference ? json.parentReference.path : '',
          JSON.stringify(file.tags || []));
    }
    return { ok: res.ok, data: json };
  }

  async function createMSFile(accountId, fileData) {
    return uploadToOneDrive(accountId, fileData);
  }

  // ─── To-Do Tasks ─────────────────────────────────────────────────────────
  async function createTodoTask(accountId, task) {
    await rateLimit();
    const listId = task.list_id || 'tasks';
    // create a default list if needed
    let targetList = listId;
    if (listId === 'tasks') {
      const probe = await msFetch(accountId, '/me/todo/lists').catch(() => null);
      if (probe && probe.ok) {
        const j = await probe.json().catch(() => null);
        if (j && j.value && j.value[0]) targetList = j.value[0].id;
      }
    }
    const payload = {
      title: task.title,
      body: task.body ? { content: task.body, contentType: 'text' } : undefined,
      dueDateTime: task.due ? {
        dateTime: task.due,
        timeZone: task.timezone || 'UTC',
      } : undefined,
      importance: task.importance || 'normal',
    };
    const res = await msFetch(accountId, `/me/todo/lists/${targetList}/tasks`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.id) {
      db.prepare(`
        INSERT INTO ms365_todo_tasks (id, account_id, list_id, ms_task_id, title, body,
          due_datetime, reminder_datetime, importance, status, categories, linked_booking_id,
          industry_key, synced_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?, datetime('now'))`)
        .run(uuidv4(), accountId, targetList, json.id, json.title || task.title,
          task.body || '', task.due || '', task.reminder || '',
          json.importance || 'normal',
          json.status || 'notStarted',
          JSON.stringify(task.categories || []),
          task.linked_booking_id || null,
          task.industry_key || '');
    }
    return { ok: res.ok, data: json };
  }

  // ─── Microsoft Bookings ──────────────────────────────────────────────────
  async function createMSBooking(accountId, booking) {
    await rateLimit();
    const payload = {
      customerName: booking.customer_name || '',
      customerEmail: booking.customer_email || '',
      customerPhone: booking.customer_phone || '',
      serviceName: booking.service_name || '',
      startDateTime: booking.start_time,
      endDateTime: booking.end_time || booking.start_time,
      notes: booking.notes || '',
      price: booking.price || 0,
      serviceId: booking.service_id,
      staffId: booking.staff_id,
    };
    const res = await msFetch(accountId,
      '/bookingBusinesses/' + (booking.business_id || 'default') + '/appointments', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.id) {
      db.prepare(`
        INSERT INTO ms365_bookings (id, account_id, ms_booking_id, business_name, business_email,
          service_name, customer_name, customer_email, customer_phone, staff_id,
          start_time, end_time, duration_min, price, currency, notes, status, service_id,
          industry_key, synced_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, datetime('now'))`)
        .run(uuidv4(), accountId, json.id,
          booking.business_name || '', booking.business_email || '',
          booking.service_name || '', booking.customer_name || '',
          booking.customer_email || '', booking.customer_phone || '',
          booking.staff_id || null, booking.start_time,
          booking.end_time || booking.start_time,
          booking.duration_min || 30, booking.price || 0,
          booking.currency || 'INR', booking.notes || '',
          'confirmed', booking.service_id || null,
          booking.industry_key || '');
    }
    return { ok: res.ok, data: json };
  }

  // ─── audit ───────────────────────────────────────────────────────────────
  function logMS(adminId, action, details) {
    try { _logAudit(adminId, 'ms365_' + action, details || ''); } catch (_) {}
  }

  // ═════════════════════════════════════════════════════════════════════════
  //   ROUTES
  // ═════════════════════════════════════════════════════════════════════════

  // ─── Accounts (8) ────────────────────────────────────────────────────────
  app.get('/api/ms365/accounts', auth, (req, res) => {
    const pageId = req.query.page_id;
    const rows = pageId
      ? db.prepare('SELECT * FROM ms365_accounts WHERE page_id=? OR page_id IS NULL ORDER BY created_at DESC').all(pageId)
      : db.prepare('SELECT * FROM ms365_accounts ORDER BY created_at DESC').all();
    // mask tokens in output
    const safe = rows.map(r => ({ ...r, access_token: '', refresh_token: '' }));
    res.json(safe);
  });

  app.post('/api/ms365/accounts', auth, (req, res) => {
    const id = uuidv4();
    const { page_id, user_id, ms_email, ms_display_name, account_type, industry_key } = req.body || {};
    db.prepare(`INSERT INTO ms365_accounts
      (id, page_id, user_id, ms_email, ms_display_name, account_type, industry_key)
      VALUES (?,?,?,?,?,?,?)`)
      .run(id, page_id || null, user_id || null, ms_email || '',
        ms_display_name || '', account_type || 'personal', industry_key || '');
    logMS(req.admin && req.admin.id, 'create_account', id);
    res.json({ id });
  });

  app.put('/api/ms365/accounts/:id', auth, (req, res) => {
    const { id } = req.params;
    const { ms_email, ms_display_name, account_type, active, industry_key } = req.body || {};
    db.prepare(`UPDATE ms365_accounts SET
      ms_email=COALESCE(?,ms_email), ms_display_name=COALESCE(?,ms_display_name),
      account_type=COALESCE(?,account_type), active=COALESCE(?,active),
      industry_key=COALESCE(?,industry_key)
      WHERE id=?`)
      .run(ms_email || null, ms_display_name || null, account_type || null,
        active != null ? active : null, industry_key || null, id);
    logMS(req.admin && req.admin.id, 'update_account', id);
    res.json({ ok: true });
  });

  app.delete('/api/ms365/accounts/:id', auth, (req, res) => {
    const { id } = req.params;
    const tables = ['ms365_accounts','ms365_emails','ms365_calendar_events','ms365_files',
      'ms365_teams_chats','ms365_bookings','ms365_todo_tasks'];
    tables.forEach(t => db.prepare(`DELETE FROM ${t} WHERE ${t === 'ms365_accounts' ? 'id' : 'account_id'}=?`).run(id));
    logMS(req.admin && req.admin.id, 'delete_account', id);
    res.json({ ok: true });
  });

  app.post('/api/ms365/accounts/:id/connect', auth, (req, res) => {
    const cfg = getMSConfig();
    res.json({ url: `/api/ms365/oauth/url?account_id=${req.params.id}`, has_config: !!cfg.client_id });
  });

  app.post('/api/ms365/accounts/:id/disconnect', auth, async (req, res) => {
    const acc = getMSAccount(req.params.id);
    if (acc && acc.access_token) {
      await msFetch(req.params.id, '/me/revokeSignInSessions', { method: 'POST' }).catch(() => null);
    }
    db.prepare(`UPDATE ms365_accounts SET access_token='', refresh_token='', active=0 WHERE id=?`)
      .run(req.params.id);
    logMS(req.admin && req.admin.id, 'disconnect', req.params.id);
    res.json({ ok: true });
  });

  app.post('/api/ms365/accounts/:id/sync', auth, async (req, res) => {
    const accountId = req.params.id;
    try {
      const e = await syncEmail(accountId, req.query.since);
      const c = await syncCalendar(accountId, req.query.since);
      const f = await syncFiles(accountId);
      res.json({ ok: true, email: e.synced, calendar: c.synced, files: f.synced });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/ms365/accounts/:id/status', auth, (req, res) => {
    const acc = db.prepare('SELECT id, ms_email, ms_display_name, active, last_sync_at, token_expires_at, account_type FROM ms365_accounts WHERE id=?').get(req.params.id);
    if (!acc) return res.status(404).json({ error: 'Not found' });
    res.json(acc);
  });

  // ─── OAuth (4) ───────────────────────────────────────────────────────────
  app.get('/api/ms365/oauth/url', auth, (req, res) => {
    const cfg = getMSConfig();
    if (!cfg.client_id) return res.status(500).json({ error: 'MS365_CLIENT_ID not configured' });
    const state = crypto.randomBytes(16).toString('hex');
    const accountId = req.query.account_id || '';
    const params = new URLSearchParams({
      client_id: cfg.client_id,
      response_type: 'code',
      redirect_uri: cfg.redirect_uri,
      response_mode: 'query',
      scope: MS_SCOPES.join(' '),
      state: Buffer.from(JSON.stringify({ accountId, s: state })).toString('base64'),
      prompt: 'consent',
    });
    res.json({
      url: `${MS_AUTH_BASE}/${cfg.tenant_id || 'common'}/oauth2/v2.0/authorize?${params}`,
      state,
      account_id: accountId,
    });
  });

  app.get('/api/ms365/oauth/callback', async (req, res) => {
    const { code, state } = req.query;
    if (!code) return res.status(400).send('Missing authorization code');
    const cfg = getMSConfig();
    let parsedState = { accountId: null };
    try { parsedState = JSON.parse(Buffer.from(state || '', 'base64').toString('utf8')); } catch (_) {}
    const tenant = cfg.tenant_id || 'common';
    const body = new URLSearchParams({
      client_id: cfg.client_id,
      client_secret: cfg.client_secret,
      code,
      redirect_uri: cfg.redirect_uri,
      grant_type: 'authorization_code',
      scope: MS_SCOPES.join(' '),
    });
    try {
      const tokRes = await fetch(`${MS_AUTH_BASE}/${tenant}/oauth2/v2.0/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
      });
      const tokens = await tokRes.json();
      if (!tokens.access_token) {
        return res.status(400).send('Token exchange failed: ' + JSON.stringify(tokens));
      }
      // fetch profile
      const profileRes = await fetch(`${MS_GRAPH_BASE}/me`, {
        headers: { 'Authorization': `Bearer ${tokens.access_token}` },
      });
      const profile = await profileRes.json().catch(() => ({}));
      const id = parsedState.accountId || uuidv4();
      const expiresAt = new Date(Date.now() + (tokens.expires_in || 3600) * 1000).toISOString();
      const exists = db.prepare('SELECT id FROM ms365_accounts WHERE id=?').get(id);
      if (exists) {
        db.prepare(`UPDATE ms365_accounts SET
          ms_tenant_id=?, ms_user_id=?, ms_email=?, ms_display_name=?,
          access_token=?, refresh_token=?, token_expires_at=?, scopes=?,
          account_type=?, active=1
          WHERE id=?`)
          .run(
            profile.tenantId || tenant,
            profile.id || '',
            profile.mail || profile.userPrincipalName || '',
            profile.displayName || '',
            encryptField(tokens.access_token),
            tokens.refresh_token ? encryptField(tokens.refresh_token) : '',
            expiresAt,
            JSON.stringify(MS_SCOPES),
            (profile.accountType || 'personal'),
            id
          );
      } else {
        db.prepare(`INSERT INTO ms365_accounts
          (id, ms_tenant_id, ms_user_id, ms_email, ms_display_name,
           access_token, refresh_token, token_expires_at, scopes, account_type, active)
          VALUES (?,?,?,?,?,?,?,?,?,?,1)`)
          .run(
            id,
            profile.tenantId || tenant,
            profile.id || '',
            profile.mail || profile.userPrincipalName || '',
            profile.displayName || '',
            encryptField(tokens.access_token),
            tokens.refresh_token ? encryptField(tokens.refresh_token) : '',
            expiresAt,
            JSON.stringify(MS_SCOPES),
            profile.accountType || 'personal'
          );
      }
      res.json({ ok: true, account_id: id });
    } catch (e) {
      res.status(500).send('OAuth callback error: ' + e.message);
    }
  });

  app.post('/api/ms365/oauth/refresh', auth, async (req, res) => {
    const { account_id } = req.body || {};
    const ok = await refreshMSToken(account_id);
    res.json({ ok });
  });

  app.post('/api/ms365/oauth/revoke', auth, async (req, res) => {
    const { account_id } = req.body || {};
    const acc = getMSAccount(account_id);
    if (acc && acc.refresh_token) {
      const cfg = getMSConfig();
      try {
        await fetch(`${MS_AUTH_BASE}/${cfg.tenant_id}/oauth2/v2.0/logout`, { method: 'POST' });
      } catch (_) {}
    }
    db.prepare(`UPDATE ms365_accounts SET access_token='', refresh_token='' WHERE id=?`)
      .run(account_id);
    logMS(req.admin && req.admin.id, 'revoke', account_id);
    res.json({ ok: true });
  });

  // ─── Email (10) ──────────────────────────────────────────────────────────
  app.get('/api/ms365/email/inbox', auth, async (req, res) => {
    const { account_id, limit } = req.query;
    if (!account_id) return res.status(400).json({ error: 'account_id required' });
    const rows = db.prepare(`SELECT * FROM ms365_emails WHERE account_id=? AND folder='inbox'
      ORDER BY received_at DESC LIMIT ?`).all(account_id, parseInt(limit || '50', 10));
    res.json(rows);
  });

  app.get('/api/ms365/email/sent', auth, (req, res) => {
    const { account_id } = req.query;
    const rows = db.prepare(`SELECT * FROM ms365_emails WHERE account_id=? AND folder='sent'
      ORDER BY received_at DESC LIMIT 50`).all(account_id);
    res.json(rows);
  });

  app.get('/api/ms365/email/drafts', auth, (req, res) => {
    const { account_id } = req.query;
    const rows = db.prepare(`SELECT * FROM ms365_emails WHERE account_id=? AND folder='drafts'
      ORDER BY received_at DESC LIMIT 50`).all(account_id);
    res.json(rows);
  });

  app.get('/api/ms365/email/:id', auth, (req, res) => {
    const row = db.prepare('SELECT * FROM ms365_emails WHERE id=? OR ms_message_id=?')
      .get(req.params.id, req.params.id);
    if (!row) return res.status(404).json({ error: 'Not found' });
    res.json(row);
  });

  app.post('/api/ms365/email/send', auth, async (req, res) => {
    const { account_id, subject, body, to, isHtml, saveToSentItems } = req.body || {};
    try {
      const r = await sendEmail(account_id, { subject, body, to, isHtml, saveToSentItems });
      logMS(req.admin && req.admin.id, 'email_send', account_id);
      res.json(r);
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post('/api/ms365/email/:id/reply', auth, async (req, res) => {
    const { account_id, body, isHtml } = req.body || {};
    const msg = db.prepare('SELECT * FROM ms365_emails WHERE id=? OR ms_message_id=?')
      .get(req.params.id, req.params.id);
    if (!msg) return res.status(404).json({ error: 'Not found' });
    try {
      const r = await sendEmail(account_id, {
        subject: 'Re: ' + msg.subject,
        body, to: [msg.from_address], isHtml,
      });
      res.json(r);
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  app.post('/api/ms365/email/:id/forward', auth, async (req, res) => {
    const { account_id, to, body, isHtml } = req.body || {};
    const msg = db.prepare('SELECT * FROM ms365_emails WHERE id=? OR ms_message_id=?')
      .get(req.params.id, req.params.id);
    if (!msg) return res.status(404).json({ error: 'Not found' });
    try {
      const full = `---------- Forwarded message ----------\nFrom: ${msg.from_name} <${msg.from_address}>\nSubject: ${msg.subject}\n\n${msg.body_text || msg.body_preview}`;
      const r = await sendEmail(account_id, {
        subject: 'Fwd: ' + msg.subject,
        body: (body || '') + '\n\n' + full,
        to, isHtml,
      });
      res.json(r);
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  app.post('/api/ms365/email/:id/delete', auth, async (req, res) => {
    const { account_id } = req.body || {};
    await rateLimit();
    const msg = db.prepare('SELECT * FROM ms365_emails WHERE id=?').get(req.params.id);
    if (msg && msg.ms_message_id) {
      await msFetch(account_id, `/me/messages/${msg.ms_message_id}`, { method: 'DELETE' }).catch(() => null);
    }
    db.prepare('DELETE FROM ms365_emails WHERE id=?').run(req.params.id);
    res.json({ ok: true });
  });

  app.post('/api/ms365/email/:id/flag', auth, (req, res) => {
    const { is_flagged } = req.body || {};
    db.prepare('UPDATE ms365_emails SET is_flagged=? WHERE id=?')
      .run(is_flagged ? 1 : 0, req.params.id);
    res.json({ ok: true });
  });

  app.post('/api/ms365/email/sync', auth, async (req, res) => {
    const { account_id, since } = req.body || {};
    try {
      const r = await syncEmail(account_id, since);
      res.json(r);
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  // ─── Calendar (12) ───────────────────────────────────────────────────────
  app.get('/api/ms365/calendar/events', auth, (req, res) => {
    const { account_id, start, end } = req.query;
    let sql = 'SELECT * FROM ms365_calendar_events WHERE account_id=?';
    const params = [account_id];
    if (start) { sql += ' AND start_datetime >= ?'; params.push(start); }
    if (end)   { sql += ' AND start_datetime < ?'; params.push(end); }
    sql += ' ORDER BY start_datetime ASC LIMIT 500';
    res.json(db.prepare(sql).all(...params));
  });

  app.post('/api/ms365/calendar/events', auth, async (req, res) => {
    const { account_id, booking_id } = req.body || {};
    try {
      const r = await createCalendarEvent(account_id, { ...req.body, booking_id });
      logMS(req.admin && req.admin.id, 'calendar_create', account_id);
      res.json(r);
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  app.put('/api/ms365/calendar/events/:id', auth, async (req, res) => {
    const { account_id, ...updates } = req.body || {};
    const ev = db.prepare('SELECT * FROM ms365_calendar_events WHERE id=? OR ms_event_id=?')
      .get(req.params.id, req.params.id);
    if (!ev) return res.status(404).json({ error: 'Not found' });
    await rateLimit();
    await msFetch(account_id, `/me/events/${ev.ms_event_id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }).catch(() => null);
    db.prepare(`UPDATE ms365_calendar_events SET
      subject=COALESCE(?,subject), location=COALESCE(?,location),
      start_datetime=COALESCE(?,start_datetime), end_datetime=COALESCE(?,end_datetime),
      body=COALESCE(?,body)
      WHERE id=?`)
      .run(updates.subject || null, updates.location || null,
        updates.start || null, updates.end || null, updates.body || null, ev.id);
    res.json({ ok: true });
  });

  app.delete('/api/ms365/calendar/events/:id', auth, async (req, res) => {
    const { account_id } = req.query;
    const ev = db.prepare('SELECT * FROM ms365_calendar_events WHERE id=? OR ms_event_id=?')
      .get(req.params.id, req.params.id);
    if (ev && account_id) {
      await msFetch(account_id, `/me/events/${ev.ms_event_id}`, { method: 'DELETE' }).catch(() => null);
    }
    db.prepare('DELETE FROM ms365_calendar_events WHERE id=?').run(req.params.id);
    res.json({ ok: true });
  });

  app.post('/api/ms365/calendar/events/:id/cancel', auth, async (req, res) => {
    const { account_id, comment } = req.body || {};
    const ev = db.prepare('SELECT * FROM ms365_calendar_events WHERE id=? OR ms_event_id=?')
      .get(req.params.id, req.params.id);
    if (!ev) return res.status(404).json({ error: 'Not found' });
    await rateLimit();
    const r = await msFetch(account_id, `/me/events/${ev.ms_event_id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ Comment: comment || 'Cancelled' }),
    });
    db.prepare(`UPDATE ms365_calendar_events SET status='cancelled' WHERE id=?`).run(ev.id);
    res.json({ ok: r.ok });
  });

  app.get('/api/ms365/calendar/view/:type', auth, (req, res) => {
    const { account_id, date } = req.query;
    const type = req.params.type; // day | week | month
    const d = new Date(date || new Date().toISOString());
    let start = new Date(d), end = new Date(d);
    if (type === 'week') { start.setDate(d.getDate() - d.getDay()); end.setDate(start.getDate() + 7); }
    else if (type === 'month') { start.setDate(1); end.setMonth(d.getMonth() + 1); end.setDate(1); }
    else { end.setDate(d.getDate() + 1); }
    const rows = db.prepare(`SELECT * FROM ms365_calendar_events
      WHERE account_id=? AND start_datetime >= ? AND start_datetime < ?
      ORDER BY start_datetime ASC`)
      .all(account_id, start.toISOString(), end.toISOString());
    res.json({ start: start.toISOString(), end: end.toISOString(), events: rows });
  });

  app.post('/api/ms365/calendar/sync', auth, async (req, res) => {
    const { account_id, since } = req.body || {};
    try {
      const r = await syncCalendar(account_id, since);
      res.json(r);
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  app.get('/api/ms365/calendar/availability', auth, async (req, res) => {
    const { account_id, start, end, duration } = req.query;
    if (!start || !end) return res.status(400).json({ error: 'start/end required' });
    await rateLimit();
    const r = await msFetch(account_id,
      `/me/calendar/getSchedule?startTime=${encodeURIComponent(start)}&endTime=${encodeURIComponent(end)}`,
      { method: 'POST', body: JSON.stringify({}) }).catch(() => null);
    const events = db.prepare(`SELECT start_datetime, end_datetime FROM ms365_calendar_events
      WHERE account_id=? AND start_datetime >= ? AND start_datetime < ?`)
      .all(account_id, start, end);
    res.json({ events, duration: parseInt(duration || '30', 10) });
  });

  app.post('/api/ms365/calendar/quick-create', auth, async (req, res) => {
    const { account_id, subject, start, duration_min } = req.body || {};
    const end = new Date(new Date(start).getTime() + (duration_min || 30) * 60000).toISOString();
    try {
      const r = await createCalendarEvent(account_id, { subject, start, end });
      res.json(r);
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  app.post('/api/ms365/calendar/recurring', auth, async (req, res) => {
    const { account_id, subject, start, end, recurrence } = req.body || {};
    try {
      const r = await createCalendarEvent(account_id, { subject, start, end, recurrence });
      res.json(r);
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  // ─── Files (14) ──────────────────────────────────────────────────────────
  app.get('/api/ms365/files/root', auth, async (req, res) => {
    const { account_id } = req.query;
    if (!account_id) return res.status(400).json({ error: 'account_id required' });
    const rows = db.prepare(`SELECT * FROM ms365_files WHERE account_id=? AND parent_folder_id=''
      ORDER BY file_name ASC LIMIT 200`).all(account_id);
    res.json(rows);
  });

  app.get('/api/ms365/files/folder', auth, (req, res) => {
    const { account_id, folder_id } = req.query;
    const rows = db.prepare(`SELECT * FROM ms365_files WHERE account_id=? AND parent_folder_id=?
      ORDER BY file_name ASC LIMIT 500`).all(account_id, folder_id || '');
    res.json(rows);
  });

  app.post('/api/ms365/files/upload', auth, async (req, res) => {
    const { account_id, name, contentBase64, folder, mime_type, tags } = req.body || {};
    try {
      const r = await uploadToOneDrive(account_id, { name, contentBase64, folder, mimeType: mime_type, tags });
      logMS(req.admin && req.admin.id, 'file_upload', account_id);
      res.json(r);
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  app.post('/api/ms365/files/folder/create', auth, async (req, res) => {
    const { account_id, name, parent } = req.body || {};
    await rateLimit();
    const r = await msFetch(account_id,
      `/me/drive/root:/${encodeURIComponent(parent || '')}:/children`, {
        method: 'POST',
        body: JSON.stringify({ name, folder: {}, '@microsoft.graph.conflictBehavior': 'replace' }),
      });
    const json = await r.json().catch(() => ({}));
    res.json({ ok: r.ok, data: json });
  });

  app.get('/api/ms365/files/:id/download-url', auth, async (req, res) => {
    const { account_id } = req.query;
    const f = db.prepare('SELECT * FROM ms365_files WHERE id=? OR item_id=?').get(req.params.id, req.params.id);
    if (!f) return res.status(404).json({ error: 'Not found' });
    if (f.download_url) return res.json({ url: f.download_url });
    await rateLimit();
    const r = await msFetch(account_id, `/me/drive/items/${f.item_id}`).catch(() => null);
    const j = r ? await r.json() : {};
    res.json({ url: j['@microsoft.graph.downloadUrl'] || '' });
  });

  app.post('/api/ms365/files/:id/copy', auth, async (req, res) => {
    const { account_id, target_path } = req.body || {};
    const f = db.prepare('SELECT * FROM ms365_files WHERE id=?').get(req.params.id);
    if (!f) return res.status(404).json({ error: 'Not found' });
    await rateLimit();
    const r = await msFetch(account_id, `/me/drive/items/${f.item_id}/copy`, {
      method: 'POST',
      body: JSON.stringify({ parentReference: { path: target_path || '/drive/root:/' } }),
    });
    res.json({ ok: r.ok, status: r.status });
  });

  app.post('/api/ms365/files/:id/move', auth, async (req, res) => {
    const { account_id, target_folder_id } = req.body || {};
    const f = db.prepare('SELECT * FROM ms365_files WHERE id=?').get(req.params.id);
    if (!f) return res.status(404).json({ error: 'Not found' });
    await rateLimit();
    const r = await msFetch(account_id, `/me/drive/items/${f.item_id}`, {
      method: 'PATCH',
      body: JSON.stringify({ parentReference: { id: target_folder_id } }),
    });
    if (r.ok) db.prepare('UPDATE ms365_files SET parent_folder_id=? WHERE id=?').run(target_folder_id, req.params.id);
    res.json({ ok: r.ok });
  });

  app.post('/api/ms365/files/:id/rename', auth, async (req, res) => {
    const { account_id, name } = req.body || {};
    const f = db.prepare('SELECT * FROM ms365_files WHERE id=?').get(req.params.id);
    if (!f) return res.status(404).json({ error: 'Not found' });
    await rateLimit();
    const r = await msFetch(account_id, `/me/drive/items/${f.item_id}`, {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    });
    if (r.ok) db.prepare('UPDATE ms365_files SET file_name=? WHERE id=?').run(name, req.params.id);
    res.json({ ok: r.ok });
  });

  app.delete('/api/ms365/files/:id', auth, async (req, res) => {
    const { account_id } = req.query;
    const f = db.prepare('SELECT * FROM ms365_files WHERE id=?').get(req.params.id);
    if (f && account_id) {
      await msFetch(account_id, `/me/drive/items/${f.item_id}`, { method: 'DELETE' }).catch(() => null);
    }
    db.prepare('DELETE FROM ms365_files WHERE id=?').run(req.params.id);
    res.json({ ok: true });
  });

  app.get('/api/ms365/files/search', auth, async (req, res) => {
    const { account_id, q } = req.query;
    const rows = db.prepare(`SELECT * FROM ms365_files WHERE account_id=? AND file_name LIKE ?
      ORDER BY file_name LIMIT 100`).all(account_id, '%' + (q || '') + '%');
    res.json(rows);
  });

  app.post('/api/ms365/files/share', auth, async (req, res) => {
    const { account_id, type, email, role } = req.body || {};
    const f = db.prepare('SELECT * FROM ms365_files WHERE id=?').get(req.params.id);
    if (!f) return res.status(404).json({ error: 'Not found' });
    await rateLimit();
    const r = await msFetch(account_id, `/me/drive/items/${f.item_id}/invite`, {
      method: 'POST',
      body: JSON.stringify({
        recipients: email ? [{ email }] : [],
        requireSignIn: true,
        sendInvitation: true,
        roles: [role || 'read'],
      }),
    });
    res.json({ ok: r.ok, status: r.status });
  });

  app.get('/api/ms365/files/:id/thumbnails', auth, async (req, res) => {
    const { account_id } = req.query;
    const f = db.prepare('SELECT * FROM ms365_files WHERE id=?').get(req.params.id);
    if (!f) return res.status(404).json({ error: 'Not found' });
    await rateLimit();
    const r = await msFetch(account_id, `/me/drive/items/${f.item_id}/thumbnails`).catch(() => null);
    const j = r ? await r.json() : {};
    res.json(j);
  });

  app.get('/api/ms365/files/recent', auth, (req, res) => {
    const { account_id } = req.query;
    const rows = db.prepare(`SELECT * FROM ms365_files WHERE account_id=?
      ORDER BY synced_at DESC LIMIT 30`).all(account_id);
    res.json(rows);
  });

  app.post('/api/ms365/files/sync', auth, async (req, res) => {
    const { account_id } = req.body || {};
    try {
      const r = await syncFiles(account_id);
      res.json(r);
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  // ─── Teams (10) ──────────────────────────────────────────────────────────
  app.get('/api/ms365/teams/chats', auth, (req, res) => {
    const { account_id } = req.query;
    const rows = db.prepare(`SELECT * FROM ms365_teams_chats WHERE account_id=?
      ORDER BY last_message_at DESC LIMIT 100`).all(account_id);
    res.json(rows);
  });

  app.get('/api/ms365/teams/messages', auth, (req, res) => {
    const { chat_id } = req.query;
    const rows = db.prepare(`SELECT * FROM ms365_teams_messages WHERE chat_id=?
      ORDER BY sent_at ASC LIMIT 200`).all(chat_id);
    res.json(rows);
  });

  app.post('/api/ms365/teams/messages/send', auth, async (req, res) => {
    const { account_id, chat_id, body, importance } = req.body || {};
    await rateLimit();
    const r = await msFetch(account_id, `/me/chats/${chat_id}/messages`, {
      method: 'POST',
      body: JSON.stringify({
        body: { contentType: 'text', content: body },
        importance: importance || 'normal',
      }),
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok) {
      db.prepare(`INSERT INTO ms365_teams_messages
        (id, chat_id, message_id, body_text, importance, sent_at)
        VALUES (?,?,?,?,?,?)`)
        .run(uuidv4(), chat_id, j.id, body, importance || 'normal', new Date().toISOString());
    }
    res.json({ ok: r.ok, data: j });
  });

  app.post('/api/ms365/teams/chats/create', auth, async (req, res) => {
    const { account_id, members, topic } = req.body || {};
    await rateLimit();
    const chatType = (members && members.length > 1) ? 'group' : 'oneOnOne';
    const r = await msFetch(account_id, '/me/chats', {
      method: 'POST',
      body: JSON.stringify({
        chatType,
        topic: chatType === 'group' ? (topic || '') : undefined,
        members: (members || []).map(m => typeof m === 'string'
          ? { '@odata.type': '#microsoft.graph.aadUserConversationMember',
              'user': { id: m } }
          : m),
      }),
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.id) {
      db.prepare(`INSERT INTO ms365_teams_chats
        (id, account_id, chat_id, chat_type, topic, members)
        VALUES (?,?,?,?,?,?)`)
        .run(uuidv4(), account_id, j.id, chatType, topic || '',
          JSON.stringify(members || []));
    }
    res.json({ ok: r.ok, data: j });
  });

  app.post('/api/ms365/teams/sync', auth, async (req, res) => {
    const { account_id } = req.body || {};
    await rateLimit();
    const r = await msFetch(account_id, '/me/chats?$top=50').catch(() => null);
    if (!r || !r.ok) return res.json({ synced: 0 });
    const j = await r.json();
    const list = j.value || [];
    const upsert = db.prepare(`INSERT INTO ms365_teams_chats
      (id, account_id, chat_id, chat_type, topic, members, last_message_at,
       last_message_preview, unread_count)
      VALUES (?,?,?,?,?,?,?,?,?)
      ON CONFLICT(chat_id) DO UPDATE SET
        last_message_at=excluded.last_message_at,
        last_message_preview=excluded.last_message_preview,
        unread_count=excluded.unread_count`);
    for (const c of list) {
      upsert.run(uuidv4(), account_id, c.id, c.chatType || 'oneOnOne', c.topic || '',
        JSON.stringify((c.members || []).map(m => m.displayName)),
        c.lastUpdatedDateTime, c.preview || '', 0);
    }
    res.json({ synced: list.length });
  });

  app.get('/api/ms365/teams/channels', auth, (req, res) => {
    const { account_id, team_id } = req.query;
    if (!team_id) return res.status(400).json({ error: 'team_id required' });
    res.json([]); // requires async fetch in production
  });

  app.post('/api/ms365/teams/channels/send', auth, async (req, res) => {
    const { account_id, team_id, channel_id, body } = req.body || {};
    await rateLimit();
    const r = await msFetch(account_id,
      `/teams/${team_id}/channels/${channel_id}/messages`, {
        method: 'POST',
        body: JSON.stringify({ body: { contentType: 'text', content: body } }),
      });
    res.json({ ok: r.ok, status: r.status });
  });

  app.get('/api/ms365/teams/members', auth, (req, res) => {
    const { chat_id } = req.query;
    const chat = db.prepare('SELECT members FROM ms365_teams_chats WHERE chat_id=?').get(chat_id);
    res.json(chat ? safeArr(chat.members) : []);
  });

  app.post('/api/ms365/teams/meeting', auth, async (req, res) => {
    const { account_id, subject, start, end, attendees } = req.body || {};
    try {
      const r = await createTeamsMeeting(account_id, { subject, start, end, attendees });
      res.json(r);
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  // ─── Bookings (8) ────────────────────────────────────────────────────────
  app.get('/api/ms365/bookings', auth, (req, res) => {
    const { account_id, status } = req.query;
    let sql = 'SELECT * FROM ms365_bookings WHERE account_id=?';
    const params = [account_id];
    if (status) { sql += ' AND status=?'; params.push(status); }
    sql += ' ORDER BY start_time DESC LIMIT 200';
    res.json(db.prepare(sql).all(...params));
  });

  app.post('/api/ms365/bookings', auth, async (req, res) => {
    const { account_id } = req.body || {};
    try {
      const r = await createMSBooking(account_id, req.body || {});
      logMS(req.admin && req.admin.id, 'ms_booking_create', account_id);
      res.json(r);
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  app.put('/api/ms365/bookings/:id', auth, async (req, res) => {
    const { account_id } = req.body || {};
    const b = db.prepare('SELECT * FROM ms365_bookings WHERE id=? OR ms_booking_id=?')
      .get(req.params.id, req.params.id);
    if (!b) return res.status(404).json({ error: 'Not found' });
    await rateLimit();
    await msFetch(account_id,
      `/bookingBusinesses/${b.business_name || 'default'}/appointments/${b.ms_booking_id}`, {
        method: 'PATCH',
        body: JSON.stringify(req.body),
      }).catch(() => null);
    db.prepare(`UPDATE ms365_bookings SET
      notes=COALESCE(?,notes), status=COALESCE(?,status),
      start_time=COALESCE(?,start_time), end_time=COALESCE(?,end_time)
      WHERE id=?`)
      .run(req.body.notes || null, req.body.status || null,
        req.body.start_time || null, req.body.end_time || null, b.id);
    res.json({ ok: true });
  });

  app.delete('/api/ms365/bookings/:id', auth, (req, res) => {
    const { account_id } = req.query;
    const b = db.prepare('SELECT * FROM ms365_bookings WHERE id=?').get(req.params.id);
    if (b && account_id) {
      msFetch(account_id,
        `/bookingBusinesses/${b.business_name || 'default'}/appointments/${b.ms_booking_id}`,
        { method: 'DELETE' }).catch(() => null);
    }
    db.prepare('DELETE FROM ms365_bookings WHERE id=?').run(req.params.id);
    res.json({ ok: true });
  });

  app.get('/api/ms365/bookings/availability', auth, async (req, res) => {
    const { account_id, service_id, staff_id, start, end } = req.query;
    await rateLimit();
    if (service_id) {
      const r = await msFetch(account_id,
        `/bookingBusinesses/${req.query.business_id || 'default'}/services/${service_id}/timeSlots` +
        `?startTime=${encodeURIComponent(start || new Date().toISOString())}` +
        `&endTime=${encodeURIComponent(end || new Date(Date.now() + 86400000).toISOString())}`);
      const j = await r.json().catch(() => ({}));
      return res.json(j);
    }
    const events = db.prepare(`SELECT start_datetime, end_datetime FROM ms365_calendar_events
      WHERE account_id=? AND start_datetime >= ? AND start_datetime < ?`)
      .all(account_id, start || new Date().toISOString(),
        end || new Date(Date.now() + 86400000).toISOString());
    res.json({ busy: events });
  });

  app.post('/api/ms365/bookings/:id/cancel', auth, async (req, res) => {
    const { account_id, reason } = req.body || {};
    const b = db.prepare('SELECT * FROM ms365_bookings WHERE id=?').get(req.params.id);
    if (!b) return res.status(404).json({ error: 'Not found' });
    await rateLimit();
    await msFetch(account_id,
      `/bookingBusinesses/${b.business_name || 'default'}/appointments/${b.ms_booking_id}/cancel`,
      { method: 'POST', body: JSON.stringify({ cancellationReason: reason || '' }) }
    ).catch(() => null);
    db.prepare(`UPDATE ms365_bookings SET status='cancelled' WHERE id=?`).run(b.id);
    res.json({ ok: true });
  });

  app.get('/api/ms365/bookings/staff', auth, async (req, res) => {
    const { account_id, business_id } = req.query;
    await rateLimit();
    const r = await msFetch(account_id,
      `/bookingBusinesses/${business_id || 'default'}/staffMembers`).catch(() => null);
    const j = r ? await r.json() : { value: [] };
    res.json(j.value || []);
  });

  app.post('/api/ms365/bookings/sync', auth, async (req, res) => {
    const { account_id, business_id } = req.body || {};
    await rateLimit();
    const r = await msFetch(account_id,
      `/bookingBusinesses/${business_id || 'default'}/appointments?$top=200`).catch(() => null);
    if (!r || !r.ok) return res.json({ synced: 0 });
    const j = await r.json();
    const list = j.value || [];
    let n = 0;
    const upsert = db.prepare(`INSERT INTO ms365_bookings
      (id, account_id, ms_booking_id, business_name, service_name, customer_name,
       customer_email, customer_phone, staff_id, start_time, end_time, duration_min,
       price, currency, notes, status, service_id, industry_key, synced_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, datetime('now'))
      ON CONFLICT(ms_booking_id) DO UPDATE SET
        status=excluded.status, notes=excluded.notes, synced_at=datetime('now')`);
    for (const b of list) {
      const svc = b.serviceInfo || {};
      const cust = b.customerInfo || {};
      upsert.run(uuidv4(), account_id, b.id,
        b.businessName || '',
        svc.defaultDisplayName || '',
        cust.name || '', cust.emailAddress || '', cust.phone || '',
        b.staffMemberId || null,
        b.startDateTime || '', b.endDateTime || '',
        svc.defaultDuration || 30,
        svc.defaultPrice || 0, 'INR',
        b.notes || '',
        b.status || 'pending', svc.id || null,
        req.body.industry_key || '');
      n += 1;
    }
    res.json({ synced: n });
  });

  // ─── Tasks (8) ───────────────────────────────────────────────────────────
  app.get('/api/ms365/tasks/lists', auth, async (req, res) => {
    const { account_id } = req.query;
    await rateLimit();
    const r = await msFetch(account_id, '/me/todo/lists').catch(() => null);
    const j = r ? await r.json() : { value: [] };
    res.json(j.value || []);
  });

  app.get('/api/ms365/tasks', auth, (req, res) => {
    const { account_id } = req.query;
    const rows = db.prepare(`SELECT * FROM ms365_todo_tasks WHERE account_id=?
      ORDER BY due_datetime ASC LIMIT 200`).all(account_id);
    res.json(rows);
  });

  app.post('/api/ms365/tasks', auth, async (req, res) => {
    const { account_id } = req.body || {};
    try {
      const r = await createTodoTask(account_id, req.body || {});
      res.json(r);
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  app.post('/api/ms365/tasks/:id/complete', auth, async (req, res) => {
    const { account_id } = req.body || {};
    const t = db.prepare('SELECT * FROM ms365_todo_tasks WHERE id=? OR ms_task_id=?')
      .get(req.params.id, req.params.id);
    if (!t) return res.status(404).json({ error: 'Not found' });
    await rateLimit();
    const r = await msFetch(account_id,
      `/me/todo/lists/${t.list_id}/tasks/${t.ms_task_id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'completed', completedDateTime: { dateTime: new Date().toISOString(), timeZone: 'UTC' } }),
      });
    if (r.ok) {
      db.prepare(`UPDATE ms365_todo_tasks SET status='completed', completed_at=datetime('now') WHERE id=?`)
        .run(t.id);
    }
    res.json({ ok: r.ok });
  });

  app.post('/api/ms365/tasks/:id/update', auth, async (req, res) => {
    const { account_id } = req.body || {};
    const t = db.prepare('SELECT * FROM ms365_todo_tasks WHERE id=? OR ms_task_id=?')
      .get(req.params.id, req.params.id);
    if (!t) return res.status(404).json({ error: 'Not found' });
    await rateLimit();
    const r = await msFetch(account_id,
      `/me/todo/lists/${t.list_id}/tasks/${t.ms_task_id}`, {
        method: 'PATCH',
        body: JSON.stringify(req.body),
      });
    res.json({ ok: r.ok });
  });

  app.delete('/api/ms365/tasks/:id', auth, async (req, res) => {
    const { account_id } = req.query;
    const t = db.prepare('SELECT * FROM ms365_todo_tasks WHERE id=?').get(req.params.id);
    if (t && account_id) {
      await msFetch(account_id,
        `/me/todo/lists/${t.list_id}/tasks/${t.ms_task_id}`,
        { method: 'DELETE' }).catch(() => null);
    }
    db.prepare('DELETE FROM ms365_todo_tasks WHERE id=?').run(req.params.id);
    res.json({ ok: true });
  });

  app.post('/api/ms365/tasks/sync', auth, async (req, res) => {
    const { account_id } = req.body || {};
    await rateLimit();
    const lr = await msFetch(account_id, '/me/todo/lists').catch(() => null);
    if (!lr || !lr.ok) return res.json({ synced: 0 });
    const lj = await lr.json();
    const lists = lj.value || [];
    let n = 0;
    const upsertTask = db.prepare(`INSERT INTO ms365_todo_tasks
      (id, account_id, list_id, ms_task_id, title, body, due_datetime,
       importance, status, completed_at, categories, industry_key, synced_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?, datetime('now'))
      ON CONFLICT(ms_task_id) DO UPDATE SET
        title=excluded.title, status=excluded.status, synced_at=datetime('now')`);
    for (const list of lists) {
      const tr = await msFetch(account_id,
        `/me/todo/lists/${list.id}/tasks?$top=100`).catch(() => null);
      if (!tr || !tr.ok) continue;
      const tj = await tr.json();
      for (const t of tj.value || []) {
        upsertTask.run(uuidv4(), account_id, list.id, t.id,
          t.title || '', t.body && t.body.content || '',
          t.dueDateTime && t.dueDateTime.dateTime || '',
          t.importance || 'normal', t.status || 'notStarted',
          t.completedDateTime && t.completedDateTime.dateTime || '',
          JSON.stringify(t.categories || []),
          req.body.industry_key || '');
        n += 1;
      }
    }
    res.json({ synced: n });
  });

  // ─── Workflows (10) ──────────────────────────────────────────────────────
  app.get('/api/ms365/workflows', auth, (req, res) => {
    const { page_id } = req.query;
    const rows = page_id
      ? db.prepare('SELECT * FROM ms365_workflows WHERE page_id=? ORDER BY created_at DESC').all(page_id)
      : db.prepare('SELECT * FROM ms365_workflows ORDER BY created_at DESC LIMIT 100').all();
    res.json(rows);
  });

  app.post('/api/ms365/workflows', auth, (req, res) => {
    const { page_id, name, description, trigger_event, trigger_conditions, ms_actions, industry_key } = req.body || {};
    const id = uuidv4();
    db.prepare(`INSERT INTO ms365_workflows
      (id, page_id, name, description, trigger_event, trigger_conditions, ms_actions, industry_key)
      VALUES (?,?,?,?,?,?,?,?)`)
      .run(id, page_id || null, name || 'Unnamed', description || '',
        trigger_event || 'booking_created',
        trigger_conditions || '{}',
        ms_actions || '[]', industry_key || '');
    logMS(req.admin && req.admin.id, 'wf_create', id);
    res.json({ id });
  });

  app.put('/api/ms365/workflows/:id', auth, (req, res) => {
    const { name, description, trigger_event, trigger_conditions, ms_actions, active } = req.body || {};
    db.prepare(`UPDATE ms365_workflows SET
      name=COALESCE(?,name), description=COALESCE(?,description),
      trigger_event=COALESCE(?,trigger_event),
      trigger_conditions=COALESCE(?,trigger_conditions),
      ms_actions=COALESCE(?,ms_actions),
      active=COALESCE(?,active)
      WHERE id=?`)
      .run(name || null, description || null, trigger_event || null,
        trigger_conditions || null, ms_actions || null,
        active != null ? active : null, req.params.id);
    res.json({ ok: true });
  });

  app.delete('/api/ms365/workflows/:id', auth, (req, res) => {
    db.prepare('DELETE FROM ms365_workflows WHERE id=?').run(req.params.id);
    res.json({ ok: true });
  });

  app.post('/api/ms365/workflows/:id/run', auth, async (req, res) => {
    const wf = db.prepare('SELECT * FROM ms365_workflows WHERE id=?').get(req.params.id);
    if (!wf) return res.status(404).json({ error: 'Not found' });
    const actions = safeArr(wf.ms_actions);
    const results = [];
    for (const act of actions) {
      try {
        if (act.type === 'send_email') {
          const r = await sendEmail(act.account_id, act.payload || {});
          results.push({ type: act.type, ok: r.ok });
        } else if (act.type === 'create_event') {
          const r = await createCalendarEvent(act.account_id, act.payload || {});
          results.push({ type: act.type, ok: r.ok });
        } else if (act.type === 'create_todo') {
          const r = await createTodoTask(act.account_id, act.payload || {});
          results.push({ type: act.type, ok: r.ok });
        } else if (act.type === 'upload_onedrive') {
          const r = await uploadToOneDrive(act.account_id, act.payload || {});
          results.push({ type: act.type, ok: r.ok });
        } else if (act.type === 'teams_message') {
          const r = await msFetch(act.account_id,
            `/me/chats/${act.chat_id}/messages`, {
              method: 'POST',
              body: JSON.stringify({ body: { contentType: 'text', content: act.body || '' } }),
            });
          results.push({ type: act.type, ok: r.ok });
        } else {
          results.push({ type: act.type, ok: false, error: 'unknown action' });
        }
      } catch (e) {
        results.push({ type: act.type, ok: false, error: e.message });
      }
    }
    db.prepare(`UPDATE ms365_workflows SET run_count=run_count+1 WHERE id=?`).run(req.params.id);
    res.json({ ok: true, results });
  });

  app.get('/api/ms365/workflows/:id/logs', auth, (req, res) => {
    const wf = db.prepare('SELECT * FROM ms365_workflows WHERE id=?').get(req.params.id);
    if (!wf) return res.json([]);
    res.json([{
      id: wf.id,
      run_count: wf.run_count,
      last_run_at: wf.created_at,
      actions: safeArr(wf.ms_actions).length,
    }]);
  });

  app.post('/api/ms365/workflows/:id/toggle', auth, (req, res) => {
    const wf = db.prepare('SELECT active FROM ms365_workflows WHERE id=?').get(req.params.id);
    if (!wf) return res.status(404).json({ error: 'Not found' });
    db.prepare(`UPDATE ms365_workflows SET active=? WHERE id=?`).run(wf.active ? 0 : 1, req.params.id);
    res.json({ ok: true, active: !wf.active });
  });

  app.get('/api/ms365/workflows/templates', auth, (req, res) => {
    const industry = req.query.industry;
    const templates = [];
    Object.entries(MS365_INDUSTRY_AUTOMATIONS).forEach(([key, items]) => {
      if (!industry || industry === key) {
        items.forEach(t => templates.push({ industry: key, ...t }));
      }
    });
    res.json(templates);
  });

  app.post('/api/ms365/workflows/from-template', auth, (req, res) => {
    const { page_id, industry, action, name } = req.body || {};
    const items = (MS365_INDUSTRY_AUTOMATIONS[industry] || []);
    const tpl = items.find(t => t.action === action);
    if (!tpl) return res.status(404).json({ error: 'Template not found' });
    const id = uuidv4();
    db.prepare(`INSERT INTO ms365_workflows
      (id, page_id, name, description, trigger_event, ms_actions, industry_key)
      VALUES (?,?,?,?,?,?,?)`)
      .run(id, page_id || null, name || tpl.name,
        'Auto-generated from ' + industry + ' template',
        'booking_created',
        JSON.stringify([{ type: action, payload: {} }]),
        industry);
    res.json({ id });
  });

  app.get('/api/ms365/industries', auth, (req, res) => {
    res.json(Object.keys(MS365_INDUSTRY_AUTOMATIONS));
  });

  return { ok: true };
}

module.exports = {
  schema,
  seed,
  init,
};
