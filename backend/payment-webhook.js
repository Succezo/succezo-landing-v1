const crypto = require('node:crypto');

const path = '/api/integrations/payment/webhook';

function capture(req, res, bytes) {
  if (req.path === path) req.paymentBytes = bytes;
}

function register(app, db) {
  db.exec(`CREATE TABLE IF NOT EXISTS verified_payment_events (
    integration_id TEXT NOT NULL, event_id TEXT NOT NULL, provider TEXT NOT NULL,
    event_type TEXT NOT NULL, external_id TEXT, payload_hash TEXT NOT NULL,
    received_at TEXT DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(integration_id,event_id)
  )`);
  app.post(path, (req, res) => {
    const id = req.query.integration_id;
    const bytes = req.paymentBytes;
    if (!id) return res.status(503).json({error:'Integration required'});
    if (typeof id !== 'string' || !Buffer.isBuffer(bytes)) return res.sendStatus(400);
    const row = db.prepare("SELECT provider, config_json FROM integrations WHERE id=? AND category='payment' AND status='active'").get(id);
    if (!row) return res.sendStatus(404);
    let secret;
    try { secret = JSON.parse(row.config_json)?.webhook_secret; }
    catch { return res.sendStatus(503); }
    if (typeof secret !== 'string' || secret.length < 16) return res.sendStatus(503);
    let eventId, eventType, externalId;
    const hash = crypto.createHash('sha256').update(bytes).digest('hex');
    try {
      if (row.provider === 'stripe') {
        const stripe = require('stripe');
        const event = stripe.webhooks.constructEvent(bytes, req.get('stripe-signature'), secret, 300);
        eventId = event.id;
        eventType = event.type;
        externalId = event.data.object.id;
      } else if (row.provider === 'razorpay') {
        const signature = req.get('x-razorpay-signature') || '';
        const expected = crypto.createHmac('sha256', secret).update(bytes).digest();
        if (!/^[a-f0-9]{64}$/i.test(signature) ||
            !crypto.timingSafeEqual(expected, Buffer.from(signature, 'hex'))) return res.sendStatus(400);
        const event = JSON.parse(bytes.toString('utf8'));
        eventId = hash;
        eventType = event.event;
        externalId = event.payload?.payment?.entity?.id || event.payload?.refund?.entity?.id || null;
      } else return res.sendStatus(503);
    } catch { return res.sendStatus(400); }
    if (!eventId || !eventType || typeof eventId !== 'string' || typeof eventType !== 'string'
        || (externalId != null && typeof externalId !== 'string')) return res.sendStatus(400);
    // Receipt is not settlement. Reconciliation must verify order ownership, currency and amount.
    const result = db.prepare(`INSERT INTO verified_payment_events
      (integration_id,event_id,provider,event_type,external_id,payload_hash) VALUES (?,?,?,?,?,?)
      ON CONFLICT(integration_id,event_id) DO NOTHING`).run(id,eventId,row.provider,eventType,externalId ?? null,hash);
    res.json({received:true,duplicate:result.changes === 0});
  });
}

module.exports = { path, capture, register };
