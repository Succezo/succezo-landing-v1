/**
 * INVOICE & RECEIPT SYSTEM — PDF invoices, receipts, payment tracking, tax calculation
 */
const invoiceSystem = {
  schema: `
CREATE TABLE IF NOT EXISTS invoices (
  id              TEXT PRIMARY KEY,
  admin_id        TEXT NOT NULL,
  invoice_number  TEXT UNIQUE NOT NULL,
  booking_id      TEXT,
  client_id       TEXT,
  client_name     TEXT NOT NULL,
  client_email    TEXT NOT NULL,
  client_address  TEXT DEFAULT '',
  currency        TEXT DEFAULT 'USD',
  subtotal        REAL DEFAULT 0,
  tax_rate        REAL DEFAULT 0,
  tax_amount      REAL DEFAULT 0,
  discount_amount REAL DEFAULT 0,
  total           REAL DEFAULT 0,
  amount_paid     REAL DEFAULT 0,
  status          TEXT DEFAULT 'draft',     -- draft | sent | paid | overdue | cancelled
  due_date        TEXT,
  notes           TEXT,
  terms           TEXT DEFAULT 'Payment due upon receipt.',
  items_json      TEXT DEFAULT '[]',
  settings_json   TEXT DEFAULT '{}',
  pdf_url         TEXT,
  sent_at         TEXT,
  paid_at         TEXT,
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS invoice_payments (
  id              TEXT PRIMARY KEY,
  invoice_id      TEXT NOT NULL,
  amount          REAL NOT NULL,
  method          TEXT DEFAULT 'manual',    -- manual | stripe | paypal | razorpay | bank_transfer
  transaction_id  TEXT,
  currency        TEXT DEFAULT 'USD',
  notes           TEXT,
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS invoice_templates (
  id              TEXT PRIMARY KEY,
  admin_id        TEXT NOT NULL,
  name            TEXT NOT NULL,
  is_default      INTEGER DEFAULT 0,
  header_html     TEXT DEFAULT '',
  footer_html     TEXT DEFAULT '',
  primary_color   TEXT DEFAULT '#3B82F6',
  logo_url        TEXT,
  company_name    TEXT,
  company_address TEXT,
  company_email   TEXT,
  company_phone   TEXT,
  tax_label       TEXT DEFAULT 'Tax',
  currency_symbol  TEXT DEFAULT '$',
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS receipts (
  id              TEXT PRIMARY KEY,
  invoice_id      TEXT NOT NULL,
  receipt_number  TEXT UNIQUE NOT NULL,
  amount          REAL NOT NULL,
  method          TEXT,
  transaction_id  TEXT,
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_invoices_admin ON invoices(admin_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
`,

  seed(db) {
    db.exec(`INSERT OR IGNORE INTO invoice_templates (id, admin_id, name, is_default) VALUES ('tpl_default', 'global', 'Default Template', 1)`);
  },

  init(app, db, auth, audit, uuidv4) {
    const requireAuth = auth(['admin', 'manager', 'agent']);

    // ── Invoice CRUD ───────────────────────────────────────
    app.get('/api/invoices', requireAuth, (req, res) => {
      const { status, page = 1, limit = 25 } = req.query;
      let where = 'admin_id = ?';
      const params = [req.user.admin_id];
      if (status) { where += ' AND status = ?'; params.push(status); }
      const offset = (parseInt(page) - 1) * parseInt(limit);
      const rows = db.prepare(`SELECT * FROM invoices WHERE ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, parseInt(limit), offset);
      const total = db.prepare(`SELECT count(*) as cnt FROM invoices WHERE ${where}`).get(...params);
      res.json({ invoices: rows.map(r => ({ ...r, items_json: JSON.parse(r.items_json || '[]') })), total: total.cnt, page: parseInt(page) });
    });

    app.get('/api/invoices/:id', requireAuth, (req, res) => {
      const invoice = db.prepare('SELECT * FROM invoices WHERE id = ? AND admin_id = ?').get(req.params.id, req.user.admin_id);
      if (!invoice) return res.status(404).json({ error: 'Not found' });
      const payments = db.prepare('SELECT * FROM invoice_payments WHERE invoice_id = ? ORDER BY created_at DESC').all(req.params.id);
      res.json({ ...invoice, items_json: JSON.parse(invoice.items_json || '[]'), payments });
    });

    app.post('/api/invoices', requireAuth, (req, res) => {
      const id = uuidv4();
      const { booking_id, client_id, client_name, client_email, client_address, currency, subtotal, tax_rate, tax_amount, discount_amount, total, due_date, notes, terms, items_json, status } = req.body;

      // Generate invoice number
      const count = db.prepare('SELECT count(*) as c FROM invoices WHERE admin_id = ?').get(req.user.admin_id);
      const invoiceNumber = `INV-${new Date().getFullYear()}-${String(count.c + 1).padStart(5, '0')}`;

      db.prepare('INSERT INTO invoices (id, admin_id, invoice_number, booking_id, client_id, client_name, client_email, client_address, currency, subtotal, tax_rate, tax_amount, discount_amount, total, due_date, notes, terms, items_json, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, req.user.admin_id, invoiceNumber, booking_id || '', client_id || '', client_name, client_email, client_address || '', currency || 'USD', subtotal || 0, tax_rate || 0, tax_amount || 0, discount_amount || 0, total || 0, due_date || '', notes || '', terms || 'Payment due upon receipt.', JSON.stringify(items_json || []), status || 'draft');

      audit(req, 'invoice_created', { invoiceId: id, invoiceNumber, clientName: client_name });
      res.json({ id, invoiceNumber });
    });

    app.put('/api/invoices/:id', requireAuth, (req, res) => {
      const { client_name, client_email, client_address, currency, subtotal, tax_rate, tax_amount, discount_amount, total, due_date, status, notes, terms, items_json } = req.body;
      db.prepare('UPDATE invoices SET client_name=?, client_email=?, client_address=?, currency=?, subtotal=?, tax_rate=?, tax_amount=?, discount_amount=?, total=?, due_date=?, status=?, notes=?, terms=?, items_json=? WHERE id=? AND admin_id=?').run(client_name, client_email, client_address || '', currency || 'USD', subtotal || 0, tax_rate || 0, tax_amount || 0, discount_amount || 0, total || 0, due_date || '', status || 'draft', notes || '', terms || 'Payment due upon receipt.', JSON.stringify(items_json || []), req.params.id, req.user.admin_id);
      res.json({ message: 'Updated' });
    });

    app.post('/api/invoices/:id/send', requireAuth, (req, res) => {
      const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(req.params.id);
      if (!invoice) return res.status(404).json({ error: 'Not found' });

      // Send email with invoice
      const notifEngine = require('../shared-notifications.js').get();
      if (notifEngine && invoice.client_email) {
        const subject = `Invoice ${invoice.invoice_number} from ${invoice.company_name || 'BookMe'}`;
        const html = this._generateInvoiceHTML(invoice);
        notifEngine.sendEmail(invoice.client_email, subject, html, true);
      }

      db.prepare('UPDATE invoices SET status = "sent", sent_at = datetime("now") WHERE id = ?').run(req.params.id);
      audit(req, 'invoice_sent', { invoiceId: invoice.id, invoiceNumber: invoice.invoice_number });
      res.json({ message: 'Invoice sent' });
    });

    app.post('/api/invoices/:id/payments', requireAuth, (req, res) => {
      const id = uuidv4();
      const { amount, method, transaction_id, notes } = req.body;
      const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(req.params.id);

      db.prepare('INSERT INTO invoice_payments (id, invoice_id, amount, method, transaction_id, notes) VALUES (?, ?, ?, ?, ?, ?)').run(id, req.params.id, amount, method || 'manual', transaction_id || '', notes || '');

      // Update invoice
      const newPaid = (invoice.amount_paid || 0) + amount;
      const newStatus = newPaid >= invoice.total ? 'paid' : invoice.status;
      db.prepare('UPDATE invoices SET amount_paid = ?, status = ?, paid_at = datetime("now") WHERE id = ?').run(newPaid, newStatus, req.params.id);

      // Generate receipt
      const receiptId = uuidv4();
      const receiptNumber = `RCPT-${new Date().getFullYear()}-${String(Date.now()).slice(-5)}`;
      db.prepare('INSERT INTO receipts (id, invoice_id, receipt_number, amount, method, transaction_id) VALUES (?, ?, ?, ?, ?, ?)').run(receiptId, req.params.id, receiptNumber, amount, method || 'manual', transaction_id || '');

      audit(req, 'payment_received', { invoiceId: req.params.id, amount });
      res.json({ id: receiptId, receiptNumber, newPaid, status: newStatus });
    });

    app.delete('/api/invoices/:id', requireAuth, (req, res) => {
      db.prepare('DELETE FROM invoice_payments WHERE invoice_id = ?').run(req.params.id);
      db.prepare('DELETE FROM invoices WHERE id = ? AND admin_id = ?').run(req.params.id, req.user.admin_id);
      res.json({ message: 'Deleted' });
    });

    // ── Invoice Templates ──────────────────────────────────
    app.get('/api/invoice-templates', requireAuth, (req, res) => {
      const rows = db.prepare('SELECT * FROM invoice_templates WHERE admin_id = ?').all(req.user.admin_id);
      res.json(rows);
    });

    app.post('/api/invoice-templates', requireAuth, (req, res) => {
      const id = uuidv4();
      const { name, is_default, header_html, footer_html, primary_color, logo_url, company_name, company_address, company_email, company_phone, tax_label, currency_symbol } = req.body;
      if (is_default) db.prepare('UPDATE invoice_templates SET is_default = 0 WHERE admin_id = ?').run(req.user.admin_id);
      db.prepare('INSERT INTO invoice_templates (id, admin_id, name, is_default, header_html, footer_html, primary_color, logo_url, company_name, company_address, company_email, company_phone, tax_label, currency_symbol) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, req.user.admin_id, name, is_default ? 1 : 0, header_html || '', footer_html || '', primary_color || '#3B82F6', logo_url || '', company_name || '', company_address || '', company_email || '', company_phone || '', tax_label || 'Tax', currency_symbol || '$');
      res.json({ id });
    });

    app.put('/api/invoice-templates/:id', requireAuth, (req, res) => {
      const { name, is_default, header_html, footer_html, primary_color, logo_url, company_name, company_address, company_email, company_phone, tax_label, currency_symbol } = req.body;
      if (is_default) db.prepare('UPDATE invoice_templates SET is_default = 0 WHERE admin_id = ?').run(req.user.admin_id);
      db.prepare('UPDATE invoice_templates SET name=?, is_default=?, header_html=?, footer_html=?, primary_color=?, logo_url=?, company_name=?, company_address=?, company_email=?, company_phone=?, tax_label=?, currency_symbol=? WHERE id=? AND admin_id=?').run(name, is_default ? 1 : 0, header_html || '', footer_html || '', primary_color || '#3B82F6', logo_url || '', company_name || '', company_address || '', company_email || '', company_phone || '', tax_label || 'Tax', currency_symbol || '$', req.params.id, req.user.admin_id);
      res.json({ message: 'Updated' });
    });

    // ── Receipts ───────────────────────────────────────────
    app.get('/api/receipts/:id', requireAuth, (req, res) => {
      const receipt = db.prepare('SELECT * FROM receipts WHERE id = ?').get(req.params.id);
      if (!receipt) return res.status(404).json({ error: 'Not found' });
      const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(receipt.invoice_id);
      res.json({ ...receipt, invoice });
    });

    // ── Public: Invoice by number (for payment) ────────────
    app.get('/api/invoices/number/:number', (req, res) => {
      const invoice = db.prepare('SELECT * FROM invoices WHERE invoice_number = ?').get(req.params.number);
      if (!invoice) return res.status(404).json({ error: 'Invoice not found' });
      const payments = db.prepare('SELECT * FROM invoice_payments WHERE invoice_id = ?').all(invoice.id);
      res.json({ ...invoice, items_json: JSON.parse(invoice.items_json || '[]'), payments });
    });

    // ── PDF Generation endpoint ────────────────────────────
    app.get('/api/invoices/:id/pdf', requireAuth, (req, res) => {
      const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(req.params.id);
      if (!invoice) return res.status(404).json({ error: 'Not found' });
      const html = this._generateInvoiceHTML(invoice);
      res.setHeader('Content-Type', 'text/html');
      res.send(html);
    });
  },

  _generateInvoiceHTML(invoice) {
    const items = JSON.parse(invoice.items_json || '[]');
    const sym = invoice.currency_symbol || '$';
    return `<!DOCTYPE html>
<html><head><style>
body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 40px; color: #333; }
.header { display: flex; justify-content: space-between; margin-bottom: 40px; }
.invoice-title { font-size: 32px; color: #3B82F6; }
.invoice-meta { text-align: right; }
.bill-to { margin-bottom: 30px; }
table { width: 100%; border-collapse: collapse; margin: 20px 0; }
th { background: #f3f4f6; padding: 12px; text-align: left; }
td { padding: 12px; border-bottom: 1px solid #e5e7eb; }
.total-section { text-align: right; margin-top: 20px; }
.total-row { display: flex; justify-content: flex-end; gap: 100px; margin: 5px 0; }
.grand-total { font-size: 20px; font-weight: bold; color: #3B82F6; }
.footer { margin-top: 60px; padding-top: 20px; border-top: 1px solid #e5e7eb; color: #6b7280; font-size: 12px; }
</style></head><body>
  <div class="header">
    <div><div class="invoice-title">INVOICE</div><div>${invoice.invoice_number}</div></div>
    <div class="invoice-meta">
      <div>Status: <strong>${invoice.status.toUpperCase()}</strong></div>
      <div>Date: ${invoice.created_at}</div>
      ${invoice.due_date ? `<div>Due: ${invoice.due_date}</div>` : ''}
    </div>
  </div>
  <div class="bill-to">
    <strong>Bill To:</strong><br>
    ${invoice.client_name}<br>
    ${invoice.client_email}<br>
    ${(invoice.client_address || '').replace(/\\n/g, '<br>')}
  </div>
  <table>
    <tr><th>Description</th><th>Qty</th><th>Price</th><th>Amount</th></tr>
    ${items.map(item => `<tr><td>${item.description || 'Service'}</td><td>${item.qty || 1}</td><td>${sym}${(item.price || 0).toFixed(2)}</td><td>${sym}${((item.qty || 1) * (item.price || 0)).toFixed(2)}</td></tr>`).join('')}
  </table>
  <div class="total-section">
    <div class="total-row"><span>Subtotal:</span><span>${sym}${invoice.subtotal.toFixed(2)}</span></div>
    ${invoice.tax_rate > 0 ? `<div class="total-row"><span>${invoice.tax_label || 'Tax'} (${invoice.tax_rate}%):</span><span>${sym}${invoice.tax_amount.toFixed(2)}</span></div>` : ''}
    ${invoice.discount_amount > 0 ? `<div class="total-row"><span>Discount:</span><span>-${sym}${invoice.discount_amount.toFixed(2)}</span></div>` : ''}
    <div class="total-row grand-total"><span>Total:</span><span>${sym}${invoice.total.toFixed(2)}</span></div>
    <div class="total-row"><span>Paid:</span><span>${sym}${invoice.amount_paid.toFixed(2)}</span></div>
    <div class="total-row"><span>Balance:</span><span>${sym}${(invoice.total - invoice.amount_paid).toFixed(2)}</span></div>
  </div>
  ${invoice.notes ? `<div style="margin-top:30px"><strong>Notes:</strong><br>${invoice.notes}</div>` : ''}
  <div class="footer">${invoice.terms || 'Payment due upon receipt.'}</div>
</body></html>`;
  }
};

module.exports = invoiceSystem;
