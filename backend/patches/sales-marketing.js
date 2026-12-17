const crypto = require('crypto');

module.exports = {
  schema(app, db, uuidv4) {
    db.exec(`CREATE TABLE IF NOT EXISTS campaigns (
      id TEXT PRIMARY KEY,
      page_id TEXT,
      name TEXT NOT NULL,
      type TEXT DEFAULT 'email',
      subject TEXT,
      preheader TEXT,
      content TEXT DEFAULT '',
      content_html TEXT DEFAULT '',
      sender_name TEXT DEFAULT 'BookMe',
      sender_email TEXT,
      segment_id TEXT,
      scheduled_at TEXT,
      sent_at TEXT,
      status TEXT DEFAULT 'draft',
      total_recipients INTEGER DEFAULT 0,
      total_sent INTEGER DEFAULT 0,
      total_delivered INTEGER DEFAULT 0,
      total_opened INTEGER DEFAULT 0,
      total_clicked INTEGER DEFAULT 0,
      total_bounced INTEGER DEFAULT 0,
      total_unsubscribed INTEGER DEFAULT 0,
      total_replied INTEGER DEFAULT 0,
      settings TEXT DEFAULT '{}',
      created_by TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    )`);

    db.exec(`CREATE TABLE IF NOT EXISTS campaign_recipients (
      id TEXT PRIMARY KEY,
      campaign_id TEXT NOT NULL,
      contact_id TEXT,
      email TEXT,
      phone TEXT,
      name TEXT,
      status TEXT DEFAULT 'pending',
      sent_at TEXT,
      delivered_at TEXT,
      opened_at TEXT,
      clicked_at TEXT,
      bounced_at TEXT,
      unsubscribed_at TEXT,
      replied_at TEXT,
      error_message TEXT,
      opens_count INTEGER DEFAULT 0,
      clicks_count INTEGER DEFAULT 0,
      metadata TEXT DEFAULT '{}',
      created_at TEXT DEFAULT (datetime('now'))
    )`);

    db.exec(`CREATE TABLE IF NOT EXISTS email_templates (
      id TEXT PRIMARY KEY,
      page_id TEXT,
      name TEXT NOT NULL,
      category TEXT DEFAULT 'general',
      subject TEXT NOT NULL,
      preheader TEXT DEFAULT '',
      content_html TEXT DEFAULT '',
      content_text TEXT DEFAULT '',
      variables TEXT DEFAULT '[]',
      thumbnail TEXT DEFAULT '',
      sort_order INTEGER DEFAULT 0,
      active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    )`);

    db.exec(`CREATE TABLE IF NOT EXISTS sms_templates (
      id TEXT PRIMARY KEY,
      page_id TEXT,
      name TEXT NOT NULL,
      category TEXT DEFAULT 'general',
      content TEXT NOT NULL,
      variables TEXT DEFAULT '[]',
      sort_order INTEGER DEFAULT 0,
      active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    )`);

    db.exec(`CREATE TABLE IF NOT EXISTS triggers (
      id TEXT PRIMARY KEY,
      page_id TEXT,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      event_type TEXT NOT NULL,
      event_conditions TEXT DEFAULT '{}',
      actions TEXT DEFAULT '[]',
      delay_minutes INTEGER DEFAULT 0,
      cooldown_minutes INTEGER DEFAULT 0,
      max_executions INTEGER DEFAULT 0,
      execution_count INTEGER DEFAULT 0,
      enabled INTEGER DEFAULT 1,
      last_triggered_at TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    )`);

    db.exec(`CREATE TABLE IF NOT EXISTS scoring_rules (
      id TEXT PRIMARY KEY,
      page_id TEXT,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      rules TEXT DEFAULT '[]',
      actions TEXT DEFAULT '[]',
      enabled INTEGER DEFAULT 1,
      priority INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    )`);

    db.exec(`CREATE TABLE IF NOT EXISTS lead_scores (
      id TEXT PRIMARY KEY,
      contact_id TEXT NOT NULL,
      page_id TEXT,
      score INTEGER DEFAULT 0,
      last_calculated_at TEXT,
      factors TEXT DEFAULT '{}',
      trend TEXT DEFAULT 'stable',
      created_at TEXT DEFAULT (datetime('now'))
    )`);

    db.exec(`CREATE TABLE IF NOT EXISTS promotions (
      id TEXT PRIMARY KEY,
      page_id TEXT,
      name TEXT NOT NULL,
      type TEXT DEFAULT 'discount',
      code TEXT UNIQUE,
      value REAL NOT NULL,
      value_type TEXT DEFAULT 'percentage',
      min_purchase REAL DEFAULT 0,
      max_discount REAL,
      applies_to TEXT DEFAULT 'all',
      applicable_items TEXT DEFAULT '[]',
      applicable_categories TEXT DEFAULT '[]',
      customer_groups TEXT DEFAULT '[]',
      usage_limit INTEGER,
      used_count INTEGER DEFAULT 0,
      per_customer_limit INTEGER DEFAULT 1,
      requires_coupon INTEGER DEFAULT 0,
      stackable INTEGER DEFAULT 0,
      valid_from TEXT DEFAULT (datetime('now')),
      valid_until TEXT,
      banner_text TEXT,
      banner_image TEXT,
      landing_page_id TEXT,
      status TEXT DEFAULT 'active',
      created_at TEXT DEFAULT (datetime('now'))
    )`);

    db.exec(`CREATE TABLE IF NOT EXISTS promotion_redemptions (
      id TEXT PRIMARY KEY,
      promotion_id TEXT NOT NULL,
      customer_id TEXT,
      customer_email TEXT,
      transaction_id TEXT,
      discount_amount REAL NOT NULL,
      coupon_code TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    )`);

    db.exec(`CREATE TABLE IF NOT EXISTS affiliates (
      id TEXT PRIMARY KEY,
      page_id TEXT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      referral_code TEXT UNIQUE NOT NULL,
      commission_rate REAL DEFAULT 10,
      commission_type TEXT DEFAULT 'percentage',
      total_referrals INTEGER DEFAULT 0,
      total_conversions INTEGER DEFAULT 0,
      total_earnings REAL DEFAULT 0,
      total_paid REAL DEFAULT 0,
      balance REAL DEFAULT 0,
      payout_method TEXT DEFAULT 'bank',
      payout_details TEXT DEFAULT '{}',
      status TEXT DEFAULT 'active',
      created_at TEXT DEFAULT (datetime('now'))
    )`);

    db.exec(`CREATE TABLE IF NOT EXISTS affiliate_clicks (
      id TEXT PRIMARY KEY,
      affiliate_id TEXT NOT NULL,
      link_url TEXT NOT NULL,
      ip_address TEXT,
      user_agent TEXT,
      converted INTEGER DEFAULT 0,
      conversion_id TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    )`);

    db.exec(`CREATE TABLE IF NOT EXISTS outreach_activities (
      id TEXT PRIMARY KEY,
      page_id TEXT,
      contact_id TEXT,
      contact_name TEXT,
      contact_email TEXT,
      type TEXT NOT NULL,
      channel TEXT DEFAULT 'email',
      subject TEXT,
      message TEXT DEFAULT '',
      status TEXT DEFAULT 'scheduled',
      scheduled_at TEXT,
      sent_at TEXT,
      response_at TEXT,
      outcome TEXT,
      notes TEXT DEFAULT '',
      assigned_to TEXT,
      follow_up_at TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    )`);

    db.exec(`CREATE TABLE IF NOT EXISTS outreach_templates (
      id TEXT PRIMARY KEY,
      page_id TEXT,
      name TEXT NOT NULL,
      type TEXT DEFAULT 'email',
      channel TEXT DEFAULT 'email',
      subject TEXT,
      content TEXT NOT NULL,
      variables TEXT DEFAULT '[]',
      category TEXT DEFAULT 'general',
      sort_order INTEGER DEFAULT 0,
      active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    )`);

    db.exec(`CREATE TABLE IF NOT EXISTS tracking_links (
      id TEXT PRIMARY KEY,
      page_id TEXT,
      name TEXT NOT NULL,
      url TEXT NOT NULL,
      utm_source TEXT,
      utm_medium TEXT,
      utm_campaign TEXT,
      utm_content TEXT,
      utm_term TEXT,
      short_code TEXT UNIQUE,
      clicks INTEGER DEFAULT 0,
      conversions INTEGER DEFAULT 0,
      active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    )`);

    db.exec(`CREATE TABLE IF NOT EXISTS tracking_link_clicks (
      id TEXT PRIMARY KEY,
      link_id TEXT NOT NULL,
      ip_address TEXT,
      user_agent TEXT,
      referrer TEXT,
      converted INTEGER DEFAULT 0,
      conversion_data TEXT DEFAULT '{}',
      created_at TEXT DEFAULT (datetime('now'))
    )`);

    db.exec(`CREATE TABLE IF NOT EXISTS marketing_forms (
      id TEXT PRIMARY KEY,
      page_id TEXT,
      name TEXT NOT NULL,
      type TEXT DEFAULT 'inline',
      fields TEXT DEFAULT '[]',
      settings TEXT DEFAULT '{}',
      submit_action TEXT DEFAULT 'save',
      submit_message TEXT DEFAULT 'Thank you!',
      redirect_url TEXT,
      webhook_url TEXT,
      style TEXT DEFAULT '{}',
      active INTEGER DEFAULT 1,
      submissions_count INTEGER DEFAULT 0,
      conversion_rate REAL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    )`);

    db.exec(`CREATE TABLE IF NOT EXISTS form_submissions (
      id TEXT PRIMARY KEY,
      form_id TEXT NOT NULL,
      page_id TEXT,
      data TEXT DEFAULT '{}',
      contact_id TEXT,
      name TEXT,
      email TEXT,
      phone TEXT,
      source TEXT DEFAULT 'form',
      utm_data TEXT DEFAULT '{}',
      status TEXT DEFAULT 'new',
      processed INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    )`);

    db.exec(`CREATE TABLE IF NOT EXISTS revenue_records (
      id TEXT PRIMARY KEY,
      page_id TEXT,
      source TEXT DEFAULT 'direct',
      channel TEXT DEFAULT 'organic',
      campaign_id TEXT,
      affiliate_id TEXT,
      customer_id TEXT,
      amount REAL NOT NULL,
      currency TEXT DEFAULT 'USD',
      type TEXT DEFAULT 'sale',
      recurring INTEGER DEFAULT 0,
      period TEXT,
      cost REAL DEFAULT 0,
      metadata TEXT DEFAULT '{}',
      recorded_at TEXT DEFAULT (datetime('now'))
    )`);

    db.exec(`CREATE INDEX IF NOT EXISTS idx_campaigns_page ON campaigns(page_id)`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_campaign_recipients_campaign ON campaign_recipients(campaign_id)`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_triggers_event ON triggers(event_type, enabled)`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_lead_scores_contact ON lead_scores(contact_id)`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_promotions_code ON promotions(code)`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_affiliate_clicks_affiliate ON affiliate_clicks(affiliate_id)`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_tracking_links_short ON tracking_links(short_code)`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_form_submissions_form ON form_submissions(form_id)`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_revenue_records_page ON revenue_records(page_id)`);
  },

  seed(app, db, uuidv4) {
    const now = new Date().toISOString();

    const emailTemplates = [
      ['Welcome', 'general', 'Welcome to Our Community!', 'Glad you joined us',
       '<h1>Welcome!</h1><p>Thank you for joining us. We are excited to have you here.</p><p>Get started with these resources:</p><ul><li>Explore our services</li><li>Book your first appointment</li></ul>', 'Thank you for joining us. We are excited to have you here.'],
      ['Follow-up', 'general', 'Following Up on Your Inquiry', 'Still interested?',
       '<h1>Following Up</h1><p>We wanted to check in and see if you had any questions about our services.</p><p>Feel free to reply to this email or book a call with us.</p>', 'We wanted to check in and see if you had any questions about our services.'],
      ['Newsletter', 'newsletter', 'Monthly Newsletter', 'What\'s new this month',
       '<h1>Monthly Newsletter</h1><p>Here\'s what\'s new this month:</p><ul><li>New service launch</li><li>Customer success story</li><li>Upcoming events</li></ul>', 'Here\'s what\'s new this month:'],
      ['Promotion', 'promotion', 'Special Offer Just for You!', 'Exclusive deal inside',
       '<h1>Special Offer!</h1><p>Use code <strong>WELCOME10</strong> for 10% off your first booking.</p><p>This offer expires soon, so act fast!</p>', 'Use code WELCOME10 for 10% off your first booking.'],
      ['Abandoned Cart', 'engagement', 'You Left Something Behind', 'Finish your booking',
       '<h1>Complete Your Booking</h1><p>It looks like you started a booking but didn\'t complete it.</p><p>Your selected time slot might not be available for long. Complete your booking now:</p>', 'Complete your booking. Your selected time slot might not be available for long.'],
      ['Thank You', 'transactional', 'Thank You for Your Purchase!', 'Your order is confirmed',
       '<h1>Thank You!</h1><p>We appreciate your business. Your booking has been confirmed.</p><p>You will receive a calendar invite shortly.</p>', 'We appreciate your business. Your booking has been confirmed.'],
      ['Invoice', 'transactional', 'Your Invoice', 'Invoice details inside',
       '<h1>Invoice</h1><p>Thank you for your payment. Here is your invoice:</p><ul><li>Service: Premium Package</li><li>Amount: $299.00</li><li>Date: ' + now + '</li></ul>', 'Thank you for your payment. Here is your invoice.'],
      ['Reminder', 'transactional', 'Friendly Reminder', 'Don\'t forget your appointment',
       '<h1>Reminder</h1><p>This is a reminder about your upcoming appointment scheduled for tomorrow.</p><p>If you need to reschedule, please let us know at least 24 hours in advance.</p>', 'This is a reminder about your upcoming appointment scheduled for tomorrow.']
    ];

    emailTemplates.forEach(([name, category, subject, preheader, html, text]) => {
      const id = uuidv4();
      db.run(`INSERT INTO email_templates (id, page_id, name, category, subject, preheader, content_html, content_text) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, id, null, name, category, subject, preheader, html, text);
    });

    const smsTemplates = [
      ['Welcome {{name}}! Thanks for signing up. Reply STOP to unsubscribe.', 'Welcome', 'general'],
      ['Reminder: Your appointment is tomorrow at {{time}}. Reply to confirm or reschedule.', 'Reminder', 'general'],
      ['Limited time offer! Use code {{code}} for {{discount}} off. Valid until {{date}}.', 'Promotion', 'promotion'],
      ['Your verification code is {{code}}. It expires in 10 minutes.', 'Verification', 'general'],
      ['Hi {{name}}, following up on our conversation. Do you have time for a quick call?', 'Follow-up', 'engagement']
    ];

    smsTemplates.forEach(([content, name, category]) => {
      const id = uuidv4();
      db.run(`INSERT INTO sms_templates (id, page_id, name, category, content) VALUES (?, ?, ?, ?, ?)`, id, null, name, category, content);
    });

    const scoringRules = [
      ['Email Opened', 'Contact opened a marketing email', JSON.stringify([{ field: 'email_opened', operator: 'equals', value: 'true', points: 10 }])],
      ['Link Clicked', 'Contact clicked a link in an email', JSON.stringify([{ field: 'link_clicked', operator: 'equals', value: 'true', points: 20 }])],
      ['Visited Pricing Page', 'Contact visited the pricing page', JSON.stringify([{ field: 'page_visited', operator: 'contains', value: 'pricing', points: 30 }])],
      ['Submitted Form', 'Contact submitted a form on the website', JSON.stringify([{ field: 'form_submitted', operator: 'equals', value: 'true', points: 15 }])],
      ['Created Booking', 'Contact made a booking', JSON.stringify([{ field: 'booking_created', operator: 'equals', value: 'true', points: 50 }])]
    ];

    scoringRules.forEach(([name, description, rules]) => {
      const id = uuidv4();
      db.run(`INSERT INTO scoring_rules (id, page_id, name, description, rules) VALUES (?, ?, ?, ?, ?)`, id, null, name, description, rules);
    });

    const promotions = [
      ['WELCOME10', 'Welcome Discount', 'discount', 'WELCOME10', 10, 'percentage', 0, null, 'all', '[]', '[]', '[]', 100, 0, 1, 0, 0, now, null, '10% off your first booking!', null, null, 'active'],
      ['SAVE20', 'Save $20', 'discount', 'SAVE20', 20, 'fixed', 100, 20, 'all', '[]', '[]', '[]', 50, 0, 1, 0, 0, now, null, 'Save $20 on orders over $100', null, null, 'active'],
      ['FREESHIP', 'Free Shipping', 'free_shipping', 'FREESHIP', 100, 'percentage', 50, null, 'all', '[]', '[]', '[]', 200, 0, 1, 0, 0, now, null, 'Free shipping on orders over $50!', null, null, 'active']
    ];

    promotions.forEach(([id, name, type, code, value, valueType, minPurchase, maxDiscount, appliesTo, applicableItems, applicableCategories, customerGroups, usageLimit, usedCount, perCustomerLimit, requiresCoupon, stackable, validFrom, validUntil, bannerText, bannerImage, landingPageId, status]) => {
      db.run(`INSERT INTO promotions (id, page_id, name, type, code, value, value_type, min_purchase, max_discount, applies_to, applicable_items, applicable_categories, customer_groups, usage_limit, used_count, per_customer_limit, requires_coupon, stackable, valid_from, valid_until, banner_text, banner_image, landing_page_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        id, null, name, type, code, value, valueType, minPurchase, maxDiscount, appliesTo, applicableItems, applicableCategories, customerGroups, usageLimit, usedCount, perCustomerLimit, requiresCoupon, stackable, validFrom, validUntil, bannerText, bannerImage, landingPageId, status);
    });

    const affiliates = [
      ['Sarah Johnson', 'sarah@example.com', 'SARAHJ', 15, 'percentage', 120, 45, 2250, 1800, 450, 'bank', '{}', 'active'],
      ['Mike Chen', 'mike@example.com', 'MIKEC', 12, 'percentage', 80, 30, 1200, 900, 300, 'bank', '{}', 'active'],
      ['Emily Davis', 'emily@example.com', 'EMILYD', 10, 'percentage', 200, 60, 800, 600, 200, 'paypal', '{}', 'active']
    ];

    affiliates.forEach(([name, email, referralCode, commissionRate, commissionType, totalReferrals, totalConversions, totalEarnings, totalPaid, balance, payoutMethod, payoutDetails, status]) => {
      const id = uuidv4();
      db.run(`INSERT INTO affiliates (id, page_id, name, email, referral_code, commission_rate, commission_type, total_referrals, total_conversions, total_earnings, total_paid, balance, payout_method, payout_details, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        id, null, name, email, referralCode, commissionRate, commissionType, totalReferrals, totalConversions, totalEarnings, totalPaid, balance, payoutMethod, payoutDetails, status);
    });

    const outreachTemplates = [
      ['Cold Email Intro', 'email', 'email', 'Introduction to Our Services',
       'Hi {{name}},\n\nI hope this message finds you well. I wanted to reach out because I believe our services could be a great fit for your needs.\n\nWould you be open to a brief 15-minute call to discuss how we can help?\n\nBest regards'],
      ['Follow-up', 'email', 'email', 'Following Up',
       'Hi {{name}},\n\nI wanted to follow up on my previous message. I know things can get busy, so I wanted to make sure this didn\'t get lost in your inbox.\n\nIs now a good time to connect?\n\nBest regards'],
      ['Check-in', 'email', 'email', 'Quick Check-in',
       'Hi {{name}},\n\nIt\'s been a while since we last connected. I wanted to check in and see how everything is going.\n\nIf there\'s anything we can help with, please don\'t hesitate to reach out.\n\nBest regards']
    ];

    outreachTemplates.forEach(([name, type, channel, subject, content]) => {
      const id = uuidv4();
      db.run(`INSERT INTO outreach_templates (id, page_id, name, type, channel, subject, content) VALUES (?, ?, ?, ?, ?, ?, ?)`, id, null, name, type, channel, subject, content);
    });

    const trackingLinks = [
      ['Social Media Campaign', 'https://example.com/services', 'social', 'post', 'spring_promo', 'social_001', null],
      ['Newsletter Link', 'https://example.com/services', 'newsletter', 'email', 'weekly_digest', 'newsletter_001', null],
      ['Direct Referral', 'https://example.com/services', 'direct', 'cpc', 'referral_program', 'referral_001', null]
    ];

    trackingLinks.forEach(([name, url, source, medium, campaign, shortCode, utmTerm]) => {
      const id = uuidv4();
      db.run(`INSERT INTO tracking_links (id, page_id, name, url, utm_source, utm_medium, utm_campaign, short_code, utm_content, utm_term) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        id, null, name, url, source, medium, campaign, shortCode, campaign, utmTerm);
    });
  },

  init(app, db, uuidv4, auth, audit, sendEmail, sendWhatsApp, broadcast) {
    const generateShortCode = () => crypto.randomBytes(4).toString('hex').toUpperCase();
    const generateReferralCode = (name) => {
      const base = name.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 4);
      const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
      return `${base}${suffix}`;
    };

    const getPageId = (req) => req.user?.page_id || req.query.page_id || req.body?.page_id;

    // ==================== HELPERS ====================

    const fireTrigger = async (eventType, data) => {
      const triggers = db.prepare('SELECT * FROM triggers WHERE event_type = ? AND enabled = 1').all(eventType);
      for (const trigger of triggers) {
        try {
          const conditions = JSON.parse(trigger.event_conditions || '{}');
          let conditionsMet = true;
          for (const [key, condition] of Object.entries(conditions)) {
            if (data[key] !== condition.value) { conditionsMet = false; break; }
          }
          if (!conditionsMet) continue;
          if (trigger.cooldown_minutes > 0 && trigger.last_triggered_at) {
            const cooldownMs = trigger.cooldown_minutes * 60 * 1000;
            if (Date.now() - new Date(trigger.last_triggered_at).getTime() < cooldownMs) continue;
          }
          if (trigger.max_executions > 0 && trigger.execution_count >= trigger.max_executions) continue;

          const delayMs = (trigger.delay_minutes || 0) * 60 * 1000;
          const executeActions = async () => {
            const actions = JSON.parse(trigger.actions || '[]');
            for (const action of actions) {
              switch (action.type) {
                case 'send_email':
                  if (data.email && action.config) {
                    const subj = (action.config.subject || '').replace(/\{\{name\}\}/g, data.name || 'there');
                    const content = (action.config.content || '').replace(/\{\{name\}\}/g, data.name || 'there');
                    await sendEmail(data.email, subj, content);
                  }
                  break;
                case 'send_sms':
                  if (data.phone && action.config) {
                    await sendWhatsApp(data.phone, (action.config.content || '').replace(/\{\{name\}\}/g, data.name || ''));
                  }
                  break;
                case 'send_whatsapp':
                  if (data.phone && action.config) {
                    await sendWhatsApp(data.phone, (action.config.content || '').replace(/\{\{name\}\}/g, data.name || ''));
                  }
                  break;
                case 'webhook':
                  if (action.config?.url) {
                    try {
                      const https = require('https');
                      const http = require('http');
                      const url = new URL(action.config.url);
                      const lib = url.protocol === 'https:' ? https : http;
                      const req = lib.request(url, { method: 'POST', headers: { 'Content-Type': 'application/json' } });
                      req.on('response', () => {});
                      req.end(JSON.stringify({ event: eventType, data, trigger_id: trigger.id }));
                    } catch (e) { console.error('Webhook failed:', e.message); }
                  }
                  break;
                case 'notify':
                  if (broadcast && trigger.page_id) broadcast(trigger.page_id, 'trigger:fired', { triggerId: trigger.id, eventType, data });
                  break;
              }
            }
          };

          if (delayMs > 0) setTimeout(async () => { await executeActions(); }, delayMs);
          else await executeActions();

          db.prepare('UPDATE triggers SET execution_count = execution_count + 1, last_triggered_at = ? WHERE id = ?').run(new Date().toISOString(), trigger.id);
        } catch (triggerErr) {
          console.error(`Trigger ${trigger.id} failed:`, triggerErr.message);
        }
      }
    };

    const calculateLeadScore = async (contactId, pageId) => {
      const rules = db.prepare('SELECT * FROM scoring_rules WHERE enabled = 1').all();
      let totalScore = 0;
      const factors = {};
      for (const rule of rules) {
        const ruleDefs = JSON.parse(rule.rules || '[]');
        for (const ruleDef of ruleDefs) {
          totalScore += ruleDef.points || 0;
          factors[ruleDef.field] = { points: ruleDef.points, rule: rule.name };
        }
      }
      const existing = db.prepare('SELECT * FROM lead_scores WHERE contact_id = ?').get(contactId);
      const prevScore = existing ? existing.score : 0;
      const trend = totalScore > prevScore ? 'up' : totalScore < prevScore ? 'down' : 'stable';
      const now = new Date().toISOString();
      if (existing) {
        db.prepare('UPDATE lead_scores SET score = ?, factors = ?, trend = ?, last_calculated_at = ? WHERE contact_id = ?').run(totalScore, JSON.stringify(factors), trend, now, contactId);
      } else {
        db.prepare('INSERT INTO lead_scores (id, contact_id, page_id, score, factors, trend, last_calculated_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(uuidv4(), contactId, pageId, totalScore, JSON.stringify(factors), trend, now);
      }
      return { contactId, score: totalScore, trend, factors };
    };

    const sendCampaign = async (campaignId) => {
      const campaign = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(campaignId);
      if (!campaign) throw new Error('Campaign not found');
      const recipients = db.prepare('SELECT * FROM campaign_recipients WHERE campaign_id = ? AND status = ?').all(campaignId, 'pending');
      if (recipients.length === 0) {
        db.prepare('UPDATE campaigns SET status = ? WHERE id = ?').run('sent', campaignId);
        return { sent: 0, failed: 0 };
      }
      let sent = 0, failed = 0;
      for (let i = 0; i < recipients.length; i++) {
        const recipient = recipients[i];
        try {
          const content = (campaign.content_html || '').replace(/\{\{name\}\}/g, recipient.name || 'there');
          await sendEmail(recipient.email, campaign.subject, content, campaign.content, { from: `${campaign.sender_name} <${campaign.sender_email}>` });
          db.prepare("UPDATE campaign_recipients SET status = 'delivered', sent_at = ?, delivered_at = ? WHERE id = ?").run(new Date().toISOString(), new Date().toISOString(), recipient.id);
          sent++;
        } catch (err) {
          db.prepare("UPDATE campaign_recipients SET status = 'bounced', error_message = ? WHERE id = ?").run(err.message, recipient.id);
          failed++;
        }
        if ((i + 1) % 50 === 0) await new Promise(r => setTimeout(r, 1000));
      }
      db.prepare('UPDATE campaigns SET total_sent = total_sent + ?, total_bounced = total_bounced + ?, total_delivered = total_delivered + ?, status = ?, sent_at = ? WHERE id = ?').run(sent, failed, sent, 'sent', new Date().toISOString(), campaignId);
      if (broadcast && campaign.page_id) broadcast(campaign.page_id, 'campaign:sent', { campaignId, sent, failed });
      return { sent, failed, total: recipients.length };
    };

    const validatePromotion = async (code, cartAmount, customerId) => {
      const promo = db.prepare('SELECT * FROM promotions WHERE code = ? AND status = ?').get(code, 'active');
      if (!promo) return { valid: false, error: 'Invalid or expired promotion code' };
      const now = new Date();
      if (promo.valid_until && new Date(promo.valid_until) < now) return { valid: false, error: 'Promotion has expired' };
      if (promo.usage_limit && promo.used_count >= promo.usage_limit) return { valid: false, error: 'Promotion usage limit reached' };
      if (cartAmount < promo.min_purchase) return { valid: false, error: `Minimum purchase of $${promo.min_purchase} required` };

      let discountAmount = 0;
      if (promo.value_type === 'percentage') {
        discountAmount = cartAmount * (promo.value / 100);
        if (promo.max_discount && discountAmount > promo.max_discount) discountAmount = promo.max_discount;
      } else {
        discountAmount = Math.min(promo.value, cartAmount);
      }

      if (customerId && promo.per_customer_limit > 0) {
        const count = db.prepare('SELECT COUNT(*) as c FROM promotion_redemptions WHERE promotion_id = ? AND customer_id = ?').get(promo.id, customerId).c;
        if (count >= promo.per_customer_limit) return { valid: false, error: 'You have already used this promotion' };
      }

      return { valid: true, promotion: promo, discountAmount: Math.round(discountAmount * 100) / 100, discountType: promo.value_type };
    };

    const trackClick = async (linkId, ip, userAgent, referrer) => {
      db.prepare('INSERT INTO tracking_link_clicks (id, link_id, ip_address, user_agent, referrer) VALUES (?, ?, ?, ?, ?)').run(uuidv4(), linkId, ip || '', userAgent || '', referrer || '');
      db.prepare('UPDATE tracking_links SET clicks = clicks + 1 WHERE id = ?').run(linkId);
      const link = db.prepare('SELECT page_id FROM tracking_links WHERE id = ?').get(linkId);
      if (broadcast && link) broadcast(link.page_id, 'tracking:click', { linkId });
    };

    // ==================== EMAIL CAMPAIGN ROUTES ====================

    app.get('/api/marketing/campaigns', auth, (req, res) => {
      try {
        const pageId = getPageId(req);
        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 20, 100);
        const offset = (page - 1) * limit;
        const search = req.query.search || '';
        let query = 'SELECT * FROM campaigns';
        const params = [];
        if (pageId) {
          query += ' WHERE page_id = ?';
          params.push(pageId);
          if (search) { query += ' AND (name LIKE ? OR subject LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
        } else if (search) {
          query += ' WHERE name LIKE ? OR subject LIKE ?';
          params.push(`%${search}%`, `%${search}%`);
        }
        query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
        params.push(limit, offset);
        const campaigns = db.prepare(query).all(...params);
        const countQuery = `SELECT COUNT(*) as count FROM campaigns${pageId ? ' WHERE page_id = ?' : ''}${(pageId && search) ? ' AND (name LIKE ? OR subject LIKE ?)' : (!pageId && search ? ' WHERE name LIKE ? OR subject LIKE ?' : '')}`;
        const countParams = pageId ? [pageId, ...(search ? [`%${search}%`, `%${search}%`] : [])] : (search ? [`%${search}%`, `%${search}%`] : []);
        const total = db.prepare(countQuery).get(...countParams).count;
        res.json({ success: true, data: campaigns, total, page, limit });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.post('/api/marketing/campaigns', auth, (req, res) => {
      try {
        const pageId = getPageId(req);
        const id = uuidv4();
        const { name, type, subject, preheader, content, content_html, sender_name, sender_email, segment_id, settings } = req.body;
        db.prepare(`INSERT INTO campaigns (id, page_id, name, type, subject, preheader, content, content_html, sender_name, sender_email, segment_id, settings, created_by, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft')`)
          .run(id, pageId, name, type || 'email', subject, preheader || '', content || '', content_html || '', sender_name || 'BookMe', sender_email || '', segment_id || '', JSON.stringify(settings || {}), req.user?.id);
        if (audit) audit(db, req.user.id, 'campaign_created', 'campaign', id, { name });
        res.json({ success: true, data: { id, name, status: 'draft' } });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.get('/api/marketing/campaigns/:id', auth, (req, res) => {
      try {
        const campaign = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(req.params.id);
        if (!campaign) return res.status(404).json({ success: false, error: 'Campaign not found' });
        const recipients = db.prepare('SELECT * FROM campaign_recipients WHERE campaign_id = ? ORDER BY created_at DESC').all(req.params.id);
        res.json({ success: true, data: { ...campaign, recipients } });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.put('/api/marketing/campaigns/:id', auth, (req, res) => {
      try {
        const campaign = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(req.params.id);
        if (!campaign) return res.status(404).json({ success: false, error: 'Campaign not found' });
        const { name, type, subject, preheader, content, content_html, sender_name, sender_email, segment_id, settings } = req.body;
        db.prepare('UPDATE campaigns SET name = ?, type = ?, subject = ?, preheader = ?, content = ?, content_html = ?, sender_name = ?, sender_email = ?, segment_id = ?, settings = ? WHERE id = ?')
          .run(name || campaign.name, type || campaign.type, subject ?? campaign.subject, preheader ?? campaign.preheader, content ?? campaign.content, content_html ?? campaign.content_html, sender_name ?? campaign.sender_name, sender_email ?? campaign.sender_email, segment_id ?? campaign.segment_id, settings !== undefined ? JSON.stringify(settings) : campaign.settings, req.params.id);
        res.json({ success: true, data: { id: req.params.id } });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.delete('/api/marketing/campaigns/:id', auth, (req, res) => {
      try {
        db.prepare('DELETE FROM campaign_recipients WHERE campaign_id = ?').run(req.params.id);
        db.prepare('DELETE FROM campaigns WHERE id = ?').run(req.params.id);
        res.json({ success: true });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.post('/api/marketing/campaigns/:id/send', auth, async (req, res) => {
      try {
        const campaign = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(req.params.id);
        if (!campaign) return res.status(404).json({ success: false, error: 'Campaign not found' });
        if (campaign.status === 'sent') return res.status(400).json({ success: false, error: 'Campaign already sent' });
        db.prepare("UPDATE campaigns SET status = 'sending' WHERE id = ?").run(req.params.id);
        sendCampaign(req.params.id).then(result => {
          if (audit) audit(db, req.user.id, 'campaign_sent', 'campaign', req.params.id, result);
        }).catch(err => {
          db.prepare("UPDATE campaigns SET status = 'failed' WHERE id = ?").run(req.params.id);
          console.error('Campaign send error:', err);
        });
        res.json({ success: true, message: 'Campaign sending started' });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.post('/api/marketing/campaigns/:id/pause', auth, (req, res) => {
      try { db.prepare("UPDATE campaigns SET status = 'paused' WHERE id = ?").run(req.params.id); res.json({ success: true }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/marketing/campaigns/:id/resume', auth, (req, res) => {
      try { db.prepare("UPDATE campaigns SET status = 'sending' WHERE id = ?").run(req.params.id); res.json({ success: true }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/marketing/campaigns/:id/stop', auth, (req, res) => {
      try { db.prepare("UPDATE campaigns SET status = 'stopped' WHERE id = ?").run(req.params.id); res.json({ success: true }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/marketing/campaigns/:id/schedule', auth, (req, res) => {
      try {
        const { scheduled_at } = req.body;
        db.prepare("UPDATE campaigns SET status = 'scheduled', scheduled_at = ? WHERE id = ?").run(scheduled_at, req.params.id);
        res.json({ success: true });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.get('/api/marketing/campaigns/:id/recipients', auth, (req, res) => {
      try {
        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 20, 100);
        const offset = (page - 1) * limit;
        const recipients = db.prepare('SELECT * FROM campaign_recipients WHERE campaign_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?').all(req.params.id, limit, offset);
        const total = db.prepare('SELECT COUNT(*) as count FROM campaign_recipients WHERE campaign_id = ?').get(req.params.id).count;
        res.json({ success: true, data: recipients, total, page, limit });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.get('/api/marketing/campaigns/:id/stats', auth, (req, res) => {
      try {
        const campaign = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(req.params.id);
        if (!campaign) return res.status(404).json({ success: false, error: 'Campaign not found' });
        const statusBreakdown = db.prepare('SELECT status, COUNT(*) as count FROM campaign_recipients WHERE campaign_id = ? GROUP BY status').all(req.params.id);
        const dailyStats = db.prepare('SELECT DATE(created_at) as date, COUNT(*) as count FROM campaign_recipients WHERE campaign_id = ? GROUP BY DATE(created_at) ORDER BY date DESC LIMIT 30').all(req.params.id);
        const sent = campaign.total_sent || 0;
        const openRate = sent > 0 ? parseFloat(((campaign.total_opened / sent) * 100).toFixed(2)) : 0;
        const clickRate = sent > 0 ? parseFloat(((campaign.total_clicked / sent) * 100).toFixed(2)) : 0;
        const deliveryRate = sent > 0 ? parseFloat(((campaign.total_delivered / sent) * 100).toFixed(2)) : 0;
        const bounceRate = sent > 0 ? parseFloat(((campaign.total_bounced / sent) * 100).toFixed(2)) : 0;
        res.json({ success: true, data: { ...campaign, statusBreakdown, dailyStats, openRate, clickRate, deliveryRate, bounceRate } });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    // ==================== EMAIL TEMPLATE ROUTES ====================

    app.get('/api/marketing/templates', auth, (req, res) => {
      try {
        const pageId = getPageId(req);
        const category = req.query.category;
        let query = 'SELECT * FROM email_templates WHERE active = 1';
        const params = [];
        if (pageId) { query += ' AND page_id = ?'; params.push(pageId); }
        if (category) { query += ' AND category = ?'; params.push(category); }
        query += ' ORDER BY sort_order, name';
        res.json({ success: true, data: db.prepare(query).all(...params) });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.post('/api/marketing/templates', auth, (req, res) => {
      try {
        const pageId = getPageId(req);
        const id = uuidv4();
        const { name, category, subject, preheader, content_html, content_text } = req.body;
        db.prepare('INSERT INTO email_templates (id, page_id, name, category, subject, preheader, content_html, content_text) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(id, pageId, name, category || 'general', subject, preheader || '', content_html || '', content_text || '');
        res.json({ success: true, data: { id } });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.put('/api/marketing/templates/:id', auth, (req, res) => {
      try {
        const { name, category, subject, preheader, content_html, content_text, active, sort_order } = req.body;
        db.prepare('UPDATE email_templates SET name = ?, category = ?, subject = ?, preheader = ?, content_html = ?, content_text = ?, active = ?, sort_order = ? WHERE id = ?').run(name, category, subject, preheader, content_html, content_text, active ?? 1, sort_order || 0, req.params.id);
        res.json({ success: true });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.delete('/api/marketing/templates/:id', auth, (req, res) => {
      try { db.prepare('DELETE FROM email_templates WHERE id = ?').run(req.params.id); res.json({ success: true }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    // ==================== SMS CAMPAIGN ROUTES ====================

    app.get('/api/marketing/sms/campaigns', auth, (req, res) => {
      try {
        const pageId = getPageId(req);
        let query = 'SELECT * FROM campaigns WHERE type = ?';
        const params = ['sms'];
        if (pageId) { query += ' AND page_id = ?'; params.push(pageId); }
        query += ' ORDER BY created_at DESC';
        res.json({ success: true, data: db.prepare(query).all(...params) });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.post('/api/marketing/sms/campaigns', auth, (req, res) => {
      try {
        const pageId = getPageId(req);
        const id = uuidv4();
        const { name, content, segment_id, settings } = req.body;
        db.prepare('INSERT INTO campaigns (id, page_id, name, type, content, segment_id, settings, created_by, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, pageId, name, 'sms', content || '', segment_id || '', JSON.stringify(settings || {}), req.user?.id, 'draft');
        res.json({ success: true, data: { id, name, type: 'sms' } });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.put('/api/marketing/sms/campaigns/:id', auth, (req, res) => {
      try {
        const { name, content, segment_id, settings } = req.body;
        db.prepare('UPDATE campaigns SET name = ?, content = ?, segment_id = ?, settings = ? WHERE id = ? AND type = ?').run(name, content, segment_id, JSON.stringify(settings || {}), req.params.id, 'sms');
        res.json({ success: true });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.delete('/api/marketing/sms/campaigns/:id', auth, (req, res) => {
      try {
        db.prepare('DELETE FROM campaign_recipients WHERE campaign_id = ?').run(req.params.id);
        db.prepare('DELETE FROM campaigns WHERE id = ? AND type = ?').run(req.params.id, 'sms');
        res.json({ success: true });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.post('/api/marketing/sms/campaigns/:id/send', auth, async (req, res) => {
      try {
        const campaign = db.prepare('SELECT * FROM campaigns WHERE id = ? AND type = ?').get(req.params.id, 'sms');
        if (!campaign) return res.status(404).json({ success: false, error: 'SMS campaign not found' });
        const recipients = db.prepare('SELECT * FROM campaign_recipients WHERE campaign_id = ? AND status = ?').all(req.params.id, 'pending');
        let sent = 0, failed = 0;
        for (const recipient of recipients) {
          try {
            const content = (campaign.content || '').replace(/\{\{name\}\}/g, recipient.name || '');
            await sendWhatsApp(recipient.phone, content);
            db.prepare("UPDATE campaign_recipients SET status = 'sent', sent_at = ? WHERE id = ?").run(new Date().toISOString(), recipient.id);
            sent++;
          } catch (err) {
            db.prepare("UPDATE campaign_recipients SET status = 'failed', error_message = ? WHERE id = ?").run(err.message, recipient.id);
            failed++;
          }
        }
        db.prepare("UPDATE campaigns SET status = 'sent', total_recipients = ?, total_sent = ?, sent_at = ? WHERE id = ?").run(recipients.length, sent, new Date().toISOString(), req.params.id);
        res.json({ success: true, sent, failed, total: recipients.length });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.get('/api/marketing/sms/campaigns/:id/recipients', auth, (req, res) => {
      try {
        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 20, 100);
        const offset = (page - 1) * limit;
        const recipients = db.prepare('SELECT * FROM campaign_recipients WHERE campaign_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?').all(req.params.id, limit, offset);
        const total = db.prepare('SELECT COUNT(*) as count FROM campaign_recipients WHERE campaign_id = ?').get(req.params.id).count;
        res.json({ success: true, data: recipients, total, page, limit });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    // ==================== WHATSAPP CAMPAIGN ROUTES ====================

    app.get('/api/marketing/wa/campaigns', auth, (req, res) => {
      try {
        const pageId = getPageId(req);
        let query = 'SELECT * FROM campaigns WHERE type = ?';
        const params = ['whatsapp'];
        if (pageId) { query += ' AND page_id = ?'; params.push(pageId); }
        query += ' ORDER BY created_at DESC';
        res.json({ success: true, data: db.prepare(query).all(...params) });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.post('/api/marketing/wa/campaigns', auth, (req, res) => {
      try {
        const pageId = getPageId(req);
        const id = uuidv4();
        const { name, content, segment_id, settings } = req.body;
        db.prepare('INSERT INTO campaigns (id, page_id, name, type, content, segment_id, settings, created_by, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, pageId, name, 'whatsapp', content || '', segment_id || '', JSON.stringify(settings || {}), req.user?.id, 'draft');
        res.json({ success: true, data: { id, name, type: 'whatsapp' } });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.put('/api/marketing/wa/campaigns/:id', auth, (req, res) => {
      try {
        const { name, content, segment_id, settings } = req.body;
        db.prepare('UPDATE campaigns SET name = ?, content = ?, segment_id = ?, settings = ? WHERE id = ? AND type = ?').run(name, content, segment_id, JSON.stringify(settings || {}), req.params.id, 'whatsapp');
        res.json({ success: true });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.delete('/api/marketing/wa/campaigns/:id', auth, (req, res) => {
      try {
        db.prepare('DELETE FROM campaign_recipients WHERE campaign_id = ?').run(req.params.id);
        db.prepare('DELETE FROM campaigns WHERE id = ? AND type = ?').run(req.params.id, 'whatsapp');
        res.json({ success: true });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.post('/api/marketing/wa/campaigns/:id/send', auth, async (req, res) => {
      try {
        const campaign = db.prepare('SELECT * FROM campaigns WHERE id = ? AND type = ?').get(req.params.id, 'whatsapp');
        if (!campaign) return res.status(404).json({ success: false, error: 'WhatsApp campaign not found' });
        const recipients = db.prepare('SELECT * FROM campaign_recipients WHERE campaign_id = ? AND status = ?').all(req.params.id, 'pending');
        let sent = 0, failed = 0;
        for (const recipient of recipients) {
          try {
            const content = (campaign.content || '').replace(/\{\{name\}\}/g, recipient.name || '');
            await sendWhatsApp(recipient.phone, content);
            db.prepare("UPDATE campaign_recipients SET status = 'sent', sent_at = ? WHERE id = ?").run(new Date().toISOString(), recipient.id);
            sent++;
          } catch (err) {
            db.prepare("UPDATE campaign_recipients SET status = 'failed', error_message = ? WHERE id = ?").run(err.message, recipient.id);
            failed++;
          }
        }
        db.prepare("UPDATE campaigns SET status = 'sent', total_recipients = ?, total_sent = ?, sent_at = ? WHERE id = ?").run(recipients.length, sent, new Date().toISOString(), req.params.id);
        res.json({ success: true, sent, failed, total: recipients.length });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    // ==================== TRIGGER ROUTES ====================

    app.get('/api/marketing/triggers', auth, (req, res) => {
      try {
        const pageId = getPageId(req);
        let query = 'SELECT * FROM triggers';
        const params = [];
        if (pageId) { query += ' WHERE page_id = ?'; params.push(pageId); }
        query += ' ORDER BY created_at DESC';
        res.json({ success: true, data: db.prepare(query).all(...params) });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.post('/api/marketing/triggers', auth, (req, res) => {
      try {
        const pageId = getPageId(req);
        const id = uuidv4();
        const { name, description, event_type, event_conditions, actions, delay_minutes, cooldown_minutes, max_executions } = req.body;
        db.prepare('INSERT INTO triggers (id, page_id, name, description, event_type, event_conditions, actions, delay_minutes, cooldown_minutes, max_executions) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .run(id, pageId, name, description || '', event_type, JSON.stringify(event_conditions || {}), JSON.stringify(actions || []), delay_minutes || 0, cooldown_minutes || 0, max_executions || 0);
        res.json({ success: true, data: { id } });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.get('/api/marketing/triggers/:id', auth, (req, res) => {
      try {
        const trigger = db.prepare('SELECT * FROM triggers WHERE id = ?').get(req.params.id);
        if (!trigger) return res.status(404).json({ success: false, error: 'Trigger not found' });
        res.json({ success: true, data: trigger });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.put('/api/marketing/triggers/:id', auth, (req, res) => {
      try {
        const { name, description, event_conditions, actions, delay_minutes, cooldown_minutes, max_executions } = req.body;
        db.prepare('UPDATE triggers SET name = ?, description = ?, event_conditions = ?, actions = ?, delay_minutes = ?, cooldown_minutes = ?, max_executions = ? WHERE id = ?')
          .run(name, description || '', JSON.stringify(event_conditions || {}), JSON.stringify(actions || []), delay_minutes || 0, cooldown_minutes || 0, max_executions || 0, req.params.id);
        res.json({ success: true });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.delete('/api/marketing/triggers/:id', auth, (req, res) => {
      try { db.prepare('DELETE FROM triggers WHERE id = ?').run(req.params.id); res.json({ success: true }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/marketing/triggers/:id/test', auth, async (req, res) => {
      try {
        const trigger = db.prepare('SELECT * FROM triggers WHERE id = ?').get(req.params.id);
        if (!trigger) return res.status(404).json({ success: false, error: 'Trigger not found' });
        await fireTrigger(trigger.event_type, req.body.data || { test: true });
        res.json({ success: true, message: 'Trigger test fired', eventType: trigger.event_type });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.post('/api/marketing/triggers/:id/toggle', auth, (req, res) => {
      try {
        const trigger = db.prepare('SELECT * FROM triggers WHERE id = ?').get(req.params.id);
        if (!trigger) return res.status(404).json({ success: false, error: 'Trigger not found' });
        const newState = trigger.enabled ? 0 : 1;
        db.prepare('UPDATE triggers SET enabled = ? WHERE id = ?').run(newState, req.params.id);
        res.json({ success: true, enabled: !!newState });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.post('/api/marketing/triggers/:id/fire', auth, async (req, res) => {
      try {
        const trigger = db.prepare('SELECT * FROM triggers WHERE id = ?').get(req.params.id);
        if (!trigger) return res.status(404).json({ success: false, error: 'Trigger not found' });
        await fireTrigger(trigger.event_type, req.body.data || {});
        res.json({ success: true, message: 'Trigger fired' });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    // ==================== EVENT LISTENERS (PUBLIC) ====================

    app.post('/api/marketing/events/form-submit', (req, res) => {
      try { fireTrigger('form-submit', req.body).catch(e => console.error(e)); res.json({ success: true }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/marketing/events/booking-created', (req, res) => {
      try { fireTrigger('booking-created', req.body).catch(e => console.error(e)); res.json({ success: true }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/marketing/events/payment-received', (req, res) => {
      try { fireTrigger('payment-received', req.body).catch(e => console.error(e)); res.json({ success: true }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/marketing/events/lead-created', (req, res) => {
      try {
        fireTrigger('lead-created', req.body).catch(e => console.error(e));
        if (req.body.contact_id) calculateLeadScore(req.body.contact_id, req.body.page_id).catch(() => {});
        res.json({ success: true });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.post('/api/marketing/events/cart-abandoned', (req, res) => {
      try { fireTrigger('cart-abandoned', req.body).catch(e => console.error(e)); res.json({ success: true }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/marketing/events/page-visited', (req, res) => {
      try { fireTrigger('page-visited', req.body).catch(e => console.error(e)); res.json({ success: true }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/marketing/events/purchase-made', (req, res) => {
      try {
        fireTrigger('purchase-made', req.body).catch(e => console.error(e));
        if (req.body.customer_id) calculateLeadScore(req.body.customer_id, req.body.page_id).catch(() => {});
        res.json({ success: true });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    // ==================== LEAD SCORING ROUTES ====================

    app.get('/api/marketing/scoring/rules', auth, (req, res) => {
      try {
        const pageId = getPageId(req);
        let query = 'SELECT * FROM scoring_rules';
        const params = [];
        if (pageId) { query += ' WHERE page_id = ?'; params.push(pageId); }
        query += ' ORDER BY priority DESC, created_at';
        res.json({ success: true, data: db.prepare(query).all(...params) });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.post('/api/marketing/scoring/rules', auth, (req, res) => {
      try {
        const pageId = getPageId(req);
        const id = uuidv4();
        const { name, description, rules, actions, priority } = req.body;
        db.prepare('INSERT INTO scoring_rules (id, page_id, name, description, rules, actions, priority) VALUES (?, ?, ?, ?, ?, ?, ?)').run(id, pageId, name, description || '', JSON.stringify(rules || []), JSON.stringify(actions || []), priority || 0);
        res.json({ success: true, data: { id } });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.put('/api/marketing/scoring/rules/:id', auth, (req, res) => {
      try {
        const { name, description, rules, actions, enabled, priority } = req.body;
        db.prepare('UPDATE scoring_rules SET name = ?, description = ?, rules = ?, actions = ?, enabled = ?, priority = ? WHERE id = ?').run(name, description || '', JSON.stringify(rules || []), JSON.stringify(actions || []), enabled ?? 1, priority || 0, req.params.id);
        res.json({ success: true });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.delete('/api/marketing/scoring/rules/:id', auth, (req, res) => {
      try { db.prepare('DELETE FROM scoring_rules WHERE id = ?').run(req.params.id); res.json({ success: true }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/marketing/scoring/rules/:id/apply', auth, async (req, res) => {
      try {
        const { contact_ids } = req.body;
        const results = [];
        for (const cid of (contact_ids || [])) {
          const score = await calculateLeadScore(cid, getPageId(req));
          results.push(score);
        }
        res.json({ success: true, data: results });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.post('/api/marketing/scoring/recalculate-all', auth, async (req, res) => {
      try {
        const pageId = getPageId(req);
        const contacts = db.prepare('SELECT id FROM contacts WHERE page_id = ?').all(pageId);
        const results = [];
        for (const contact of contacts) {
          const score = await calculateLeadScore(contact.id, pageId);
          results.push(score);
        }
        res.json({ success: true, data: results, count: results.length });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.get('/api/marketing/scoring/contacts/:contactId', auth, (req, res) => {
      try {
        const score = db.prepare('SELECT * FROM lead_scores WHERE contact_id = ?').get(req.params.contactId);
        if (!score) return res.status(404).json({ success: false, error: 'Score not found' });
        res.json({ success: true, data: score });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.get('/api/marketing/scoring/top', auth, (req, res) => {
      try {
        const pageId = getPageId(req);
        const limit = parseInt(req.query.limit) || 20;
        let query = 'SELECT ls.*, c.name as contact_name, c.email as contact_email FROM lead_scores ls JOIN contacts c ON ls.contact_id = c.id';
        const params = [];
        if (pageId) { query += ' WHERE ls.page_id = ?'; params.push(pageId); }
        query += ' ORDER BY ls.score DESC LIMIT ?';
        params.push(limit);
        res.json({ success: true, data: db.prepare(query).all(...params) });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    // ==================== PROMOTION ROUTES ====================

    app.get('/api/marketing/promotions', auth, (req, res) => {
      try {
        const pageId = getPageId(req);
        let query = 'SELECT * FROM promotions';
        const params = [];
        if (pageId) { query += ' WHERE page_id = ?'; params.push(pageId); }
        query += ' ORDER BY created_at DESC';
        res.json({ success: true, data: db.prepare(query).all(...params) });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.post('/api/marketing/promotions', auth, (req, res) => {
      try {
        const pageId = getPageId(req);
        const id = uuidv4();
        const { name, type, code, value, value_type, min_purchase, max_discount, usage_limit, per_customer_limit, valid_until, banner_text } = req.body;
        db.prepare('INSERT INTO promotions (id, page_id, name, type, code, value, value_type, min_purchase, max_discount, usage_limit, per_customer_limit, valid_until, banner_text, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .run(id, pageId, name, type || 'discount', code || '', value, value_type || 'percentage', min_purchase || 0, max_discount || null, usage_limit || null, per_customer_limit || 1, valid_until || null, banner_text || '', 'active');
        res.json({ success: true, data: { id, code } });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.get('/api/marketing/promotions/:id', auth, (req, res) => {
      try {
        const promo = db.prepare('SELECT * FROM promotions WHERE id = ?').get(req.params.id);
        if (!promo) return res.status(404).json({ success: false, error: 'Promotion not found' });
        res.json({ success: true, data: promo });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.put('/api/marketing/promotions/:id', auth, (req, res) => {
      try {
        const { name, type, code, value, value_type, min_purchase, max_discount, usage_limit, per_customer_limit, requires_coupon, stackable, valid_until, valid_from, status, banner_text } = req.body;
        db.prepare('UPDATE promotions SET name = ?, type = ?, code = ?, value = ?, value_type = ?, min_purchase = ?, max_discount = ?, usage_limit = ?, per_customer_limit = ?, requires_coupon = ?, stackable = ?, valid_until = ?, valid_from = ?, status = ?, banner_text = ? WHERE id = ?')
          .run(name, type, code, value, value_type, min_purchase, max_discount, usage_limit, per_customer_limit, requires_coupon ?? 0, stackable ?? 0, valid_until, valid_from, status, banner_text, req.params.id);
        res.json({ success: true });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.delete('/api/marketing/promotions/:id', auth, (req, res) => {
      try {
        db.prepare('DELETE FROM promotion_redemptions WHERE promotion_id = ?').run(req.params.id);
        db.prepare('DELETE FROM promotions WHERE id = ?').run(req.params.id);
        res.json({ success: true });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.post('/api/marketing/promotions/:id/validate', (req, res) => {
      try {
        const promo = db.prepare('SELECT * FROM promotions WHERE id = ?').get(req.params.id);
        if (!promo) return res.status(404).json({ success: false, error: 'Promotion not found' });
        const result = validatePromotion(promo.code, req.body.cart_amount || 0, req.body.customer_id);
        res.json(result);
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.get('/api/marketing/promotions/:id/redemptions', auth, (req, res) => {
      try {
        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 20, 100);
        const offset = (page - 1) * limit;
        const redemptions = db.prepare('SELECT * FROM promotion_redemptions WHERE promotion_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?').all(req.params.id, limit, offset);
        const total = db.prepare('SELECT COUNT(*) as count FROM promotion_redemptions WHERE promotion_id = ?').get(req.params.id).count;
        res.json({ success: true, data: redemptions, total, page, limit });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    // ==================== AFFILIATE ROUTES ====================

    app.get('/api/marketing/affiliates', auth, (req, res) => {
      try {
        const pageId = getPageId(req);
        let query = 'SELECT * FROM affiliates';
        const params = [];
        if (pageId) { query += ' WHERE page_id = ?'; params.push(pageId); }
        query += ' ORDER BY created_at DESC';
        res.json({ success: true, data: db.prepare(query).all(...params) });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.post('/api/marketing/affiliates', auth, (req, res) => {
      try {
        const pageId = getPageId(req);
        const id = uuidv4();
        const { name, email, commission_rate, commission_type, payout_method, payout_details } = req.body;
        const referralCode = generateReferralCode(name);
        db.prepare('INSERT INTO affiliates (id, page_id, name, email, referral_code, commission_rate, commission_type, payout_method, payout_details) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .run(id, pageId, name, email, referralCode, commission_rate || 10, commission_type || 'percentage', payout_method || 'bank', JSON.stringify(payout_details || {}));
        res.json({ success: true, data: { id, referral_code: referralCode } });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.get('/api/marketing/affiliates/:id', auth, (req, res) => {
      try {
        const affiliate = db.prepare('SELECT * FROM affiliates WHERE id = ?').get(req.params.id);
        if (!affiliate) return res.status(404).json({ success: false, error: 'Affiliate not found' });
        const clicks = db.prepare('SELECT COUNT(*) as count FROM affiliate_clicks WHERE affiliate_id = ?').get(req.params.id);
        const conversions = db.prepare('SELECT COUNT(*) as count FROM affiliate_clicks WHERE affiliate_id = ? AND converted = 1').get(req.params.id);
        res.json({ success: true, data: { ...affiliate, total_clicks: clicks.count, total_conversions_data: conversions.count } });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.put('/api/marketing/affiliates/:id', auth, (req, res) => {
      try {
        const { name, email, commission_rate, commission_type, status, payout_method, payout_details } = req.body;
        db.prepare('UPDATE affiliates SET name = ?, email = ?, commission_rate = ?, commission_type = ?, status = ?, payout_method = ?, payout_details = ? WHERE id = ?')
          .run(name, email, commission_rate, commission_type, status, payout_method, JSON.stringify(payout_details || {}), req.params.id);
        res.json({ success: true });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.delete('/api/marketing/affiliates/:id', auth, (req, res) => {
      try {
        db.prepare('DELETE FROM affiliate_clicks WHERE affiliate_id = ?').run(req.params.id);
        db.prepare('DELETE FROM affiliates WHERE id = ?').run(req.params.id);
        res.json({ success: true });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.post('/api/marketing/affiliates/:id/click', (req, res) => {
      try {
        const affiliate = db.prepare('SELECT * FROM affiliates WHERE id = ?').get(req.params.id);
        if (!affiliate) return res.status(404).json({ success: false, error: 'Affiliate not found' });
        const linkUrl = req.body.url || `https://example.com/ref/${affiliate.referral_code}`;
        db.prepare('INSERT INTO affiliate_clicks (id, affiliate_id, link_url, ip_address, user_agent) VALUES (?, ?, ?, ?, ?)').run(uuidv4(), req.params.id, linkUrl, req.ip || '', req.get('User-Agent') || '');
        db.prepare('UPDATE affiliates SET total_referrals = total_referrals + 1 WHERE id = ?').run(req.params.id);
        res.json({ success: true, referral_code: affiliate.referral_code });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.post('/api/marketing/affiliates/:id/convert', (req, res) => {
      try {
        const affiliate = db.prepare('SELECT * FROM affiliates WHERE id = ?').get(req.params.id);
        if (!affiliate) return res.status(404).json({ success: false, error: 'Affiliate not found' });
        const conversionId = uuidv4();
        const amount = parseFloat(req.body.amount) || 0;
        const commission = amount * (affiliate.commission_rate / 100);
        db.prepare('INSERT INTO affiliate_clicks (id, affiliate_id, link_url, ip_address, user_agent, converted, conversion_id) VALUES (?, ?, ?, ?, ?, 1, ?)').run(uuidv4(), req.params.id, req.body.url || '', '', '', conversionId);
        db.prepare('UPDATE affiliates SET total_conversions = total_conversions + 1, total_earnings = total_earnings + ?, balance = balance + ? WHERE id = ?').run(commission, commission, req.params.id);
        res.json({ success: true, commission, conversion_id: conversionId });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.post('/api/marketing/affiliates/:id/payout', auth, (req, res) => {
      try {
        const affiliate = db.prepare('SELECT * FROM affiliates WHERE id = ?').get(req.params.id);
        if (!affiliate) return res.status(404).json({ success: false, error: 'Affiliate not found' });
        const payoutAmount = parseFloat(req.body.amount) || affiliate.balance;
        db.prepare('UPDATE affiliates SET balance = 0, total_paid = total_paid + ? WHERE id = ?').run(payoutAmount, req.params.id);
        res.json({ success: true, payout_amount: payoutAmount });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    // ==================== OUTREACH ROUTES ====================

    app.get('/api/marketing/outreach', auth, (req, res) => {
      try {
        const pageId = getPageId(req);
        const status = req.query.status;
        let query = 'SELECT * FROM outreach_activities';
        const params = [];
        if (pageId) { query += ' WHERE page_id = ?'; params.push(pageId); }
        if (status) { query += `${params.length > 0 ? ' AND' : ' WHERE'} status = ?`; params.push(status); }
        query += ' ORDER BY created_at DESC';
        res.json({ success: true, data: db.prepare(query).all(...params) });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.post('/api/marketing/outreach', auth, (req, res) => {
      try {
        const pageId = getPageId(req);
        const id = uuidv4();
        const { contact_id, contact_name, contact_email, type, channel, subject, message, scheduled_at, assigned_to } = req.body;
        db.prepare('INSERT INTO outreach_activities (id, page_id, contact_id, contact_name, contact_email, type, channel, subject, message, scheduled_at, assigned_to) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .run(id, pageId, contact_id || '', contact_name || '', contact_email || '', type, channel || 'email', subject || '', message || '', scheduled_at || '', assigned_to || '');
        res.json({ success: true, data: { id } });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.get('/api/marketing/outreach/:id', auth, (req, res) => {
      try {
        const activity = db.prepare('SELECT * FROM outreach_activities WHERE id = ?').get(req.params.id);
        if (!activity) return res.status(404).json({ success: false, error: 'Outreach activity not found' });
        res.json({ success: true, data: activity });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.put('/api/marketing/outreach/:id', auth, (req, res) => {
      try {
        const { contact_id, contact_name, contact_email, type, channel, subject, message, status, outcome, notes, follow_up_at } = req.body;
        db.prepare('UPDATE outreach_activities SET contact_id = ?, contact_name = ?, contact_email = ?, type = ?, channel = ?, subject = ?, message = ?, status = ?, outcome = ?, notes = ?, follow_up_at = ? WHERE id = ?')
          .run(contact_id, contact_name, contact_email, type, channel, subject, message, status, outcome || '', notes || '', follow_up_at || '', req.params.id);
        res.json({ success: true });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.delete('/api/marketing/outreach/:id', auth, (req, res) => {
      try { db.prepare('DELETE FROM outreach_activities WHERE id = ?').run(req.params.id); res.json({ success: true }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/marketing/outreach/:id/send', auth, async (req, res) => {
      try {
        const activity = db.prepare('SELECT * FROM outreach_activities WHERE id = ?').get(req.params.id);
        if (!activity) return res.status(404).json({ success: false, error: 'Outreach activity not found' });
        if (activity.channel === 'email') await sendEmail(activity.contact_email, activity.subject, activity.message);
        else if (activity.channel === 'whatsapp') await sendWhatsApp(activity.contact_email, activity.message);
        db.prepare("UPDATE outreach_activities SET status = 'sent', sent_at = ? WHERE id = ?").run(new Date().toISOString(), req.params.id);
        if (broadcast && activity.page_id) broadcast(activity.page_id, 'outreach:sent', { outreachId: req.params.id });
        res.json({ success: true });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.post('/api/marketing/outreach/:id/schedule', auth, (req, res) => {
      try {
        const { scheduled_at } = req.body;
        db.prepare("UPDATE outreach_activities SET status = 'scheduled', scheduled_at = ? WHERE id = ?").run(scheduled_at, req.params.id);
        res.json({ success: true });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.post('/api/marketing/outreach/bulk', auth, async (req, res) => {
      try {
        const { segment_id, message, channel, subject } = req.body;
        const contacts = db.prepare('SELECT * FROM contacts WHERE segment_id = ?').all(segment_id);
        const results = [];
        for (const contact of contacts) {
          try {
            if (channel === 'email') await sendEmail(contact.email, subject, message);
            else if (channel === 'whatsapp') await sendWhatsApp(contact.phone, message);
            results.push({ contact_id: contact.id, status: 'sent' });
          } catch (err) {
            results.push({ contact_id: contact.id, status: 'failed', error: err.message });
          }
        }
        const sent = results.filter(r => r.status === 'sent').length;
        const failed = results.filter(r => r.status === 'failed').length;
        res.json({ success: true, results, sent, failed });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    // ==================== OUTREACH TEMPLATE ROUTES ====================

    app.get('/api/marketing/outreach/templates', auth, (req, res) => {
      try {
        const pageId = getPageId(req);
        let query = 'SELECT * FROM outreach_templates WHERE active = 1';
        const params = [];
        if (pageId) { query += ' AND page_id = ?'; params.push(pageId); }
        query += ' ORDER BY sort_order, name';
        res.json({ success: true, data: db.prepare(query).all(...params) });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.post('/api/marketing/outreach/templates', auth, (req, res) => {
      try {
        const pageId = getPageId(req);
        const id = uuidv4();
        const { name, type, channel, subject, content, category } = req.body;
        db.prepare('INSERT INTO outreach_templates (id, page_id, name, type, channel, subject, content, category) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(id, pageId, name, type || 'email', channel || 'email', subject || '', content, category || 'general');
        res.json({ success: true, data: { id } });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.put('/api/marketing/outreach/templates/:id', auth, (req, res) => {
      try {
        const { name, type, channel, subject, content, category, active, sort_order } = req.body;
        db.prepare('UPDATE outreach_templates SET name = ?, type = ?, channel = ?, subject = ?, content = ?, category = ?, active = ?, sort_order = ? WHERE id = ?').run(name, type, channel, subject, content, category, active ?? 1, sort_order || 0, req.params.id);
        res.json({ success: true });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.delete('/api/marketing/outreach/templates/:id', auth, (req, res) => {
      try { db.prepare('DELETE FROM outreach_templates WHERE id = ?').run(req.params.id); res.json({ success: true }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    // ==================== TRACKING LINK ROUTES ====================

    app.get('/api/marketing/tracking-links', auth, (req, res) => {
      try {
        const pageId = getPageId(req);
        let query = 'SELECT * FROM tracking_links';
        const params = [];
        if (pageId) { query += ' WHERE page_id = ?'; params.push(pageId); }
        query += ' ORDER BY created_at DESC';
        res.json({ success: true, data: db.prepare(query).all(...params) });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.post('/api/marketing/tracking-links', auth, (req, res) => {
      try {
        const pageId = getPageId(req);
        const id = uuidv4();
        const { name, url, utm_source, utm_medium, utm_campaign, utm_content, utm_term } = req.body;
        let shortCode = req.body.short_code || generateShortCode();
        while (db.prepare('SELECT id FROM tracking_links WHERE short_code = ?').get(shortCode)) shortCode = generateShortCode();
        const trackingUrl = `${url}?utm_source=${utm_source || ''}&utm_medium=${utm_medium || ''}&utm_campaign=${utm_campaign || ''}${utm_content ? `&utm_content=${utm_content}` : ''}${utm_term ? `&utm_term=${utm_term}` : ''}`;
        db.prepare('INSERT INTO tracking_links (id, page_id, name, url, utm_source, utm_medium, utm_campaign, utm_content, utm_term, short_code) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, pageId, name, trackingUrl, utm_source, utm_medium, utm_campaign, utm_content || '', utm_term || '', shortCode);
        res.json({ success: true, data: { id, short_code: shortCode, url: trackingUrl } });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.get('/api/marketing/tracking-links/:id', auth, (req, res) => {
      try {
        const link = db.prepare('SELECT * FROM tracking_links WHERE id = ?').get(req.params.id);
        if (!link) return res.status(404).json({ success: false, error: 'Tracking link not found' });
        res.json({ success: true, data: link });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.put('/api/marketing/tracking-links/:id', auth, (req, res) => {
      try {
        const { name, url, utm_source, utm_medium, utm_campaign, utm_content, utm_term, active } = req.body;
        const trackingUrl = `${url}?utm_source=${utm_source || ''}&utm_medium=${utm_medium || ''}&utm_campaign=${utm_campaign || ''}${utm_content ? `&utm_content=${utm_content}` : ''}${utm_term ? `&utm_term=${utm_term}` : ''}`;
        db.prepare('UPDATE tracking_links SET name = ?, url = ?, utm_source = ?, utm_medium = ?, utm_campaign = ?, utm_content = ?, utm_term = ?, active = ? WHERE id = ?').run(name, trackingUrl, utm_source, utm_medium, utm_campaign, utm_content || '', utm_term || '', active ?? 1, req.params.id);
        res.json({ success: true });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.delete('/api/marketing/tracking-links/:id', auth, (req, res) => {
      try {
        db.prepare('DELETE FROM tracking_link_clicks WHERE link_id = ?').run(req.params.id);
        db.prepare('DELETE FROM tracking_links WHERE id = ?').run(req.params.id);
        res.json({ success: true });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.get('/api/marketing/tracking-links/:id/clicks', auth, (req, res) => {
      try {
        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 20, 100);
        const offset = (page - 1) * limit;
        const clicks = db.prepare('SELECT * FROM tracking_link_clicks WHERE link_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?').all(req.params.id, limit, offset);
        const total = db.prepare('SELECT COUNT(*) as count FROM tracking_link_clicks WHERE link_id = ?').get(req.params.id).count;
        res.json({ success: true, data: clicks, total, page, limit });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.get('/r/:shortCode', (req, res) => {
      try {
        const link = db.prepare('SELECT * FROM tracking_links WHERE short_code = ? AND active = 1').get(req.params.shortCode);
        if (!link) return res.status(404).json({ success: false, error: 'Link not found' });
        trackClick(link.id, req.ip, req.get('User-Agent'), req.get('Referer')).catch(() => {});
        res.redirect(link.url);
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    // ==================== MARKETING FORM ROUTES ====================

    app.get('/api/marketing/forms', auth, (req, res) => {
      try {
        const pageId = getPageId(req);
        let query = 'SELECT * FROM marketing_forms';
        const params = [];
        if (pageId) { query += ' WHERE page_id = ?'; params.push(pageId); }
        query += ' ORDER BY created_at DESC';
        res.json({ success: true, data: db.prepare(query).all(...params) });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.post('/api/marketing/forms', auth, (req, res) => {
      try {
        const pageId = getPageId(req);
        const id = uuidv4();
        const { name, type, fields, settings, submit_action, submit_message, redirect_url, webhook_url, style } = req.body;
        db.prepare('INSERT INTO marketing_forms (id, page_id, name, type, fields, settings, submit_action, submit_message, redirect_url, webhook_url, style) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, pageId, name, type || 'inline', JSON.stringify(fields || []), JSON.stringify(settings || {}), submit_action || 'save', submit_message || 'Thank you!', redirect_url || '', webhook_url || '', JSON.stringify(style || {}));
        res.json({ success: true, data: { id } });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.get('/api/marketing/forms/:id', auth, (req, res) => {
      try {
        const form = db.prepare('SELECT * FROM marketing_forms WHERE id = ?').get(req.params.id);
        if (!form) return res.status(404).json({ success: false, error: 'Form not found' });
        res.json({ success: true, data: form });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.put('/api/marketing/forms/:id', auth, (req, res) => {
      try {
        const { name, type, fields, settings, submit_action, submit_message, redirect_url, webhook_url, style, active } = req.body;
        db.prepare('UPDATE marketing_forms SET name = ?, type = ?, fields = ?, settings = ?, submit_action = ?, submit_message = ?, redirect_url = ?, webhook_url = ?, style = ?, active = ? WHERE id = ?').run(name, type, JSON.stringify(fields || []), JSON.stringify(settings || {}), submit_action, submit_message, redirect_url, webhook_url, JSON.stringify(style || {}), active ?? 1, req.params.id);
        res.json({ success: true });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.delete('/api/marketing/forms/:id', auth, (req, res) => {
      try {
        db.prepare('DELETE FROM form_submissions WHERE form_id = ?').run(req.params.id);
        db.prepare('DELETE FROM marketing_forms WHERE id = ?').run(req.params.id);
        res.json({ success: true });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.post('/api/marketing/forms/:id/submit', (req, res) => {
      try {
        const form = db.prepare('SELECT * FROM marketing_forms WHERE id = ? AND active = 1').get(req.params.id);
        if (!form) return res.status(404).json({ success: false, error: 'Form not found or inactive' });
        const id = uuidv4();
        const formData = req.body.data || req.body;
        const name = formData.name || formData.full_name || '';
        const email = formData.email || '';
        const phone = formData.phone || '';
        db.prepare('INSERT INTO form_submissions (id, form_id, page_id, data, name, email, phone) VALUES (?, ?, ?, ?, ?, ?, ?)').run(id, req.params.id, form.page_id, JSON.stringify(formData), name, email, phone);
        db.prepare('UPDATE marketing_forms SET submissions_count = submissions_count + 1 WHERE id = ?').run(req.params.id);
        if (form.submit_action === 'webhook' && form.webhook_url) {
          try {
            const https = require('https');
            const http = require('http');
            const url = new URL(form.webhook_url);
            const lib = url.protocol === 'https:' ? https : http;
            const wr = lib.request(url, { method: 'POST', headers: { 'Content-Type': 'application/json' } });
            wr.on('response', () => {});
            wr.end(JSON.stringify({ form_id: req.params.id, submission_id: id, data: formData }));
          } catch (e) { console.error('Form webhook error:', e.message); }
        }
        fireTrigger('form-submit', { form_id: req.params.id, contact_id: formData.contact_id, data: formData, page_id: form.page_id }).catch(() => {});
        res.json({ success: true, message: form.submit_message || 'Thank you!' });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.get('/api/marketing/forms/:id/submissions', auth, (req, res) => {
      try {
        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 20, 100);
        const offset = (page - 1) * limit;
        const submissions = db.prepare('SELECT * FROM form_submissions WHERE form_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?').all(req.params.id, limit, offset);
        const total = db.prepare('SELECT COUNT(*) as count FROM form_submissions WHERE form_id = ?').get(req.params.id).count;
        res.json({ success: true, data: submissions, total, page, limit });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.get('/api/marketing/forms/:id/embed', auth, (req, res) => {
      try {
        const form = db.prepare('SELECT * FROM marketing_forms WHERE id = ?').get(req.params.id);
        if (!form) return res.status(404).json({ success: false, error: 'Form not found' });
        const embedCode = `<div id="bookme-form-${form.id}"></div>\n<script>\n(function() {\n  var d = document, s = d.createElement('script');\n  s.src = '/embed/form.js?form_id=${form.id}';\n  d.head.appendChild(s);\n})();\n</script>`;
        res.json({ success: true, data: { embed_code: embedCode, form: form } });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    // ==================== REVENUE TRACKING ROUTES ====================

    app.get('/api/marketing/revenue', auth, (req, res) => {
      try {
        const pageId = getPageId(req);
        const period = req.query.period || '30d';
        let dateFilter = '';
        if (period === '7d') dateFilter = " AND recorded_at >= datetime('now', '-7 days')";
        else if (period === '90d') dateFilter = " AND recorded_at >= datetime('now', '-90 days')";
        else if (period === '1y') dateFilter = " AND recorded_at >= datetime('now', '-1 year')";
        else dateFilter = " AND recorded_at >= datetime('now', '-30 days')";
        const whereClause = pageId ? `WHERE page_id = ?${dateFilter}` : `1=1${dateFilter}`;
        const params = pageId ? [pageId] : [];
        const totalRevenue = db.prepare(`SELECT COALESCE(SUM(amount), 0) as total, COUNT(*) as transactions FROM revenue_records ${whereClause}`).get(...params);
        const avgOrderValue = totalRevenue.transactions > 0 ? (totalRevenue.total / totalRevenue.transactions) : 0;
        res.json({ success: true, data: { total_revenue: totalRevenue.total, transactions: totalRevenue.transactions, avg_order_value: parseFloat(avgOrderValue.toFixed(2)), period } });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.get('/api/marketing/revenue/channels', auth, (req, res) => {
      try {
        const pageId = getPageId(req);
        const period = req.query.period || '30d';
        const days = period === '7d' ? 7 : period === '90d' ? 90 : period === '1y' ? 365 : 30;
        let query = `SELECT channel, COALESCE(SUM(amount), 0) as revenue, COUNT(*) as transactions FROM revenue_records WHERE recorded_at >= datetime('now', '-' || ? || ' days')`;
        const params = [days];
        if (pageId) { query += ' AND page_id = ?'; params.push(pageId); }
        query += ' GROUP BY channel ORDER BY revenue DESC';
        res.json({ success: true, data: db.prepare(query).all(...params) });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.get('/api/marketing/revenue/sources', auth, (req, res) => {
      try {
        const pageId = getPageId(req);
        const period = req.query.period || '30d';
        const days = period === '7d' ? 7 : period === '90d' ? 90 : period === '1y' ? 365 : 30;
        let query = `SELECT source, COALESCE(SUM(amount), 0) as revenue, COUNT(*) as transactions FROM revenue_records WHERE recorded_at >= datetime('now', '-' || ? || ' days')`;
        const params = [days];
        if (pageId) { query += ' AND page_id = ?'; params.push(pageId); }
        query += ' GROUP BY source ORDER BY revenue DESC';
        res.json({ success: true, data: db.prepare(query).all(...params) });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.get('/api/marketing/revenue/funnel', auth, (req, res) => {
      try {
        const pageId = getPageId(req);
        const days = parseInt(req.query.days) || 30;
        let params = [days];
        let whereExtra = '';
        if (pageId) { whereExtra = ' AND page_id = ?'; params.push(pageId); }

        const visitors = db.prepare(`SELECT COUNT(*) as count FROM tracking_link_clicks WHERE created_at >= datetime('now', '-' || ? || ' days')${whereExtra}`).get(...params).count;
        const leads = db.prepare(`SELECT COUNT(*) as count FROM form_submissions WHERE created_at >= datetime('now', '-' || ? || ' days')${whereExtra}`).get(...params).count;
        const bookings = db.prepare(`SELECT COUNT(*) as count FROM outreach_activities WHERE type = 'booking' AND created_at >= datetime('now', '-' || ? || ' days')${whereExtra}`).get(...params).count;
        const purchases = db.prepare(`SELECT COUNT(*) as count FROM revenue_records WHERE recorded_at >= datetime('now', '-' || ? || ' days')${whereExtra}`).get(...params).count;

        res.json({ success: true, data: { visitors, leads, bookings, purchases, period_days: days } });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    app.get('/api/marketing/revenue/overview', auth, (req, res) => {
      try {
        const pageId = getPageId(req);
        const days = parseInt(req.query.days) || 30;
        let params = [days];
        let whereExtra = '';
        if (pageId) { whereExtra = ' AND page_id = ?'; params.push(pageId); }

        const totalRev = db.prepare(`SELECT COALESCE(SUM(amount), 0) as total, COUNT(*) as count, COALESCE(SUM(cost), 0) as cost FROM revenue_records WHERE recorded_at >= datetime('now', '-' || ? || ' days')${whereExtra}`).get(...params);
        const arpu = totalRev.count > 0 ? (totalRev.total / totalRev.count) : 0;
        const leads = db.prepare(`SELECT COUNT(*) as count FROM form_submissions WHERE created_at >= datetime('now', '-' || ? || ' days')${whereExtra}`).get(...params).count;
        const cac = leads > 0 ? (totalRev.cost / leads) : 0;

        const now = new Date();
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
        const prevRev = db.prepare(`SELECT COALESCE(SUM(amount), 0) as total FROM revenue_records WHERE recorded_at >= ? AND recorded_at < datetime('now', '-' || ? || ' days')${whereExtra}`).get(thirtyDaysAgo, days, ...(pageId ? [pageId] : [])).total;
        const growth = prevRev > 0 ? parseFloat(((totalRev.total - prevRev) / prevRev * 100).toFixed(2)) : (totalRev.total > 0 ? 100 : 0);

        res.json({ success: true, data: { total_revenue: totalRev.total, transactions: totalRev.count, arpu: parseFloat(arpu.toFixed(2)), cac: parseFloat(cac.toFixed(2)), ltv: parseFloat((arpu * 3).toFixed(2)), total_cost: totalRev.cost, growth_percentage: growth, period_days: days } });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    // ==================== INDUSTRY MARKETING INTEGRATION ====================

    db.exec(`CREATE TABLE IF NOT EXISTS industry_marketing_config (
      id TEXT PRIMARY KEY,
      industry_key TEXT NOT NULL UNIQUE,
      preferred_channels TEXT DEFAULT '[]',
      messaging_templates TEXT DEFAULT '{}',
      campaign_categories TEXT DEFAULT '[]',
      compliance_rules TEXT DEFAULT '[]',
      incentive_types TEXT DEFAULT '[]',
      seasonality_config TEXT DEFAULT '{}',
      created_at TEXT DEFAULT (datetime('now'))
    )`);

    db.exec(`CREATE TABLE IF NOT EXISTS industry_marketing_segments (
      id TEXT PRIMARY KEY,
      industry_key TEXT NOT NULL,
      segment_name TEXT NOT NULL,
      filters TEXT DEFAULT '{}',
      contact_count INTEGER DEFAULT 0,
      last_campaign_at TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    )`);

    db.exec(`CREATE TABLE IF NOT EXISTS industry_marketing_templates (
      id TEXT PRIMARY KEY,
      industry_key TEXT NOT NULL,
      template_category TEXT NOT NULL,
      template_name TEXT NOT NULL,
      subject TEXT DEFAULT '',
      body TEXT DEFAULT '',
      variables TEXT DEFAULT '[]',
      channel TEXT DEFAULT 'email',
      compliance_checked INTEGER DEFAULT 0,
      active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    )`);

    db.exec(`CREATE TABLE IF NOT EXISTS industry_marketing_automations (
      id TEXT PRIMARY KEY,
      industry_key TEXT NOT NULL,
      automation_name TEXT NOT NULL,
      trigger_type TEXT NOT NULL,
      trigger_conditions TEXT DEFAULT '{}',
      actions TEXT DEFAULT '[]',
      active INTEGER DEFAULT 1,
      run_count INTEGER DEFAULT 0,
      last_run_at TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    )`);

    function getDefaultIndustryMarketingConfig(industryKey) {
      const configs = {
        ecommerce_retail: {
          preferred_channels: ['whatsapp','sms','email','push'],
          campaign_categories: ['flash_sale','festival','bundle','winback','new_arrival'],
          messaging_templates: { flash_sale: 'Limited time! {product} at {discount}% off. Shop now! {link}', winback: 'We miss you! Here\'s {discount}% off your next order.' },
          incentive_types: ['percentage_discount','flat_discount','free_shipping','cashback','bundle_deal']
        },
        real_estate: {
          preferred_channels: ['whatsapp','email','sms','call'],
          campaign_categories: ['new_launch','price_drop','site_visit','festive_offer','possession_update'],
          messaging_templates: { new_launch: 'New project launch in {location}! Starting at {price}. Book a site visit: {link}', possession_update: 'Your {project} is now ready for possession!' },
          incentive_types: ['booking_bonus','discount_on_advance','free_parking','club_membership','festive_cashback']
        },
        education_edtech: {
          preferred_channels: ['whatsapp','email','sms','call'],
          campaign_categories: ['free_demo','scholarship','placement_drive','new_course','webinar'],
          messaging_templates: { free_demo: 'Join a FREE demo class for {course}! Limited seats. Register: {link}', scholarship: 'Scholarship worth {amount} available for {course}. Apply now!' },
          incentive_types: ['free_demo','scholarship','discounted_installment','early_bird','referral_bonus']
        },
        healthcare_pharma: {
          preferred_channels: ['whatsapp','sms','email'],
          campaign_categories: ['health_checkup','vaccination_camp','free_consultation','health_package','awareness'],
          messaging_templates: { health_checkup: 'Book your {package} health checkup at {discount}% off. Call {phone} to book.', vaccination_camp: 'Vaccination camp on {date} at {location}. Free registration. Book now!' },
          incentive_types: ['discounted_health_package','free_consultation','free_checkup','loyalty_points']
        },
        hospitality_hotels: {
          preferred_channels: ['email','whatsapp','sms','push'],
          campaign_categories: ['seasonal_offer','weekend_package','honeymoon','corporate','festive'],
          messaging_templates: { seasonal_offer: 'Escape to {destination}! {discount}% off on your {package} stay. Book now: {link}', weekend_package: 'Weekend getaway starts at {price}. Includes breakfast & spa!' },
          incentive_types: ['discount_on_stay','free_upgrade','free_breakfast','spa_credit','late_checkout']
        },
        automotive: {
          preferred_channels: ['whatsapp','sms','email','call'],
          campaign_categories: ['new_launch','festive_offer','test_drive','service_campaign','exchange'],
          messaging_templates: { new_launch: 'Introducing {model}! Book test drive. {link}', exchange: 'Exchange your old vehicle for {model}. Get up to {amount} exchange bonus.' },
          incentive_types: ['exchange_bonus','free_service','discount_on_accessories','low_interest_emi','extended_warranty']
        },
        insurance: {
          preferred_channels: ['whatsapp','email','sms','call'],
          campaign_categories: ['new_policy','renewal_reminder','claim_update','add_on_offer','health_checkup'],
          messaging_templates: { renewal_reminder: 'Your {policy_type} policy renews in {days} days. Renew now for {discount}% discount.', new_policy: 'Protect what matters. {coverage} at just {premium}/month.' },
          incentive_types: ['discount_on_renewal','no_claim_bonus','add_on_free','cashback','health_checkup']
        },
        ngo_social: {
          preferred_channels: ['email','whatsapp','sms'],
          campaign_categories: ['donation_drive','awareness','event','monthly_giving','csr_partnership'],
          messaging_templates: { donation_drive: 'Help us reach {target}! Every {amount} feeds a child for a week. Donate: {link}', event: 'Join us for {event_name} on {date}. Register now!' },
          incentive_types: ['tax_benefit','corporate_matching','gift_cards','volunteer_certificate','impact_report']
        },
        banking_fintech: {
          preferred_channels: ['sms','email','whatsapp','push'],
          campaign_categories: ['new_account','credit_card','loan_offer','fd_rates','festive'],
          messaging_templates: { new_account: 'Open a {account_type} in 5 mins! Get {benefit}. Download app: {link}', loan_offer: 'Personal loan at {rate}% p.a. Pre-approved limit up to {amount}.' },
          incentive_types: ['cashback','fee_waiver','higher_interest','loyalty_points','free_life_insurance']
        }
      };
      return configs[industryKey] || {
        preferred_channels: ['email','whatsapp','sms'],
        campaign_categories: ['promotion','announcement','seasonal','winback'],
        messaging_templates: { promotion: 'Check out our latest offers! {link}', seasonal: 'Special {season} deals just for you!' },
        incentive_types: ['discount','free_shipping','early_access']
      };
    }

    // ==================== INDUSTRY MARKETING CONFIG ROUTES ====================

    registerRoute('get', '/api/marketing/industries/:key/config', requireAuth, (req, res) => {
      try {
        const { key } = req.params;
        const config = db.prepare('SELECT * FROM industry_marketing_config WHERE industry_key = ?').get(key);
        if (config) return json(res, config);
        const defaults = getDefaultIndustryMarketingConfig(key);
        json(res, { industry_key: key, ...defaults, is_default: true });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    registerRoute('put', '/api/marketing/industries/:key/config', requireAuth, (req, res) => {
      try {
        const { key } = req.params;
        const { preferred_channels, messaging_templates, campaign_categories, compliance_rules, incentive_types, seasonality_config } = req.body;
        const existing = db.prepare('SELECT * FROM industry_marketing_config WHERE industry_key = ?').get(key);
        if (existing) {
          db.prepare('UPDATE industry_marketing_config SET preferred_channels = ?, messaging_templates = ?, campaign_categories = ?, compliance_rules = ?, incentive_types = ?, seasonality_config = ? WHERE industry_key = ?')
            .run(JSON.stringify(preferred_channels || []), JSON.stringify(messaging_templates || {}), JSON.stringify(campaign_categories || []), JSON.stringify(compliance_rules || []), JSON.stringify(incentive_types || []), JSON.stringify(seasonality_config || {}), key);
        } else {
          const id = uuidv4();
          db.prepare('INSERT INTO industry_marketing_config (id, industry_key, preferred_channels, messaging_templates, campaign_categories, compliance_rules, incentive_types, seasonality_config) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
            .run(id, key, JSON.stringify(preferred_channels || []), JSON.stringify(messaging_templates || {}), JSON.stringify(campaign_categories || []), JSON.stringify(compliance_rules || []), JSON.stringify(incentive_types || []), JSON.stringify(seasonality_config || {}));
        }
        json(res, { success: true });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    // ==================== INDUSTRY SEGMENT ROUTES ====================

    registerRoute('post', '/api/marketing/industries/:key/segments', requireAuth, (req, res) => {
      try {
        const { key } = req.params;
        const { segment_name, filters } = req.body;
        const id = uuidv4();
        db.prepare('INSERT INTO industry_marketing_segments (id, industry_key, segment_name, filters) VALUES (?, ?, ?, ?)').run(id, key, segment_name, JSON.stringify(filters || {}));
        json(res, { id });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    registerRoute('get', '/api/marketing/industries/:key/segments', requireAuth, (req, res) => {
      try {
        const { key } = req.params;
        const segments = db.prepare('SELECT * FROM industry_marketing_segments WHERE industry_key = ? ORDER BY created_at DESC').all(key);
        json(res, segments);
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    registerRoute('put', '/api/marketing/segments/:id', requireAuth, (req, res) => {
      try {
        const { id } = req.params;
        const { segment_name, filters } = req.body;
        db.prepare('UPDATE industry_marketing_segments SET segment_name = ?, filters = ? WHERE id = ?').run(segment_name, JSON.stringify(filters || {}), id);
        json(res, { success: true });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    registerRoute('delete', '/api/marketing/segments/:id', requireAuth, (req, res) => {
      try {
        db.prepare('DELETE FROM industry_marketing_segments WHERE id = ?').run(req.params.id);
        json(res, { success: true });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    // ==================== INDUSTRY TEMPLATE ROUTES ====================

    registerRoute('post', '/api/marketing/industries/:key/templates', requireAuth, (req, res) => {
      try {
        const { key } = req.params;
        const { template_category, template_name, subject, body, variables, channel } = req.body;
        const id = uuidv4();
        db.prepare('INSERT INTO industry_marketing_templates (id, industry_key, template_category, template_name, subject, body, variables, channel) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
          .run(id, key, template_category, template_name, subject || '', body || '', JSON.stringify(variables || []), channel || 'email');
        json(res, { id });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    registerRoute('get', '/api/marketing/industries/:key/templates', requireAuth, (req, res) => {
      try {
        const { key } = req.params;
        const category = req.query.category;
        let query = 'SELECT * FROM industry_marketing_templates WHERE industry_key = ?';
        const params = [key];
        if (category) { query += ' AND template_category = ?'; params.push(category); }
        query += ' ORDER BY created_at DESC';
        json(res, db.prepare(query).all(...params));
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    registerRoute('put', '/api/marketing/templates/:id', requireAuth, (req, res) => {
      try {
        const { id } = req.params;
        const { template_category, template_name, subject, body, variables, channel, active, compliance_checked } = req.body;
        db.prepare('UPDATE industry_marketing_templates SET template_category = ?, template_name = ?, subject = ?, body = ?, variables = ?, channel = ?, active = ?, compliance_checked = ? WHERE id = ?')
          .run(template_category, template_name, subject, body, JSON.stringify(variables || []), channel, active ?? 1, compliance_checked ?? 0, id);
        json(res, { success: true });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    registerRoute('delete', '/api/marketing/templates/:id', requireAuth, (req, res) => {
      try {
        db.prepare('DELETE FROM industry_marketing_templates WHERE id = ?').run(req.params.id);
        json(res, { success: true });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    // ==================== INDUSTRY AUTOMATION ROUTES ====================

    registerRoute('post', '/api/marketing/industries/:key/automations', requireAuth, (req, res) => {
      try {
        const { key } = req.params;
        const { automation_name, trigger_type, trigger_conditions, actions } = req.body;
        const id = uuidv4();
        db.prepare('INSERT INTO industry_marketing_automations (id, industry_key, automation_name, trigger_type, trigger_conditions, actions) VALUES (?, ?, ?, ?, ?, ?)')
          .run(id, key, automation_name, trigger_type, JSON.stringify(trigger_conditions || {}), JSON.stringify(actions || []));
        json(res, { id });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    registerRoute('get', '/api/marketing/industries/:key/automations', requireAuth, (req, res) => {
      try {
        const { key } = req.params;
        const automations = db.prepare('SELECT * FROM industry_marketing_automations WHERE industry_key = ? ORDER BY created_at DESC').all(key);
        json(res, automations);
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    registerRoute('put', '/api/marketing/automations/:id', requireAuth, (req, res) => {
      try {
        const { id } = req.params;
        const { automation_name, trigger_type, trigger_conditions, actions, active } = req.body;
        db.prepare('UPDATE industry_marketing_automations SET automation_name = ?, trigger_type = ?, trigger_conditions = ?, actions = ?, active = ? WHERE id = ?')
          .run(automation_name, trigger_type, JSON.stringify(trigger_conditions || {}), JSON.stringify(actions || []), active ?? 1, id);
        json(res, { success: true });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    registerRoute('put', '/api/marketing/automations/:id/toggle', requireAuth, (req, res) => {
      try {
        const automation = db.prepare('SELECT * FROM industry_marketing_automations WHERE id = ?').get(req.params.id);
        if (!automation) return res.status(404).json({ success: false, error: 'Automation not found' });
        const newState = automation.active ? 0 : 1;
        db.prepare('UPDATE industry_marketing_automations SET active = ? WHERE id = ?').run(newState, req.params.id);
        json(res, { success: true, active: !!newState });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

    registerRoute('delete', '/api/marketing/automations/:id', requireAuth, (req, res) => {
      try {
        db.prepare('DELETE FROM industry_marketing_automations WHERE id = ?').run(req.params.id);
        json(res, { success: true });
      } catch (err) {
        res.status(500).json({ success: false, error: err.message });
      }
    });

  }
};