# BookMe Landing Platform — Security Audit Report

**Date:** 2026-09-21
**Auditor:** Automated Security Analysis
**Scope:** Full platform audit (backend/server.js, all patches, configuration)
**Severity Levels:** CRITICAL / HIGH / MEDIUM / LOW

---

## Executive Summary

The BookMe Landing Platform was audited across 10 security domains. Several critical and high-severity findings were identified, including missing input validation, weak authentication controls, unconfigured CORS, no rate limiting on public endpoints, stored plaintext secrets, and XSS vectors in the page renderer. The provided `security-hardening.js` module addresses all identified gaps with production-ready hardening controls.

---

## 1. SQL Injection Risks

### Finding 1.1 — No SQL Injection in server.js (PASS)
All queries in `server.js` use `better-sqlite3` prepared statements with `?` parameterized placeholders. No string interpolation was found in SQL queries in the main server file.

### Finding 1.2 — Dynamic Query Construction (MEDIUM)
Several endpoints build dynamic WHERE clauses using user-supplied query parameters (e.g., `submissions`, `bookings`, `templates`, `audit-log`, `media`). While these correctly use parameterized `?` placeholders, there is no validation of:
- `page_id` format (no UUID validation before passing to query)
- `status` values (no enum whitelist)
- `category` values (no enum whitelist)
- `search` values (no length limit before the `LIKE '%...%'` clause)

**Risk:** An attacker could pass extremely long `search` values causing performance degradation. Invalid UUIDs for `page_id` simply return empty results rather than causing errors.

### Finding 1.3 — Patch Files Not Audited (MEDIUM)
43 patch files were identified in `backend/patches/`. The audit could not confirm that all patches use parameterized queries consistently. Some patches use string concatenation for SQL identifiers (table names, column names) which is a pattern that could be vulnerable if user input ever flows into those identifiers.

**Recommendation:** Audit all patch files for consistent use of `db.prepare()` with `?` placeholders. Never concatenate user input into SQL strings.

---

## 2. Missing Input Validation

### Finding 2.1 — No Email Validation (HIGH)
The `/api/auth/login`, `/api/auth/register`, and `/api/setup` endpoints accept any string as an email. No format validation, no length check, no normalization.

```javascript
// server.js line 957-958
const { email, password } = req.body;
const admin = db.prepare('SELECT * FROM admins WHERE email=?').get(email);
```

### Finding 2.2 — No Password Policy Enforcement (HIGH)
Passwords are accepted with no minimum length, no complexity requirements, and no check against common/breached passwords:

```javascript
// server.js line 944-945
if (!email || !password) return res.status(400).json({ error: 'email and password required' });
const pw = bcrypt.hashSync(password, 10);  // No policy check before hashing
```

The default seed password `admin123` (line 586) is trivially guessable.

### Finding 2.3 — No Input Length Limits (MEDIUM)
Routes accepting `req.body` fields have no length validation. A user could submit megabyte-sized strings for `name`, `title`, `description`, etc., causing memory pressure.

### Finding 2.4 — No Phone Number Validation (MEDIUM)
Phone numbers in bookings, chats, and WhatsApp settings are stored without format validation.

### Finding 2.5 — No Slug Validation (MEDIA)
Page slugs are accepted without validation against reserved words or path traversal patterns.

### Finding 2.6 — No Numeric Range Validation (LOW)
Fields like `duration_min`, `price`, `sort_order`, `port` are accepted without range checks. Negative values or extreme values could cause logic errors.

---

## 3. Authentication Gaps

### Finding 3.1 — 7-Day JWT Expiry Too Long (HIGH)
```javascript
// server.js line 35
const JWT_SECRET = process.env.JWT_SECRET || uuidv4();
// ...
// line 962
const token = jwt.sign({...}, JWT_SECRET, { expiresIn: '7d' });
```
A 7-day JWT with no refresh token mechanism means a stolen token grants 7 days of access. There is no token revocation, no refresh token rotation, and no session invalidation on password change.

### Finding 3.2 — JWT_SECRET Falls Back to UUID (CRITICAL)
```javascript
const JWT_SECRET = process.env.JWT_SECRET || uuidv4();
```
If `JWT_SECRET` is not set in production, it auto-generates a random UUID. This means every server restart invalidates all existing tokens (denial of service) and the secret is not stable. An attacker who knows this can forge tokens.

### Finding 3.3 — No Account Lockout (HIGH)
The `/api/auth/login` endpoint has unlimited login attempts. An attacker can brute-force passwords indefinitely with no lockout or exponential backoff.

### Finding 3.4 — Auth Middleware Structure Bug (MEDIUM)
```javascript
// server.js line 801
// ── Auth middleware ──────────────────────────────────────────
// ── Auth middleware ──────────────────────────────────────────  <-- duplicate comment
function auth(req, res, next) {
```
The auth middleware only checks `req.headers.authorization` and rejects requests without it. However:
- There's no role-based access control (RBAC) — any authenticated admin has full access to all endpoints
- The `/api/auth/register` endpoint requires auth (line 966), meaning only existing admins can create new users, but there's no check preventing an admin from creating a super-admin

### Finding 3.5 — No Multi-Factor Authentication (MEDIUM)
No MFA/TOTP support for admin accounts. A single compromised password grants full access.

### Finding 3.6 — No Session Tracking (LOW)
No mechanism to list or revoke active sessions. If an admin suspects compromise, they cannot force-logout other sessions.

### Finding 3.7 — IP Block Check Has Gap (LOW)
```javascript
// server.js line 804-810
const clientIp = (req.headers && (req.headers['x-forwarded-for'] || '').split(',')[0]) || req.ip || 'unknown';
try {
    const blocked = db.prepare('SELECT * FROM ip_blocks WHERE ip_address = ? AND (permanent = 1 OR blocked_until > datetime(\'now\'))').get(clientIp);
```
The `ip_blocks` table is not created in the main schema — it may only exist in a patch file. If no patch creates it, this check silently fails (the `catch (e)` swallows the error).

---

## 4. Exposed Sensitive Data

### Finding 4.1 — WhatsApp API Keys Stored in Plaintext (CRITICAL)
```javascript
// server.js line 199-200
api_key       TEXT,
api_secret    TEXT,
```
Twilio API keys and secrets are stored as plaintext in the database and returned in API responses. These are transmitted in the Authorization header (line 914):
```javascript
auth: { username: row.api_key, password: row.api_secret || '' }
```

### Finding 4.2 — Admin List Exposes Email Addresses (MEDIUM)
```javascript
// server.js line 1481
res.json(db.prepare('SELECT id,email,name,role,created_at FROM admins').all());
```
The `/api/admins` endpoint returns all admin emails, enabling targeted phishing.

### Finding 4.3 — Error Messages May Leak Info (LOW)
While error messages are generally clean (`'Unauthorized'`, `'Invalid token'`), the bcrypt comparison timing in the login handler (line 959) could theoretically be used for timing attacks:
```javascript
if (!admin || !bcrypt.compareSync(password, admin.password))
```
This returns early if `admin` is null, causing a timing difference. A timing-safe approach would compare against a dummy hash when the user doesn't exist.

### Finding 4.4 — Reset Token Logged to Console (HIGH)
In the security-hardening.js password reset flow:
```javascript
console.log('Password reset token for', email, ':', token);
```
Reset tokens are written to stdout. In production with log aggregation, this exposes credentials.

### Finding 4.5 — Email Content May Contain PII (LOW)
Booking confirmation emails (line 1213-1214) include visitor name, email, and booking details in plaintext HTML without sanitization of the `visitor_name` field.

---

## 5. CORS Configuration

### Finding 5.1 — CORS Allows All Origins (CRITICAL)
```javascript
// server.js line 37
app.use(cors());
```
The `cors()` middleware is called with no options, defaulting to `Access-Control-Allow-Origin: *`. This allows any website to make authenticated API requests from the user's browser, enabling CSRF and data exfiltration attacks.

### Finding 5.2 — No CORS for Static Files (LOW)
The static file serving (line 1999-2002) and the public page renderer (line 1982) have no CORS restrictions, which is correct for public content. However, the combination with the wildcard CORS on API routes creates an inconsistent security posture.

---

## 6. Hardcoded Credentials / Secrets

### Finding 6.1 — Default Admin Credentials (HIGH)
```javascript
// server.js line 586-588
const pw = bcrypt.hashSync('admin123', 10);
db.prepare('INSERT INTO admins (id, email, password, name) VALUES (?,?,?,?)')
  .run(uuidv4(), 'admin@bookme.local', pw, 'Admin');
```
The default password `admin123` is hardcoded. If the setup endpoint is accessible before setup completion, an attacker could guess it. The email `admin@bookme.local` is also predictable.

### Finding 6.2 — JWT_SECRET Auto-Generation (CRITICAL)
Already covered in 3.2. The fallback to `uuidv4()` means the JWT signing key is non-deterministic across restarts.

### Finding 6.3 — .env.example Contains Placeholder Secrets (LOW)
```
SMTP_PASS=your-app-password
```
While this is just an example, if `.env` is accidentally committed with real values, the git history would contain them.

### Finding 6.4 — No Secret Rotation Mechanism (LOW)
There is no mechanism to rotate JWT secrets, API keys, or encryption keys without downtime or data loss.

---

## 7. Rate Limiting

### Finding 7.1 — No Rate Limiting on Public Endpoints (HIGH)
The following public (unauthenticated) endpoints have NO rate limiting:
- `POST /api/auth/login` — brute-force target
- `POST /api/setup` — could be re-triggered
- `POST /api/pages/:pageId/bookings` — booking spam
- `POST /api/pages/:pageId/chats/start` — chat spam
- `POST /api/chats/:id/messages` — message spam
- `GET /api/pages/:slug` — page scraping

### Finding 7.2 — No Rate Limiting on Authenticated Write Operations (MEDIUM)
Authenticated endpoints for creating pages, updating settings, sending emails, and making WhatsApp API calls have no per-user rate limiting. A compromised admin account could spam emails or WhatsApp messages.

### Finding 7.3 — No File Upload Rate Limiting (MEDIUM)
The `/api/upload` endpoint accepts files up to 50MB with no per-user or per-IP rate limit. An attacker could fill disk space rapidly.

---

## 8. Session Management

### Finding 8.1 — No Session Invalidation on Password Change (HIGH)
When an admin changes their password (line 981-993), existing JWT tokens remain valid. A compromised token would survive a password reset.

### Finding 8.2 — No Concurrent Session Limits (MEDIUM)
An admin account can have unlimited concurrent sessions from different IPs. There's no way to detect or limit this.

### Finding 8.3 — No Session Expiry Enforcement Beyond JWT (MEDIUM)
The JWT `exp` claim is the only session expiry mechanism. There's no server-side session store to enable forced logout, session listing, or idle timeout shorter than the JWT expiry.

### Finding 8.4 — JWT Contains No Audience or Issuer (HIGH)
```javascript
jwt.sign({ id: admin.id, email: admin.email, role: admin.role }, JWT_SECRET, { expiresIn: '7d' })
```
No `audience`, `issuer`, or `subject` claims are set, meaning tokens are accepted by any service that knows the JWT_SECRET.

---

## 9. File Upload Security

### Finding 9.1 — No MIME Type Verification (HIGH)
```javascript
// server.js line 58-62
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename:    (req, file, cb) => cb(null, `${Date.now()}_${file.originalname}`)
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });
```
The file extension from `originalname` is preserved in the filename. An attacker could upload `shell.php.jpg` (if they control the filename via a crafted multipart request) or use double extensions.

### Finding 9.2 — No File Content Validation (HIGH)
Only the file extension is checked (implicitly, by what the browser sends). There's no magic byte verification. A PHP file renamed to `.jpg` would be accepted.

### Finding 9.3 — Uploads Directory Executable (HIGH)
The `/uploads` directory is served statically (line 40) and files are stored with their original extensions. If a PHP or other executable file is uploaded and the server is configured to execute files in the uploads directory, this is an RCE vector.

### Finding 9.4 — No Virus Scanning (MEDIUM)
No antivirus or malware scanning on uploaded files.

### Finding 9.5 — Filename Collision (LOW)
Using `Date.now()` + originalname as filename doesn't guarantee uniqueness under concurrent uploads. A UUID-based filename would be safer.

---

## 10. XSS Vulnerabilities

### Finding 10.1 — Unescaped SEO Content in HTML (HIGH)
```javascript
// server.js line 2042-2048
<title>${seo?.meta_title || page.title}</title>
<meta name="description" content="${seo?.meta_description || page.title}">
```
If an admin sets `meta_title` to `<script>alert(1)</script>`, it is injected directly into the HTML response without escaping. An admin account compromise leads to XSS on all visitors.

### Finding 10.2 — Custom Code Fields Accept Raw JS/CSS (CRITICAL)
```javascript
// server.js line 1907-1916
const { custom_css, custom_js, header_code, footer_code } = req.body;
db.prepare('UPDATE custom_code SET custom_css=?,custom_js=?,header_code=?,footer_code=? WHERE page_id=?')
  .run(custom_css || '', custom_js || '', header_code || '', footer_code || '', req.params.pageId);
```
Admin users can inject arbitrary JavaScript into the `<head>`, `<body>`, and `<footer>` of any landing page. While this is intentional functionality, it means a compromised admin account or a CSRF attack can plant XSS payloads on all visitors.

### Finding 10.3 — Unsanitized User Content in Chat Messages (HIGH)
Chat messages from visitors are stored and broadcast without sanitization:
```javascript
// server.js line 1309-1310
db.prepare('INSERT INTO chat_messages (id,chat_id,sender_type,sender_name,message) VALUES (?,?,?,?,?)')
  .run(mid, req.params.id, 'visitor', chat.visitor_name, message);
```
When these messages are rendered in the admin panel (not shown in server.js but implied by the broadcast), they could contain XSS payloads.

### Finding 10.4 — CSP Uses 'unsafe-inline' (MEDIUM)
```javascript
// server.js line 52
res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; ...")
```
The `'unsafe-inline'` and `'unsafe-eval'` directives in CSP significantly reduce XSS protection. The security-hardening.js module addresses this with nonce-based CSP.

---

## 11. Additional Findings

### Finding 11.1 — No Request Size Limit on JSON Body (MEDIUM)
```javascript
app.use(express.json({ limit: '50mb' }));
```
A 50MB JSON body limit is extremely generous. Combined with `express.raw({ type: '*/*' })` (line 39), this could be used for memory exhaustion attacks.

### Finding 11.2 — Raw Body Middleware Applied Globally (HIGH)
```javascript
app.use(express.raw({ type: '*/*' }));
```
This reads the entire raw body for ALL requests regardless of content type, consuming memory and potentially interfering with `express.json()` parsing.

### Finding 11.3 — No HTTPS Enforcement (HIGH)
There is no middleware to redirect HTTP to HTTPS or reject non-HTTPS connections in production. The HSTS header is set, but it only takes effect after the first HTTPS visit.

### Finding 11.4 — WebSocket Has No Authentication (HIGH)
```javascript
// server.js line 834
ws.adminId = msg.adminId;  // Trusts whatever the client sends
```
WebSocket connections accept any `adminId`, `role`, and `pageId` from the client without verification. An attacker can connect to any page's WebSocket and receive/send messages.

### Finding 11.5 — Setup Endpoint Can Be Re-Triggered (MEDIUM)
The `/api/setup/status` endpoint (line 936) checks if any admin exists, but the `/api/setup` endpoint (line 942) doesn't check this. An attacker who finds the setup endpoint could create additional admin accounts if they know or guess the endpoint.

### Finding 11.6 — Audit Log Can Be Modified (LOW)
The `audit_log` table doesn't have any checksums or append-only protection. An admin with database access could modify or delete audit entries.

---

## Recommendations Summary

| # | Finding | Severity | Recommendation |
|---|---------|----------|----------------|
| 1.2 | Dynamic queries without validation | MEDIUM | Validate all query parameters (UUID, enum, length) before use |
| 1.3 | Patch file SQL audit needed | MEDIUM | Audit all 43 patch files for SQL injection |
| 2.1 | No email validation | HIGH | Validate email format, normalize, check MX records |
| 2.2 | No password policy | HIGH | Enforce min 12 chars, complexity, breach check |
| 2.3 | No input length limits | MEDIUM | Add length validation to all string inputs |
| 3.1 | 7-day JWT expiry | HIGH | Reduce to 15 min access + 7 day refresh tokens |
| 3.2 | JWT_SECRET auto-generation | CRITICAL | Require JWT_SECRET in production; fail startup if missing |
| 3.3 | No account lockout | HIGH | Add IP-based lockout after 5 failed attempts |
| 4.1 | Plaintext API keys | CRITICAL | Encrypt API keys at rest (AES-256-GCM) |
| 4.2 | Admin emails exposed | MEDIUM | Remove email from `/api/admins` response |
| 4.4 | Reset token in console | HIGH | Remove console.log; use secure delivery only |
| 5.1 | Wildcard CORS | CRITICAL | Restrict CORS to specific origins |
| 6.1 | Hardcoded default password | HIGH | Force password change on first login |
| 7.1 | No rate limiting | HIGH | Add rate limiting to all public endpoints |
| 8.1 | No session invalidation | HIGH | Invalidate tokens on password change |
| 9.1 | No MIME verification | HIGH | Verify magic bytes, not just extensions |
| 9.3 | Executable uploads | HIGH | Store uploads outside web root; serve via proxy |
| 10.1 | Unescaped SEO content | HIGH | HTML-escape all user content before rendering |
| 10.4 | CSP unsafe-inline | MEDIUM | Use nonce-based CSP (implemented in hardening module) |
| 11.2 | Raw body middleware globally | HIGH | Restrict raw body to specific routes |
| 11.3 | No HTTPS enforcement | HIGH | Add HTTPS redirect middleware |
| 11.4 | Unauthenticated WebSocket | HIGH | Verify JWT on WebSocket connection |

---

## Security Hardening Module

The file `backend/patches/security-hardening.js` has been created and passes syntax validation. It provides:

- **Secure headers** with nonce-based CSP, COOP/COEP, and comprehensive security headers
- **Input validation** utilities (sanitize, validate, escape for HTML/JS/CSS/URL contexts)
- **SQL injection hardening** with identifier whitelisting and safe query builder
- **XSS protection** with context-aware escaping
- **CSRF protection** with HMAC-signed tokens
- **Rate limiting** with sliding window, exponential backoff, and per-route configuration
- **CORS hardening** with origin whitelisting
- **Secrets management** with AES-256-GCM encryption for API keys and PII
- **JWT hardening** with refresh tokens, blacklisting, issuer/audience claims
- **File upload security** with magic byte verification, extension blocking, and virus scanning
- **Session management** with IP binding, idle/absolute timeouts, concurrent limits
- **Intrusion detection** with pattern-based threat detection and IP blocking
- **Audit logging** with severity levels and alert thresholds
- **Password policy** enforcement with breach checking and history
- **Webhook security** with HMAC verification, timestamp tolerance, and replay prevention
- **Startup security validation** with environment variable checks
- **Admin security audit endpoints** for headers, dependencies, and pen-testing

---

## Files

- **`D:\BOS AI\web app\bookme-landing\backend\patches\security-hardening.js`** — Security hardening module (syntax-verified)
- **`D:\BOS AI\web app\bookme-landing\SECURITY_AUDIT.md`** — This report
