// ============================================================
//  STRIPE CUSTOMER PORTAL
//  Self-service subscription management
// ============================================================

const express = require('express');

module.exports = function initStripePortal(app, db, auth, audit, uuidv4) {

  // ── Create Stripe customer portal session ───────────────────
  app.post('/api/billing/portal-session', auth, (req, res) => {
    try {
      if (!process.env.STRIPE_SECRET_KEY) {
        return res.status(501).json({ error: 'Stripe not configured' });
      }

      const admin = db.prepare('SELECT stripe_customer_id FROM admins WHERE id = ?').get(req.user.id);
      if (!admin?.stripe_customer_id) {
        return res.status(404).json({ error: 'No billing account found. Please subscribe first.' });
      }

      const Stripe = require('stripe');
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

      const session = stripe.billingPortal.sessions.create({
        customer: admin.stripe_customer_id,
        return_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/settings/billing`,
      });

      audit(req, 'stripe_portal_open', {});
      res.json({ url: session.url });
    } catch (e) {
      res.status(500).json({ error: 'Failed to open billing portal' });
    }
  });

  // ── Get current subscription ───────────────────────────────
  app.get('/api/billing/subscription', auth, (req, res) => {
    try {
      const admin = db.prepare(
        'SELECT stripe_customer_id, stripe_subscription_id, plan, plan_status FROM admins WHERE id = ?'
      ).get(req.user.id);

      if (!admin?.stripe_customer_id) {
        return res.json({ hasSubscription: false, plan: 'free' });
      }

      let subscription = null;
      if (process.env.STRIPE_SECRET_KEY) {
        const Stripe = require('stripe');
        const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
        try {
          subscription = stripe.subscriptions.list({
            customer: admin.stripe_customer_id,
            limit: 1,
          }).data[0];
        } catch (e) { /* ignore Stripe errors */ }
      }

      res.json({
        hasSubscription: !!admin.stripe_subscription_id,
        plan: admin.plan || 'free',
        status: admin.plan_status || 'inactive',
        customerId: admin.stripe_customer_id,
        subscription,
      });
    } catch (e) {
      res.status(500).json({ error: 'Failed to fetch subscription' });
    }
  });

  // ── Handle Stripe webhook ──────────────────────────────────
  app.post('/api/webhooks/stripe', express.raw({ type: 'application/json' }), (req, res) => {
    try {
      const sig = req.headers['stripe-signature'];
      const Stripe = require('stripe');
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

      const event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);

      switch (event.type) {
        case 'customer.subscription.created':
        case 'customer.subscription.updated':
          const sub = event.data.object;
          const customerId = sub.customer;
          const adminRow = db.prepare('SELECT id FROM admins WHERE stripe_customer_id = ?').get(customerId);
          if (adminRow) {
            db.prepare(
              'UPDATE admins SET stripe_subscription_id = ?, plan = ?, plan_status = ?, plan_ends_at = ? WHERE id = ?'
            ).run(sub.id, sub.status === 'active' ? 'pro' : 'free', sub.status, new Date(sub.current_period_end * 1000).toISOString(), adminRow.id);
          }
          break;
        case 'customer.subscription.deleted':
          const delSub = event.data.object;
          const delRow = db.prepare('SELECT id FROM admins WHERE stripe_customer_id = ?').get(delSub.customer);
          if (delRow) {
            db.prepare('UPDATE admins SET plan = ?, plan_status = ?, stripe_subscription_id = NULL WHERE id = ?')
              .run('free', 'cancelled', delRow.id);
          }
          break;
      }

      res.json({ received: true });
    } catch (e) {
      console.error('[Stripe Webhook]', e.message);
      res.status(400).json({ error: 'Webhook handler failed' });
    }
  });
};
