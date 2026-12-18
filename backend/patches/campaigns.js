// ============================================================
//  CAMPAIGN & DRIP SYSTEM
//  Automated email sequences based on triggers
// ============================================================

const express = require('express');
const uuidv4 = require('uuid').v4;

module.exports.schema = `
  CREATE TABLE IF NOT EXISTS campaigns (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT DEFAULT 'drip',
    trigger_type TEXT DEFAULT 'manual',
    trigger_event TEXT,
    status TEXT DEFAULT 'draft',
    start_date TEXT,
    end_date TEXT,
    audience TEXT DEFAULT 'all',
    subject TEXT DEFAULT '',
    body TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  )
`;

module.exports.seed = function(db) {
  try {
    const count = db.prepare('SELECT COUNT(*) as c FROM campaigns').get().c;
    if (count === 0) {
      db.prepare("INSERT INTO campaigns (id, name, type, trigger_type, status, audience) VALUES (?,?,?,?,?,?)")
        .run(uuidv4(), 'Welcome Series', 'drip', 'signup', 'active', 'new_leads');
      db.prepare("INSERT INTO campaigns (id, name, type, trigger_type, status, audience) VALUES (?,?,?,?,?,?)")
        .run(uuidv4(), 'Post-Booking Follow-up', 'drip', 'booking_confirmed', 'draft', 'all');
      db.prepare("INSERT INTO campaigns (id, name, type, trigger_type, status, audience) VALUES (?,?,?,?,?,?)")
        .run(uuidv4(), 'Re-engagement', 'newsletter', 'manual', 'draft', 'inactive');
    }
  } catch(e) { /* ignore */ }
};

module.exports.init = function initCampaigns(app, db, auth, audit) {
  const nodemailer = require('nodemailer');

  app.get('/api/campaigns', auth, (req, res) => {
    try {
      const campaigns = db.prepare('SELECT * FROM campaigns ORDER BY created_at DESC').all();
      res.json(campaigns);
    } catch (e) {
      res.status(500).json({ error: 'Failed to fetch campaigns' });
    }
  });

  app.post('/api/campaigns', auth, (req, res) => {
    try {
      const { name, type, trigger_type, trigger_event, audience, start_date, end_date, subject, body } = req.body;
      const id = uuidv4();
      db.prepare(
        'INSERT INTO campaigns (id, name, type, trigger_type, trigger_event, audience, start_date, end_date, subject, body, status) VALUES (?,?,?,?,?,?,?,?,?,?,?)'
      ).run(id, name, type || 'drip', trigger_type || 'manual', trigger_event || null, audience || 'all', start_date || null, end_date || null, subject || '', body || '', 'draft');
      audit(req, 'campaign_create', { id, name, type });
      res.json({ message: 'Campaign created', id });
    } catch (e) {
      res.status(500).json({ error: 'Failed to create campaign' });
    }
  });

  app.put('/api/campaigns/:id', auth, (req, res) => {
    try {
      const { name, type, trigger_type, trigger_event, audience, status, start_date, end_date, subject, body } = req.body;
      db.prepare(
        'UPDATE campaigns SET name=?, type=?, trigger_type=?, trigger_event=?, audience=?, status=?, start_date=?, end_date=?, subject=?, body=?, updated_at=? WHERE id=?'
      ).run(name, type, trigger_type, trigger_event, audience, status, start_date, end_date, subject || '', body || '', new Date().toISOString(), req.params.id);
      audit(req, 'campaign_update', { id: req.params.id });
      res.json({ message: 'Campaign updated' });
    } catch (e) {
      res.status(500).json({ error: 'Failed to update campaign' });
    }
  });

  app.delete('/api/campaigns/:id', auth, (req, res) => {
    try {
      db.prepare('DELETE FROM campaigns WHERE id = ?').run(req.params.id);
      audit(req, 'campaign_delete', { id: req.params.id });
      res.json({ message: 'Campaign deleted' });
    } catch (e) {
      res.status(500).json({ error: 'Failed to delete campaign' });
    }
  });

  app.post('/api/campaigns/:id/send', auth, (req, res) => {
    try {
      const campaign = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(req.params.id);
      if (!campaign) return res.status(404).json({ error: 'Campaign not found' });

      db.prepare("UPDATE campaigns SET status = 'sending' WHERE id = ?").run(req.params.id);
      audit(req, 'campaign_send', { id: req.params.id });

      const recipients = db.prepare("SELECT * FROM contacts WHERE deleted_at IS NULL AND email IS NOT NULL").all();
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST, port: parseInt(process.env.SMTP_PORT || '587'),
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined, secure: false,
      });

      recipients.forEach(contact => {
        setTimeout(() => {
          transporter.sendMail({
            from: process.env.EMAIL_FROM,
            to: contact.email,
            subject: campaign.subject || campaign.name,
            html: campaign.body || '<p>This is a message from ' + (db.prepare("SELECT value FROM settings WHERE key='site_name'").get()?.value || 'BookMe') + '.</p>',
          }).catch(() => {});
        }, Math.random() * 60000);
      });

      res.json({ message: `Sending to ${recipients.length} recipients`, count: recipients.length });
    } catch (e) {
      res.status(500).json({ error: 'Failed to send campaign' });
    }
  });
};
