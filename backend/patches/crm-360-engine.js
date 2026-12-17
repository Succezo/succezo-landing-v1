// ============================================================
//  BOOKME-LANDING BACKEND - CRM 360 ENGINE
//  Unified CRM with dedup, 360 view, lead scoring, CLV, churn
// ============================================================

function schema() {
  return `
-- 1. Unified Contacts
CREATE TABLE IF NOT EXISTS crm_contacts_unified (
  id                  TEXT PRIMARY KEY,
  page_id             TEXT DEFAULT '',
  industry_key        TEXT DEFAULT '',
  primary_email       TEXT DEFAULT '',
  primary_phone       TEXT DEFAULT '',
  first_name          TEXT DEFAULT '',
  last_name           TEXT DEFAULT '',
  full_name           TEXT DEFAULT '',
  display_name        TEXT DEFAULT '',
  gender              TEXT DEFAULT '',
  date_of_birth       TEXT,
  age                 INTEGER DEFAULT 0,
  avatar_url          TEXT DEFAULT '',
  company_id          TEXT,
  company_name        TEXT DEFAULT '',
  job_title           TEXT DEFAULT '',
  industry            TEXT DEFAULT '',
  city                TEXT DEFAULT '',
  state               TEXT DEFAULT '',
  country             TEXT DEFAULT 'IN',
  pincode             TEXT DEFAULT '',
  timezone            TEXT DEFAULT 'Asia/Kolkata',
  language            TEXT DEFAULT 'en',
  source              TEXT DEFAULT 'manual',
  source_id           TEXT DEFAULT '',
  source_platform     TEXT DEFAULT '',
  lifecycle_stage     TEXT DEFAULT 'subscriber',
  lead_status         TEXT DEFAULT 'new',
  customer_status     TEXT DEFAULT 'prospect',
  tags                TEXT DEFAULT '[]',
  segments            TEXT DEFAULT '[]',
  lead_score          INTEGER DEFAULT 0,
  engagement_score    INTEGER DEFAULT 0,
  fit_score           INTEGER DEFAULT 0,
  lifetime_value      REAL DEFAULT 0,
  predicted_value     REAL DEFAULT 0,
  churn_risk          INTEGER DEFAULT 0,
  health_score        INTEGER DEFAULT 0,
  total_orders        INTEGER DEFAULT 0,
  total_revenue       REAL DEFAULT 0,
  total_bookings      INTEGER DEFAULT 0,
  total_interactions  INTEGER DEFAULT 0,
  first_seen_at       TEXT,
  last_seen_at        TEXT,
  last_contacted_at   TEXT,
  preferred_channel   TEXT DEFAULT 'email',
  preferred_time      TEXT DEFAULT '10:00',
  do_not_contact      INTEGER DEFAULT 0,
  custom_fields       TEXT DEFAULT '{}',
  ai_insights         TEXT DEFAULT '{}',
  industry_metadata   TEXT DEFAULT '{}',
  social_profiles     TEXT DEFAULT '{}',
  addresses           TEXT DEFAULT '[]',
  created_at          TEXT DEFAULT (datetime('now')),
  updated_at          TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS crm_contact_identifiers (
  id                 TEXT PRIMARY KEY,
  contact_id         TEXT NOT NULL,
  identifier_type    TEXT NOT NULL,
  identifier_value   TEXT NOT NULL,
  identifier_hash    TEXT,
  is_verified        INTEGER DEFAULT 0,
  is_primary         INTEGER DEFAULT 0,
  source             TEXT DEFAULT '',
  first_seen_at      TEXT DEFAULT (datetime('now')),
  last_used_at       TEXT,
  FOREIGN KEY (contact_id) REFERENCES crm_contacts_unified(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS crm_dedup_candidates (
  id                  TEXT PRIMARY KEY,
  primary_contact_id  TEXT NOT NULL,
  duplicate_contact_id TEXT NOT NULL,
  match_type          TEXT NOT NULL,
  match_score         REAL DEFAULT 0,
  matched_fields      TEXT DEFAULT '[]',
  auto_merged         INTEGER DEFAULT 0,
  manual_review_required INTEGER DEFAULT 0,
  status              TEXT DEFAULT 'pending',
  reviewed_by         TEXT,
  reviewed_at         TEXT,
  merged_at           TEXT,
  industry_key        TEXT DEFAULT '',
  created_at          TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS crm_journey_events (
  id                  TEXT PRIMARY KEY,
  contact_id          TEXT NOT NULL,
  event_type          TEXT NOT NULL,
  event_category      TEXT DEFAULT '',
  event_source        TEXT DEFAULT '',
  event_data          TEXT DEFAULT '{}',
  page_url            TEXT DEFAULT '',
  referrer            TEXT DEFAULT '',
  device_type         TEXT DEFAULT '',
  campaign_id         TEXT,
  value               REAL DEFAULT 0,
  score_change        INTEGER DEFAULT 0,
  industry_key        TEXT DEFAULT '',
  created_at          TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS crm_lead_scores (
  id                  TEXT PRIMARY KEY,
  contact_id          TEXT NOT NULL,
  score_type          TEXT NOT NULL,
  score               INTEGER DEFAULT 0,
  previous_score      INTEGER DEFAULT 0,
  factors             TEXT DEFAULT '[]',
  calculated_at       TEXT DEFAULT (datetime('now')),
  expires_at          TEXT
);

CREATE TABLE IF NOT EXISTS crm_segments (
  id                  TEXT PRIMARY KEY,
  page_id             TEXT,
  segment_name        TEXT NOT NULL,
  segment_type        TEXT DEFAULT 'dynamic',
  description         TEXT DEFAULT '',
  rules               TEXT DEFAULT '[]',
  contact_count       INTEGER DEFAULT 0,
  industry_key        TEXT DEFAULT '',
  auto_update         INTEGER DEFAULT 1,
  last_computed_at    TEXT,
  created_at          TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS crm_segment_memberships (
  id                  TEXT PRIMARY KEY,
  segment_id          TEXT NOT NULL,
  contact_id          TEXT NOT NULL,
  added_at            TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (segment_id) REFERENCES crm_segments(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS crm_lifecycle_stages (
  id                  TEXT PRIMARY KEY,
  contact_id          TEXT NOT NULL,
  from_stage          TEXT DEFAULT '',
  to_stage            TEXT NOT NULL,
  reason              TEXT DEFAULT '',
  changed_by          TEXT,
  changed_at          TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS crm_clv_predictions (
  id                       TEXT PRIMARY KEY,
  contact_id               TEXT NOT NULL,
  predicted_clv            REAL DEFAULT 0,
  confidence               REAL DEFAULT 0,
  prediction_period_months INTEGER DEFAULT 12,
  factors                  TEXT DEFAULT '{}',
  predicted_at             TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS crm_churn_predictions (
  id                    TEXT PRIMARY KEY,
  contact_id            TEXT NOT NULL,
  churn_risk            INTEGER DEFAULT 0,
  risk_level            TEXT DEFAULT 'low',
  last_active_at        TEXT,
  factors               TEXT DEFAULT '[]',
  recommended_action    TEXT DEFAULT '',
  intervention_sent     INTEGER DEFAULT 0,
  predicted_at          TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS crm_data_sources (
  id               TEXT PRIMARY KEY,
  source_name      TEXT NOT NULL,
  source_type      TEXT NOT NULL,
  total_contacts   INTEGER DEFAULT 0,
  total_merged     INTEGER DEFAULT 0,
  last_sync_at     TEXT,
  sync_status      TEXT DEFAULT 'active',
  sync_config      TEXT DEFAULT '{}',
  created_at       TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS crm_data_mappings (
  id               TEXT PRIMARY KEY,
  source_id        TEXT NOT NULL,
  source_field     TEXT NOT NULL,
  canonical_field  TEXT NOT NULL,
  transform_rule   TEXT DEFAULT '',
  is_required      INTEGER DEFAULT 0,
  industry_key     TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS crm_360_audit (
  id               TEXT PRIMARY KEY,
  contact_id       TEXT NOT NULL,
  action           TEXT NOT NULL,
  changes          TEXT DEFAULT '{}',
  performed_by     TEXT,
  performed_at     TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS crm_ai_insights (
  id                TEXT PRIMARY KEY,
  contact_id        TEXT NOT NULL,
  insight_type      TEXT NOT NULL,
  insight_text      TEXT NOT NULL,
  confidence        REAL DEFAULT 0,
  recommended_actions TEXT DEFAULT '[]',
  applied           INTEGER DEFAULT 0,
  applied_at        TEXT,
  dismissed         INTEGER DEFAULT 0,
  dismissed_at      TEXT,
  expires_at        TEXT,
  created_at        TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_crm_contact_email ON crm_contacts_unified(primary_email);
CREATE INDEX IF NOT EXISTS idx_crm_contact_phone ON crm_contacts_unified(primary_phone);
CREATE INDEX IF NOT EXISTS idx_crm_contact_page ON crm_contacts_unified(page_id);
CREATE INDEX IF NOT EXISTS idx_crm_contact_industry ON crm_contacts_unified(industry_key);
CREATE INDEX IF NOT EXISTS idx_crm_ident_contact ON crm_contact_identifiers(contact_id);
CREATE INDEX IF NOT EXISTS idx_crm_ident_value ON crm_contact_identifiers(identifier_value);
CREATE INDEX IF NOT EXISTS idx_crm_journey_contact ON crm_journey_events(contact_id);
CREATE INDEX IF NOT EXISTS idx_crm_dedup_status ON crm_dedup_candidates(status);
CREATE INDEX IF NOT EXISTS idx_crm_insight_contact ON crm_ai_insights(contact_id);
CREATE INDEX IF NOT EXISTS idx_crm_insight_type ON crm_ai_insights(insight_type);
`;
}

function seed(db) {
  const sources = [
    { id: 'src-website', name: 'Website Forms', type: 'website_form' },
    { id: 'src-whatsapp', name: 'WhatsApp', type: 'whatsapp' },
    { id: 'src-instagram', name: 'Instagram DMs', type: 'instagram_dm' },
    { id: 'src-email', name: 'Email Signup', type: 'email_signup' },
    { id: 'src-manual', name: 'Manual Entry', type: 'manual' },
    { id: 'src-ecommerce', name: 'E-Commerce', type: 'ecommerce' },
    { id: 'src-booking', name: 'Booking System', type: 'booking' },
    { id: 'src-payment', name: 'Payment Gateway', type: 'payment' },
    { id: 'src-referral', name: 'Referral Program', type: 'referral' },
  ];

  const insertSource = db.prepare(
    'INSERT OR IGNORE INTO crm_data_sources (id, source_name, source_type, sync_status) VALUES (?,?,?,?)'
  );
  for (const src of sources) {
    insertSource.run(src.id, src.name, src.type, 'active');
  }

  const mappings = [
    ['src-website', 'email', 'primary_email', '', 1],
    ['src-website', 'name', 'full_name', 'concat(first_name,last_name)', 0],
    ['src-website', 'phone', 'primary_phone', '', 0],
    ['src-whatsapp', 'wa_number', 'primary_phone', 'normalize', 1],
    ['src-whatsapp', 'wa_name', 'display_name', '', 0],
    ['src-instagram', 'ig_username', 'social_profiles.instagram', '', 0],
    ['src-instagram', 'ig_name', 'display_name', '', 0],
    ['src-email', 'email', 'primary_email', 'lowercase', 1],
    ['src-ecommerce', 'customer_email', 'primary_email', '', 1],
    ['src-ecommerce', 'total_orders', 'total_orders', 'sum', 0],
    ['src-ecommerce', 'total_revenue', 'total_revenue', 'sum', 0],
    ['src-booking', 'booking_email', 'primary_email', '', 1],
    ['src-booking', 'total_bookings', 'total_bookings', 'count', 0],
    ['src-payment', 'payer_email', 'primary_email', '', 1],
    ['src-payment', 'lifetime_value', 'lifetime_value', 'sum', 0],
  ];

  const insertMapping = db.prepare(
    'INSERT OR IGNORE INTO crm_data_mappings (source_id, source_field, canonical_field, transform_rule, is_required) VALUES (?,?,?,?,?)'
  );
  for (const m of mappings) {
    insertMapping.run(m[0], m[1], m[2], m[3], m[4]);
  }
}

// ============================================================
//  HELPER FUNCTIONS
// ============================================================

function normalizePhone(phone) {
  if (!phone) return '';
  let p = String(phone).replace(/[^0-9+]/g, '');
  if (p.startsWith('+91')) p = p.slice(3);
  else if (p.startsWith('91') && p.length === 12) p = p.slice(2);
  else if (p.startsWith('0')) p = p.slice(1);
  if (p.length === 10) p = '+91' + p;
  return p;
}

function normalizeEmail(email) {
  if (!email) return '';
  return String(email).toLowerCase().trim();
}

function hashIdentifier(type, value) {
  const crypto = require("crypto");
  const normalized = type === 'phone' ? normalizePhone(value) : normalizeEmail(value);
  return crypto.createHash('sha256').update(type + ':' + normalized).digest('hex').slice(0, 32);
}

function calculateSimilarity(str1, str2) {
  if (!str1 || !str2) return 0;
  const s1 = String(str1).toLowerCase().trim();
  const s2 = String(str2).toLowerCase().trim();
  if (s1 === s2) return 1;
  if (s1.includes(s2) || s2.includes(s1)) return 0.8;
  const words1 = s1.split(/\s+/);
  const words2 = s2.split(/\s+/);
  let matches = 0;
  for (const w1 of words1) {
    for (const w2 of words2) {
      if (w1 === w2) matches++;
      else if (w1.length > 3 && w2.length > 3 && (w1.includes(w2) || w2.includes(w1))) matches += 0.5;
    }
  }
  const maxLen = Math.max(words1.length, words2.length);
  return maxLen > 0 ? matches / maxLen : 0;
}

function parseJsonField(val, fallback) {
  if (!val) return JSON.parse(fallback);
  try { return JSON.parse(val); } catch { return JSON.parse(fallback); }
}

function json(val) { return JSON.stringify(val); }

function nowISO() { return new Date().toISOString(); }

function generateId(prefix) { return prefix + '-' + require("crypto").randomUUID().slice(0, 8); }

function findDuplicates(contact, existingContacts) {
  const candidates = [];
  for (const ec of existingContacts) {
    if (ec.id === contact.id) continue;
    let matchScore = 0;
    const matchedFields = [];
    const email1 = normalizeEmail(contact.primary_email);
    const email2 = normalizeEmail(ec.primary_email);
    const phone1 = normalizePhone(contact.primary_phone);
    const phone2 = normalizePhone(ec.primary_phone);
    if (email1 && email2 && email1 === email2) {
      matchScore += 0.9; matchedFields.push('email');
    }
    if (phone1 && phone2 && phone1 === phone2) {
      matchScore += 0.9; matchedFields.push('phone');
    }
    const nameSim = calculateSimilarity(contact.full_name, ec.full_name);
    if (nameSim > 0.7) { matchScore += nameSim * 0.3; matchedFields.push('name'); }
    if (contact.company_name && ec.company_name && contact.company_name === ec.company_name) {
      matchScore += 0.1; matchedFields.push('company');
    }
    if (matchScore >= 0.5) {
      candidates.push({
        contact_id: ec.id,
        match_score: Math.min(matchScore, 1),
        matched_fields: matchedFields,
        match_type: matchedFields.includes('email') ? 'exact_email' :
                    matchedFields.includes('phone') ? 'exact_phone' : 'composite'
      });
    }
  }
  return candidates.sort((a, b) => b.match_score - a.match_score);
}

function autoMergeDuplicates(primaryId, duplicateIds, db, U) {
  const primary = db.prepare('SELECT * FROM crm_contacts_unified WHERE id = ?').get(primaryId);
  if (!primary) return { error: 'Primary contact not found' };
  let merged = 0;
  for (const dupId of duplicateIds) {
    const dup = db.prepare('SELECT * FROM crm_contacts_unified WHERE id = ?').get(dupId);
    if (!dup) continue;
    const updateFields = ['primary_email','primary_phone','company_name','job_title','total_orders','total_revenue','total_bookings','total_interactions'];
    const updates = {};
    for (const f of updateFields) {
      if (!primary[f] && dup[f]) updates[f] = dup[f];
    }
    if (Object.keys(updates).length > 0) {
      const setStr = Object.keys(updates).map(k => k + ' = ?').join(', ');
      db.prepare('UPDATE crm_contacts_unified SET ' + setStr + ', updated_at = ? WHERE id = ?')
        .run(...Object.values(updates), nowISO(), primaryId);
    }
    const tags = parseJsonField(primary.tags, '[]').concat(parseJsonField(dup.tags, '[]'));
    const segs = parseJsonField(primary.segments, '[]').concat(parseJsonField(dup.segments, '[]'));
    db.prepare('UPDATE crm_contacts_unified SET tags = ?, segments = ?, updated_at = ? WHERE id = ?')
      .run(json([...new Set(tags)]), json([...new Set(segs)]), nowISO(), primaryId);
    db.prepare('DELETE FROM crm_contacts_unified WHERE id = ?').run(dupId);
    db.prepare('DELETE FROM crm_contact_identifiers WHERE contact_id = ?').run(dupId);
    db.prepare('UPDATE crm_dedup_candidates SET status = ?, merged_at = ? WHERE duplicate_contact_id = ?')
      .run('merged', nowISO(), dupId);
    db.prepare('UPDATE crm_journey_events SET contact_id = ? WHERE contact_id = ?').run(primaryId, dupId);
    merged++;
  }
  return { merged, remaining: db.prepare('SELECT COUNT(*) as c FROM crm_contacts_unified').get().c };
}

function calculateLeadScore(contactData, journeyData) {
  let score = 0;
  const factors = [];
  if (contactData.total_orders > 0) { score += 20; factors.push({factor:'has_orders', weight:20, value:contactData.total_orders}); }
  if (contactData.total_revenue > 0) { score += Math.min(25, Math.log(contactData.total_revenue + 1) * 3); factors.push({factor:'revenue', weight:25, value:contactData.total_revenue}); }
  if (contactData.total_bookings > 0) { score += 15; factors.push({factor:'has_bookings', weight:15}); }
  if (contactData.total_interactions > 0) { score += Math.min(15, contactData.total_interactions); factors.push({factor:'interactions', weight:15, value:contactData.total_interactions}); }
  const daysSinceContact = contactData.last_contacted_at ? (Date.now() - new Date(contactData.last_contacted_at).getTime()) / 86400000 : 999;
  if (daysSinceContact < 7) { score += 10; factors.push({factor:'recent_contact', weight:10}); }
  else if (daysSinceContact < 30) { score += 5; factors.push({factor:'moderate_contact', weight:5}); }
  if (contactData.lifecycle_stage === 'customer') score += 10;
  else if (contactData.lifecycle_stage === 'prospect') score += 5;
  if (contactData.lead_status === 'qualified') score += 10;
  else if (contactData.lead_status === 'hot') score += 15;
  if (contactData.company_name) score += 5;
  if (contactData.job_title && ['ceo','cto','cfo','director','head','vp','president'].includes(contactData.job_title.toLowerCase())) score += 10;
  const eventCount = journeyData.filter(e => ['form_submit','booking_made','purchase','email_click'].includes(e.event_type)).length;
  score += Math.min(10, eventCount * 2);
  return { score: Math.min(100, Math.round(score)), factors };
}

function predictCLV(contactData, orderHistory) {
  let predictedCLV = 0;
  const factors = {};
  if (contactData.total_orders > 0) {
    const avgOrderValue = contactData.total_revenue / contactData.total_orders;
    const purchaseFrequency = contactData.total_orders / 12;
    factors.avg_order_value = avgOrderValue;
    factors.purchase_frequency = purchaseFrequency;
    predictedCLV = avgOrderValue * purchaseFrequency * 12;
  }
  const engagementBonus = (contactData.engagement_score / 100) * predictedCLV * 0.5;
  predictedCLV += engagementBonus;
  const confidence = contactData.total_orders > 5 ? 0.9 :
                     contactData.total_orders > 2 ? 0.7 : 0.4;
  return { predicted_clv: Math.round(predictedCLV * 100) / 100, confidence, factors };
}

function predictChurnRisk(contactData, activityData) {
  let riskScore = 0;
  const factors = [];
  const daysSinceActivity = contactData.last_seen_at ? (Date.now() - new Date(contactData.last_seen_at).getTime()) / 86400000 : 999;
  if (daysSinceActivity > 90) { riskScore += 40; factors.push({factor:'inactive_90plus', weight:40}); }
  else if (daysSinceActivity > 30) { riskScore += 20; factors.push({factor:'inactive_30plus', weight:20}); }
  else if (daysSinceActivity > 14) { riskScore += 10; factors.push({factor:'inactive_14plus', weight:10}); }
  if (contactData.engagement_score < 20) { riskScore += 25; factors.push({factor:'low_engagement', weight:25}); }
  if (contactData.total_orders === 0) { riskScore += 10; factors.push({factor:'no_purchases', weight:10}); }
  const recentNegative = activityData.filter(e => ['refund','review','social_unfollow'].includes(e.event_type)).length;
  if (recentNegative > 0) { riskScore += 15; factors.push({factor:'negative_signals', weight:15}); }
  riskScore = Math.min(100, riskScore);
  const riskLevel = riskScore < 25 ? 'low' : riskScore < 50 ? 'medium' : riskScore < 75 ? 'high' : 'critical';
  return { churn_risk: riskScore, risk_level: riskLevel, factors, last_active_at: contactData.last_seen_at };
}

function generateContactInsights(contactId, db) {
  const contact = db.prepare('SELECT * FROM crm_contacts_unified WHERE id = ?').get(contactId);
  if (!contact) return [];
  const insights = [];
  if (contact.lead_score >= 80) {
    insights.push({
      insight_type: 'hot_lead',
      insight_text: `${contact.display_name || contact.full_name} is a hot lead with score ${contact.lead_score}. Immediate follow-up recommended.`,
      confidence: 0.9,
      recommended_actions: ['schedule_call', 'send_personalized_offer', 'prioritize_in_pipeline']
    });
  }
  if (contact.churn_risk >= 70) {
    insights.push({
      insight_type: 'churn_warning',
      insight_text: `${contact.display_name || contact.full_name} has high churn risk (${contact.churn_risk}%). Last seen ${contact.last_seen_at || 'unknown'}.`,
      confidence: 0.85,
      recommended_actions: ['send_winback_campaign', 'offer_discount', 'personal_outreach']
    });
  }
  if (contact.lifetime_value > 10000 && contact.lifecycle_stage === 'customer') {
    insights.push({
      insight_type: 'upsell_opportunity',
      insight_text: `High-value customer (LTV: ${contact.lifetime_value}). Upsell opportunity detected.`,
      confidence: 0.8,
      recommended_actions: ['recommend_premium', 'cross_sell', 'loyalty_program']
    });
  }
  if (contact.engagement_score < 20 && contact.lifecycle_stage !== 'dormant') {
    insights.push({
      insight_type: 'engagement_drop',
      insight_text: `Engagement has dropped for ${contact.display_name || contact.full_name}. Re-engagement campaign recommended.`,
      confidence: 0.75,
      recommended_actions: ['re_engagement_email', 'push_notification', 'sms_campaign']
    });
  }
  if (contact.total_orders === 0 && contact.first_seen_at) {
    const daysSinceFirst = (Date.now() - new Date(contact.first_seen_at).getTime()) / 86400000;
    if (daysSinceFirst > 7) {
      insights.push({
        insight_type: 'dormant_reactivation',
        insight_text: `Contact has been in system for ${Math.round(daysSinceFirst)} days without any purchase.`,
        confidence: 0.7,
        recommended_actions: ['welcome_series', 'special_offer', 'demo_invite']
      });
    }
  }
  return insights;
}

function mergeJourneyEvents(contactId, db) {
  const events = db.prepare('SELECT * FROM crm_journey_events WHERE contact_id = ? ORDER BY created_at').all(contactId);
  const merged = [];
  const seen = new Set();
  for (const evt of events) {
    const key = evt.event_type + '|' + (evt.event_source || '') + '|' + (evt.page_url || '');
    if (!seen.has(key)) { seen.add(key); merged.push(evt); }
  }
  let deleted = events.length - merged.length;
  if (deleted > 0) {
    const keepIds = merged.map(e => e.id);
    if (keepIds.length > 0) {
      db.prepare('DELETE FROM crm_journey_events WHERE contact_id = ? AND id NOT IN (' + keepIds.map(() => '?').join(',') + ')')
        .run(contactId, ...keepIds);
    } else {
      db.prepare('DELETE FROM crm_journey_events WHERE contact_id = ?').run(contactId);
    }
  }
  return { total: events.length, deduped: deleted, remaining: merged.length };
}

const INDUSTRY_LIFECYCLE = {
  ecommerce_retail: ['visitor', 'lead', 'prospect', 'first_purchase', 'repeat_buyer', 'loyal_customer', 'advocate', 'dormant'],
  healthcare_pharma: ['visitor', 'inquiry', 'patient', 'active_patient', 'chronic_patient', 'inactive', 'lapsed'],
  real_estate: ['visitor', 'inquiry', 'qualified', 'site_visit', 'negotiation', 'booked', 'handover', 'owner', 'referral'],
  education_edtech: ['visitor', 'lead', 'demo_attended', 'enrolled', 'learning', 'active', 'completed', 'placed', 'alumni'],
  hospitality_hotels: ['visitor', 'inquiry', 'reservation', 'guest', 'repeat_guest', 'loyalty_member', 'vip', 'lapsed'],
  automotive: ['visitor', 'inquiry', 'test_drive', 'negotiation', 'booking', 'owner', 'service_customer', 'repeat_buyer', 'lapsed'],
  food_beverage: ['visitor', 'first_order', 'regular', 'loyalty_member', 'advocate', 'dormant'],
  banking_fintech: ['visitor', 'lead', 'kyc_started', 'kyc_complete', 'active_user', 'power_user', 'dormant', 'churned'],
  insurance: ['visitor', 'inquiry', 'quoted', 'policy_holder', 'renewing', 'claimant', 'lapsed'],
  ngo_social: ['visitor', 'subscriber', 'donor', 'recurring_donor', 'major_donor', 'volunteer', 'advocate', 'lapsed'],
};

function getIndustryLifecycle(industryKey) {
  if (!industryKey) return ['visitor', 'subscriber', 'lead', 'prospect', 'customer', 'advocate', 'dormant'];
  return INDUSTRY_LIFECYCLE[industryKey] || INDUSTRY_LIFECYCLE.ecommerce_retail;
}

function mapDataToCanonical(sourceData, sourceType) {
  const result = {};
  const mappings = db.prepare('SELECT * FROM crm_data_mappings WHERE source_id = ?').all('src-' + sourceType);
  for (const m of mappings) {
    const sourceVal = sourceData[m.source_field];
    if (sourceVal !== undefined) {
      switch (m.canonical_field) {
        case 'primary_email': result.primary_email = normalizeEmail(sourceVal); break;
        case 'primary_phone': result.primary_phone = normalizePhone(sourceVal); break;
        case 'full_name': case 'display_name': result[m.canonical_field] = sourceVal; break;
        case 'tags': result.tags = Array.isArray(sourceVal) ? sourceVal : [sourceVal]; break;
        default: if (sourceVal) result[m.canonical_field] = sourceVal; break;
      }
    }
  }
  if (sourceData.first_name && sourceData.last_name) {
    result.full_name = (sourceData.first_name + ' ' + sourceData.last_name).trim();
  } else if (sourceData.name) {
    result.full_name = sourceData.name;
  }
  return result;
}

function buildContact360View(contactId, db) {
  const contact = db.prepare('SELECT * FROM crm_contacts_unified WHERE id = ?').get(contactId);
  if (!contact) return null;
  const identifiers = db.prepare('SELECT * FROM crm_contact_identifiers WHERE contact_id = ?').all(contactId);
  const timeline = db.prepare('SELECT * FROM crm_journey_events WHERE contact_id = ? ORDER BY created_at DESC LIMIT 50').all(contactId);
  const scores = db.prepare('SELECT * FROM crm_lead_scores WHERE contact_id = ?').all(contactId);
  const stages = db.prepare('SELECT * FROM crm_lifecycle_stages WHERE contact_id = ? ORDER BY changed_at DESC').all(contactId);
  const segments = db.prepare('SELECT s.* FROM crm_segments s JOIN crm_segment_memberships m ON s.id = m.segment_id WHERE m.contact_id = ?').all(contactId);
  const clv = db.prepare('SELECT * FROM crm_clv_predictions WHERE contact_id = ? ORDER BY predicted_at DESC LIMIT 1').get(contactId);
  const churn = db.prepare('SELECT * FROM crm_churn_predictions WHERE contact_id = ? ORDER BY predicted_at DESC LIMIT 1').get(contactId);
  const insights = db.prepare('SELECT * FROM crm_ai_insights WHERE contact_id = ? AND (applied = 0 OR dismissed = 0) ORDER BY created_at DESC LIMIT 10').all(contactId);
  return {
    contact,
    identifiers: identifiers.map(i => ({...i, identifier_value: i.identifier_value})),
    timeline: timeline.map(t => ({...t, event_data: parseJsonField(t.event_data, '{}')})),
    scores,
    stages,
    segments,
    clv: clv || null,
    churn: churn || null,
    insights: insights.map(i => ({...i, recommended_actions: parseJsonField(i.recommended_actions, '[]')}))
  };
}

function recomputeSegment(segmentId, db, U) {
  const segment = db.prepare('SELECT * FROM crm_segments WHERE id = ?').get(segmentId);
  if (!segment) return { error: 'Segment not found' };
  const rules = parseJsonField(segment.rules, '[]');
  let contacts = db.prepare('SELECT * FROM crm_contacts_unified WHERE page_id = ?').all(segment.page_id || '');
  for (const rule of rules) {
    if (rule.field === 'lead_score' && rule.operator && rule.value) {
      if (rule.operator === 'gte') contacts = contacts.filter(c => c.lead_score >= parseInt(rule.value));
      else if (rule.operator === 'lte') contacts = contacts.filter(c => c.lead_score <= parseInt(rule.value));
      else if (rule.operator === 'eq') contacts = contacts.filter(c => c.lead_score === parseInt(rule.value));
    } else if (rule.field === 'lifecycle_stage' && rule.value) {
      contacts = contacts.filter(c => c.lifecycle_stage === rule.value);
    } else if (rule.field === 'industry' && rule.value) {
      contacts = contacts.filter(c => c.industry === rule.value || c.industry_key === rule.value);
    } else if (rule.field === 'score_gt' && rule.value) {
      contacts = contacts.filter(c => c.lead_score > parseInt(rule.value));
    } else if (rule.field === 'has_tag' && rule.value) {
      contacts = contacts.filter(c => {
        const tags = parseJsonField(c.tags, '[]');
        return tags.includes(rule.value);
      });
    }
  }
  const matchedIds = contacts.map(c => c.id);
  db.prepare('DELETE FROM crm_segment_memberships WHERE segment_id = ?').run(segmentId);
  const insertMember = db.prepare('INSERT INTO crm_segment_memberships (id, segment_id, contact_id) VALUES (?,?,?)');
  for (const cid of matchedIds) {
    insertMember.run('segm-' + U().substring(0, 8), segmentId, cid);
  }
  db.prepare('UPDATE crm_segments SET contact_count = ?, last_computed_at = ? WHERE id = ?')
    .run(matchedIds.length, nowISO(), segmentId);
  return { matched: matchedIds.length };
}

// ============================================================
//  INIT - API ROUTES
// ============================================================

function init(app, db, auth, audit, uuidv4) {
  const requireAuth = auth(['admin', 'manager', 'staff']);
  const U = uuidv4;

  // Contacts: List
  app.get('/api/crm/contacts', requireAuth, (req, res) => {
    try {
      const { industry, stage, score_min, score_max, tags, search, segment, source, page_id, limit = 50, offset = 0 } = req.query;
      let sql = 'SELECT * FROM crm_contacts_unified WHERE 1=1';
      const params = [];
      if (page_id) { sql += ' AND page_id = ?'; params.push(page_id); }
      if (industry) { sql += ' AND industry_key = ?'; params.push(industry); }
      if (stage) { sql += ' AND lifecycle_stage = ?'; params.push(stage); }
      if (score_min) { sql += ' AND lead_score >= ?'; params.push(parseInt(score_min)); }
      if (score_max) { sql += ' AND lead_score <= ?'; params.push(parseInt(score_max)); }
      if (source) { sql += ' AND source = ?'; params.push(source); }
      if (search) { sql += ' AND (full_name LIKE ? OR primary_email LIKE ? OR company_name LIKE ?)'; const like = '%' + search + '%'; params.push(like, like, like); }
      if (segment) { sql += ' AND id IN (SELECT contact_id FROM crm_segment_memberships WHERE segment_id = ?)'; params.push(segment); }
      if (tags) { const tagList = JSON.parse(tags); for (const t of tagList) { sql += ' AND tags LIKE ?'; params.push('%\"' + t + '\"%'); } }
      sql += ' ORDER BY updated_at DESC LIMIT ? OFFSET ?';
      params.push(parseInt(limit), parseInt(offset));
      const rows = db.prepare(sql).all(...params);
      res.json(rows.map(r => ({ ...r, tags: parseJsonField(r.tags, '[]'), segments: parseJsonField(r.segments, '[]'), social_profiles: parseJsonField(r.social_profiles, '{}'), custom_fields: parseJsonField(r.custom_fields, '{}'), industry_metadata: parseJsonField(r.industry_metadata, '{}'), addresses: parseJsonField(r.addresses, '[]') })));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // Contacts: Create
  app.post('/api/crm/contacts', requireAuth, (req, res) => {
    try {
      const body = req.body || {};
      const email = normalizeEmail(body.primary_email || body.email);
      const phone = normalizePhone(body.primary_phone || body.phone);
      let existing = null;
      if (email) existing = db.prepare('SELECT * FROM crm_contacts_unified WHERE primary_email = ? AND page_id = ?').get(email, body.page_id || '');
      if (!existing && phone) existing = db.prepare('SELECT * FROM crm_contacts_unified WHERE primary_phone = ? AND page_id = ?').get(phone, body.page_id || '');
      if (existing) {
        const updateableFields = ['full_name','first_name','last_name','primary_email','primary_phone','company_name','job_title','industry','city','state','country','pincode','gender','source','source_platform','lifecycle_stage','lead_status','last_seen_at'];
        const updates = {};
        for (const f of updateableFields) { if (body[f] && !existing[f]) updates[f] = body[f]; }
        if (Object.keys(updates).length > 0) {
          const setStr = Object.keys(updates).map(k => k + ' = ?').join(', ');
          db.prepare('UPDATE crm_contacts_unified SET ' + setStr + ', updated_at = ? WHERE id = ?').run(...Object.values(updates), nowISO(), existing.id);
        }
        if (email && !db.prepare('SELECT id FROM crm_contact_identifiers WHERE contact_id = ? AND identifier_value = ?').get(existing.id, email)) {
          db.prepare('INSERT INTO crm_contact_identifiers (id, contact_id, identifier_type, identifier_value, identifier_hash, source) VALUES (?,?,?,?,?,?)')
            .run('id-' + U().substring(0,8), existing.id, 'email', email, hashIdentifier('email', email), body.source || 'auto_dedup');
        }
        if (phone && !db.prepare('SELECT id FROM crm_contact_identifiers WHERE contact_id = ? AND identifier_value = ?').get(existing.id, phone)) {
          db.prepare('INSERT INTO crm_contact_identifiers (id, contact_id, identifier_type, identifier_value, identifier_hash, source) VALUES (?,?,?,?,?,?)')
            .run('id-' + U().substring(0,8), existing.id, 'phone', phone, hashIdentifier('phone', phone), body.source || 'auto_dedup');
        }
        return res.json({ contact: { ...existing, ...updates }, deduped: true, existing_id: existing.id });
      }
      const id = body.id || 'contact-' + U().substring(0, 8);
      const now = nowISO();
      const displayName = (body.first_name + ' ' + (body.last_name || '')).trim() || body.full_name || '';
      db.prepare(`INSERT INTO crm_contacts_unified (id, page_id, industry_key, primary_email, primary_phone, first_name, last_name, full_name, display_name, gender, date_of_birth, company_name, job_title, industry, city, state, country, pincode, timezone, language, source, source_platform, lifecycle_stage, lead_status, customer_status, tags, segments, preferred_channel, do_not_contact, custom_fields, industry_metadata, social_profiles, addresses, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id, body.page_id || '', body.industry_key || '', email, phone, body.first_name || '', body.last_name || '', body.full_name || '', displayName, body.gender || '', body.date_of_birth || null, body.company_name || '', body.job_title || '', body.industry || '', body.city || '', body.state || '', body.country || 'IN', body.pincode || '', body.timezone || 'Asia/Kolkata', body.language || 'en', body.source || 'manual', body.source_platform || '', body.lifecycle_stage || 'subscriber', body.lead_status || 'new', body.customer_status || 'prospect', json([]), json([]), body.preferred_channel || 'email', 0, json(body.custom_fields || {}), json(body.industry_metadata || {}), json(body.social_profiles || {}), json(body.addresses || []), now, now);
      if (email) db.prepare('INSERT INTO crm_contact_identifiers (id, contact_id, identifier_type, identifier_value, identifier_hash, is_primary) VALUES (?,?,?,?,?,1)').run('id-' + U().substring(0,8), id, 'email', email, hashIdentifier('email', email));
      if (phone) db.prepare('INSERT INTO crm_contact_identifiers (id, contact_id, identifier_type, identifier_value, identifier_hash, is_primary) VALUES (?,?,?,?,?,1)').run('id-' + U().substring(0,8), id, 'phone', phone, hashIdentifier('phone', phone));
      try { db.prepare('INSERT INTO crm_360_audit (id, contact_id, action, performed_by) VALUES (?,?,?,?)').run('aud-' + U().substring(0,8), id, 'create', req.user?.id || 'api'); } catch (_) {}
      res.json({ contact: { id, primary_email: email, primary_phone: phone, display_name: displayName }, created: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // Contacts: Get 360
  app.get('/api/crm/contacts/:id', requireAuth, (req, res) => {
    try {
      const view = buildContact360View(req.params.id, db);
      if (!view) return res.status(404).json({ error: 'Contact not found' });
      try { db.prepare('INSERT INTO crm_360_audit (id, contact_id, action, performed_by) VALUES (?,?,?,?)').run('aud-' + U().substring(0,8), req.params.id, 'view', req.user?.id || 'api'); } catch (_) {}
      res.json(view);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // Contacts: Update
  app.put('/api/crm/contacts/:id', requireAuth, (req, res) => {
    try {
      const body = req.body || {};
      const contact = db.prepare('SELECT * FROM crm_contacts_unified WHERE id = ?').get(req.params.id);
      if (!contact) return res.status(404).json({ error: 'Contact not found' });
      const updateableFields = ['first_name','last_name','full_name','display_name','gender','date_of_birth','company_name','job_title','industry','city','state','country','pincode','timezone','language','source','source_platform','lifecycle_stage','lead_status','customer_status','preferred_channel','preferred_time','do_not_contact','total_orders','total_revenue','total_bookings','total_interactions','first_seen_at','last_seen_at','last_contacted_at','age','avatar_url'];
      const updates = {};
      const changes = {};
      for (const f of updateableFields) {
        if (body[f] !== undefined) {
          const oldVal = contact[f];
          updates[f] = body[f];
          if (oldVal !== body[f]) changes[f] = { old: oldVal, new: body[f] };
        }
      }
      if (body.tags !== undefined) updates.tags = json(body.tags);
      if (body.segments !== undefined) updates.segments = json(body.segments);
      if (body.custom_fields !== undefined) updates.custom_fields = json(body.custom_fields);
      if (body.industry_metadata !== undefined) updates.industry_metadata = json(body.industry_metadata);
      if (body.social_profiles !== undefined) updates.social_profiles = json(body.social_profiles);
      if (body.addresses !== undefined) updates.addresses = json(body.addresses);
      if (body.ai_insights !== undefined) updates.ai_insights = json(body.ai_insights);
      if (body.primary_email) {
        updates.primary_email = normalizeEmail(body.primary_email);
        const ex = db.prepare('SELECT id FROM crm_contact_identifiers WHERE contact_id = ? AND identifier_type = ?').get(req.params.id, 'email');
        if (ex) {
          db.prepare('UPDATE crm_contact_identifiers SET identifier_value = ?, identifier_hash = ? WHERE id = ?').run(updates.primary_email, hashIdentifier('email', updates.primary_email), ex.id);
        } else {
          db.prepare('INSERT INTO crm_contact_identifiers (id, contact_id, identifier_type, identifier_value, identifier_hash, is_primary) VALUES (?,?,?,?,?,1)').run('id-' + U().substring(0,8), req.params.id, 'email', updates.primary_email, hashIdentifier('email', updates.primary_email));
        }
      }
      if (body.primary_phone) {
        updates.primary_phone = normalizePhone(body.primary_phone);
        const ex = db.prepare('SELECT id FROM crm_contact_identifiers WHERE contact_id = ? AND identifier_type = ?').get(req.params.id, 'phone');
        if (ex) {
          db.prepare('UPDATE crm_contact_identifiers SET identifier_value = ?, identifier_hash = ? WHERE id = ?').run(updates.primary_phone, hashIdentifier('phone', updates.primary_phone), ex.id);
        } else {
          db.prepare('INSERT INTO crm_contact_identifiers (id, contact_id, identifier_type, identifier_value, identifier_hash, is_primary) VALUES (?,?,?,?,?,1)').run('id-' + U().substring(0,8), req.params.id, 'phone', updates.primary_phone, hashIdentifier('phone', updates.primary_phone));
        }
      }
      if (Object.keys(updates).length > 0) {
        const setStr = Object.keys(updates).map(k => k + ' = ?').join(', ');
        db.prepare('UPDATE crm_contacts_unified SET ' + setStr + ', updated_at = ? WHERE id = ?').run(...Object.values(updates), nowISO(), req.params.id);
      }
      try { db.prepare('INSERT INTO crm_360_audit (id, contact_id, action, changes, performed_by) VALUES (?,?,?,?,?)').run('aud-' + U().substring(0,8), req.params.id, 'edit', json(changes), req.user?.id || 'api'); } catch (_) {}
      const updated = db.prepare('SELECT * FROM crm_contacts_unified WHERE id = ?').get(req.params.id);
      res.json({ contact: updated, changes });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // Contacts: Delete (soft)
  app.delete('/api/crm/contacts/:id', requireAuth, (req, res) => {
    try {
      db.prepare("UPDATE crm_contacts_unified SET do_not_contact = 1, updated_at = ? WHERE id = ?").run(nowISO(), req.params.id);
      try { db.prepare('INSERT INTO crm_360_audit (id, contact_id, action, performed_by) VALUES (?,?,?,?)').run('aud-' + U().substring(0,8), req.params.id, 'delete', req.user?.id || 'api'); } catch (_) {}
      res.json({ deleted: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // Contacts: Merge
  app.post('/api/crm/contacts/:id/merge', requireAuth, (req, res) => {
    try {
      const { duplicate_ids } = req.body || {};
      if (!duplicate_ids || !Array.isArray(duplicate_ids) || duplicate_ids.length === 0) {
        return res.status(400).json({ error: 'duplicate_ids array required' });
      }
      const result = autoMergeDuplicates(req.params.id, duplicate_ids, db, U);
      res.json(result);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // Contacts: Split
  app.post('/api/crm/contacts/:id/split', requireAuth, (req, res) => {
    try {
      const { split_data } = req.body || {};
      const original = db.prepare('SELECT * FROM crm_contacts_unified WHERE id = ?').get(req.params.id);
      if (!original) return res.status(404).json({ error: 'Contact not found' });
      const newContact = {
        ...original,
        id: 'contact-' + U().substring(0, 8),
        ...split_data,
        created_at: nowISO(),
        updated_at: nowISO()
      };
      const fields = Object.keys(newContact);
      const placeholders = fields.map(() => '?').join(',');
      db.prepare('INSERT INTO crm_contacts_unified (' + fields.join(',') + ') VALUES (' + placeholders + ')').run(...fields.map(f => newContact[f]));
      db.prepare('UPDATE crm_contact_identifiers SET contact_id = ? WHERE contact_id = ? AND identifier_type = ?').run(newContact.id, req.params.id, split_data.identifier_type || 'email');
      try { db.prepare('INSERT INTO crm_360_audit (id, contact_id, action, changes, performed_by) VALUES (?,?,?,?,?)').run('aud-' + U().substring(0,8), req.params.id, 'split', json({ new_id: newContact.id }), req.user?.id || 'api'); } catch (_) {}
      res.json({ original_id: req.params.id, new_contact_id: newContact.id, split: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // Contacts: Timeline
  app.get('/api/crm/contacts/:id/timeline', requireAuth, (req, res) => {
    try {
      const events = db.prepare('SELECT * FROM crm_journey_events WHERE contact_id = ? ORDER BY created_at DESC LIMIT 100').all(req.params.id);
      res.json(events.map(e => ({ ...e, event_data: parseJsonField(e.event_data, '{}') })));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // Contacts: Interactions
  app.get('/api/crm/contacts/:id/interactions', requireAuth, (req, res) => {
    try {
      const interactions = db.prepare("SELECT * FROM crm_journey_events WHERE contact_id = ? AND event_type IN ('email_open','email_click','sms_sent','call_made','dm','social_comment','form_submit') ORDER BY created_at DESC").all(req.params.id);
      res.json(interactions.map(i => ({ ...i, event_data: parseJsonField(i.event_data, '{}') })));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // Contacts: Orders
  app.get('/api/crm/contacts/:id/orders', requireAuth, (req, res) => {
    try {
      const orders = db.prepare("SELECT * FROM crm_journey_events WHERE contact_id = ? AND event_type = 'purchase' ORDER BY created_at DESC").all(req.params.id);
      res.json(orders.map(o => ({ ...o, event_data: parseJsonField(o.event_data, '{}') })));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // Contacts: Bookings
  app.get('/api/crm/contacts/:id/bookings', requireAuth, (req, res) => {
    try {
      const bookings = db.prepare("SELECT * FROM crm_journey_events WHERE contact_id = ? AND event_type = 'booking_made' ORDER BY created_at DESC").all(req.params.id);
      res.json(bookings.map(b => ({ ...b, event_data: parseJsonField(b.event_data, '{}') })));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // Contacts: Conversations
  app.get('/api/crm/contacts/:id/conversations', requireAuth, (req, res) => {
    try {
      const conversations = db.prepare("SELECT * FROM crm_journey_events WHERE contact_id = ? AND event_type IN ('dm','social_comment','social_follow','social_unfollow','email_open','email_click','sms_sent') ORDER BY created_at DESC LIMIT 100").all(req.params.id);
      res.json(conversations.map(c => ({ ...c, event_data: parseJsonField(c.event_data, '{}') })));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // Contacts: Scores
  app.get('/api/crm/contacts/:id/scores', requireAuth, (req, res) => {
    try {
      const scores = db.prepare('SELECT * FROM crm_lead_scores WHERE contact_id = ?').all(req.params.id);
      res.json(scores);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // Contacts: Insights
  app.get('/api/crm/contacts/:id/insights', requireAuth, (req, res) => {
    try {
      const insights = db.prepare('SELECT * FROM crm_ai_insights WHERE contact_id = ? ORDER BY created_at DESC LIMIT 20').all(req.params.id);
      res.json(insights.map(i => ({ ...i, recommended_actions: parseJsonField(i.recommended_actions, '[]') })));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // Contacts: Tags
  app.post('/api/crm/contacts/:id/tags', requireAuth, (req, res) => {
    try {
      const { action, tags } = req.body || {};
      const contact = db.prepare('SELECT * FROM crm_contacts_unified WHERE id = ?').get(req.params.id);
      if (!contact) return res.status(404).json({ error: 'Contact not found' });
      const currentTags = parseJsonField(contact.tags, '[]');
      let newTags = currentTags;
      if (action === 'add') newTags = [...new Set([...currentTags, ...tags])];
      else if (action === 'remove') newTags = currentTags.filter(t => !tags.includes(t));
      else if (action === 'replace') newTags = tags;
      db.prepare('UPDATE crm_contacts_unified SET tags = ?, updated_at = ? WHERE id = ?').run(json(newTags), nowISO(), req.params.id);
      res.json({ tags: newTags });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // Contacts: Segments
  app.post('/api/crm/contacts/:id/segments', requireAuth, (req, res) => {
    try {
      const { action, segment_ids } = req.body || {};
      const contact = db.prepare('SELECT * FROM crm_contacts_unified WHERE id = ?').get(req.params.id);
      if (!contact) return res.status(404).json({ error: 'Contact not found' });
      const insertMember = db.prepare('INSERT OR IGNORE INTO crm_segment_memberships (id, segment_id, contact_id) VALUES (?,?,?)');
      const deleteMember = db.prepare('DELETE FROM crm_segment_memberships WHERE segment_id = ? AND contact_id = ?');
      for (const sid of segment_ids) {
        if (action === 'add') insertMember.run('segm-' + U().substring(0, 8), sid, req.params.id);
        else if (action === 'remove') deleteMember.run(sid, req.params.id);
      }
      const currentSegments = db.prepare('SELECT segment_id FROM crm_segment_memberships WHERE contact_id = ?').all(req.params.id).map(s => s.segment_id);
      db.prepare('UPDATE crm_contacts_unified SET segments = ?, updated_at = ? WHERE id = ?').run(json(currentSegments), nowISO(), req.params.id);
      res.json({ segments: currentSegments });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // Contacts: Bulk Import
  app.post('/api/crm/contacts/import', requireAuth, (req, res) => {
    try {
      const { contacts, page_id, source_type } = req.body || {};
      if (!contacts || !Array.isArray(contacts)) return res.status(400).json({ error: 'contacts array required' });
      let imported = 0, merged = 0, failed = 0;
      const results = [];
      for (const contactData of contacts) {
        try {
          const canonical = mapDataToCanonical(contactData, source_type || 'manual');
          const email = normalizeEmail(canonical.primary_email || contactData.email);
          const phone = normalizePhone(canonical.primary_phone || contactData.phone);
          let existing = null;
          if (email) existing = db.prepare('SELECT * FROM crm_contacts_unified WHERE primary_email = ?').get(email);
          if (!existing && phone) existing = db.prepare('SELECT * FROM crm_contacts_unified WHERE primary_phone = ?').get(phone);
          if (existing) {
            merged++;
            results.push({ status: 'merged', existing_id: existing.id });
            continue;
          }
          const id = 'contact-' + U().substring(0, 8);
          const displayName = canonical.full_name || contactData.name || '';
          db.prepare('INSERT INTO crm_contacts_unified (id, page_id, primary_email, primary_phone, full_name, display_name, company_name, job_title, industry, industry_key, city, country, source, source_platform, lifecycle_stage, tags, segments, custom_fields, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(id, page_id || '', email, phone, displayName, displayName, canonical.company_name || '', canonical.job_title || '', canonical.industry || '', canonical.industry_key || '', canonical.city || '', 'IN', source_type || 'import', 'bulk_import', 'subscriber', json([]), json([]), json({}), nowISO(), nowISO());
          if (email) db.prepare('INSERT INTO crm_contact_identifiers (id, contact_id, identifier_type, identifier_value, identifier_hash, is_primary) VALUES (?,?,?,?,?,1)').run('id-' + U().substring(0,8), id, 'email', email, hashIdentifier('email', email));
          if (phone) db.prepare('INSERT INTO crm_contact_identifiers (id, contact_id, identifier_type, identifier_value, identifier_hash, is_primary) VALUES (?,?,?,?,?,1)').run('id-' + U().substring(0,8), id, 'phone', phone, hashIdentifier('phone', phone));
          imported++;
          results.push({ status: 'imported', id });
        } catch (e) { failed++; results.push({ status: 'failed', error: e.message }); }
      }
      res.json({ imported, merged, failed, total: contacts.length, results });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // Contacts: Run Dedup
  app.post('/api/crm/contacts/dedup', requireAuth, (req, res) => {
    try {
      const { page_id, min_score = 0.5 } = req.body || {};
      let contacts = db.prepare('SELECT * FROM crm_contacts_unified WHERE 1=1').all();
      if (page_id) contacts = contacts.filter(c => c.page_id === page_id);
      let candidates = 0, autoMerged = 0;
      for (let i = 0; i < contacts.length; i++) {
        const dups = findDuplicates(contacts[i], contacts.slice(i + 1));
        for (const dup of dups) {
          if (dup.match_score >= min_score) {
            candidates++;
            db.prepare('INSERT OR IGNORE INTO crm_dedup_candidates (id, primary_contact_id, duplicate_contact_id, match_type, match_score, matched_fields, status) VALUES (?,?,?,?,?,?,?)').run('dedup-' + U().substring(0, 8), contacts[i].id, dup.contact_id, dup.match_type, dup.match_score, json(dup.matched_fields), 'pending');
          }
        }
      }
      res.json({ candidates_found: candidates, page_id });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // Contacts: List Duplicates
  app.get('/api/crm/contacts/duplicates', requireAuth, (req, res) => {
    try {
      const { status = 'pending', page_id } = req.query;
      let candidates = db.prepare('SELECT * FROM crm_dedup_candidates WHERE status = ?').all(status);
      if (page_id) {
        const pageContacts = db.prepare('SELECT id FROM crm_contacts_unified WHERE page_id = ?').all(page_id).map(c => c.id);
        candidates = candidates.filter(c => pageContacts.includes(c.primary_contact_id) || pageContacts.includes(c.duplicate_contact_id));
      }
      res.json(candidates);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // Contacts: Add Note
  app.post('/api/crm/contacts/:id/notes', requireAuth, (req, res) => {
    try {
      const { note_text, note_type = 'general' } = req.body || {};
      db.prepare('INSERT INTO crm_journey_events (id, contact_id, event_type, event_category, event_data) VALUES (?,?,?,?,?)').run('evt-' + U().substring(0, 8), req.params.id, 'custom', 'note', json({ text: note_text, type: note_type }));
      res.json({ note_added: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // ============================================================
  //  IDENTIFIERS
  // ============================================================

  const idRoutes = (type) => {
    app.get('/api/crm/identifiers/' + type + 's', requireAuth, (req, res) => {
      try {
        const identifiers = db.prepare('SELECT * FROM crm_contact_identifiers WHERE identifier_type = ?').all(type);
        res.json(identifiers);
      } catch (err) { res.status(500).json({ error: err.message }); }
    });
    app.post('/api/crm/identifiers', requireAuth, (req, res) => {
      try {
        const body = req.body || {};
        const id = 'id-' + U().substring(0, 8);
        const val = type === 'email' ? normalizeEmail(body.identifier_value) : normalizePhone(body.identifier_value);
        db.prepare('INSERT INTO crm_contact_identifiers (id, contact_id, identifier_type, identifier_value, identifier_hash, is_primary) VALUES (?,?,?,?,?,?)').run(id, body.contact_id, body.identifier_type || type, val, hashIdentifier(type, val), body.is_primary ? 1 : 0);
        res.json({ id, identifier_value: val });
      } catch (err) { res.status(500).json({ error: err.message }); }
    });
    app.put('/api/crm/identifiers/:id/primary', requireAuth, (req, res) => {
      try {
        const id = db.prepare('SELECT * FROM crm_contact_identifiers WHERE id = ?').get(req.params.id);
        if (!id) return res.status(404).json({ error: 'Identifier not found' });
        db.prepare('UPDATE crm_contact_identifiers SET is_primary = 0 WHERE contact_id = ?').run(id.contact_id);
        db.prepare('UPDATE crm_contact_identifiers SET is_primary = 1 WHERE id = ?').run(req.params.id);
        res.json({ primary_set: true });
      } catch (err) { res.status(500).json({ error: err.message }); }
    });
    app.put('/api/crm/identifiers/:id/verify', requireAuth, (req, res) => {
      try {
        db.prepare('UPDATE crm_contact_identifiers SET is_verified = 1, last_used_at = ? WHERE id = ?').run(nowISO(), req.params.id);
        res.json({ verified: true });
      } catch (err) { res.status(500).json({ error: err.message }); }
    });
    app.get('/api/crm/identifiers/lookup/' + type, requireAuth, (req, res) => {
      try {
        const val = type === 'email' ? normalizeEmail(req.query.value) : normalizePhone(req.query.value);
        const result = db.prepare('SELECT * FROM crm_contact_identifiers WHERE identifier_type = ? AND identifier_value = ?').get(type, val);
        if (!result) return res.status(404).json({ error: 'Not found' });
        const contact = db.prepare('SELECT * FROM crm_contacts_unified WHERE id = ?').get(result.contact_id);
        res.json({ identifier: result, contact });
      } catch (err) { res.status(500).json({ error: err.message }); }
    });
  };
  idRoutes('email');
  idRoutes('phone');

  // ============================================================
  //  DEDUP
  // ============================================================

  app.get('/api/crm/dedup/candidates', requireAuth, (req, res) => {
    try {
      const { status, page_id } = req.query;
      let sql = 'SELECT * FROM crm_dedup_candidates WHERE 1=1';
      const params = [];
      if (status) { sql += ' AND status = ?'; params.push(status); }
      if (page_id) { sql += ' AND industry_key = ?'; params.push(page_id); }
      sql += ' ORDER BY match_score DESC';
      res.json(db.prepare(sql).all(...params));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/crm/dedup/merge', requireAuth, (req, res) => {
    try {
      const { primary_contact_id, duplicate_ids } = req.body || {};
      const result = autoMergeDuplicates(primary_contact_id, duplicate_ids, db, U);
      res.json(result);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/crm/dedup/reject', requireAuth, (req, res) => {
    try {
      const { candidate_id } = req.body || {};
      db.prepare("UPDATE crm_dedup_candidates SET status = 'rejected', reviewed_by = ?, reviewed_at = ? WHERE id = ?").run(req.user?.id || 'api', nowISO(), candidate_id);
      res.json({ rejected: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/dedup/stats', requireAuth, (req, res) => {
    try {
      const total = db.prepare('SELECT COUNT(*) as c FROM crm_dedup_candidates').get().c;
      const pending = db.prepare('SELECT COUNT(*) as c FROM crm_dedup_candidates WHERE status = ?').get('pending').c;
      const merged = db.prepare('SELECT COUNT(*) as c FROM crm_dedup_candidates WHERE status = ?').get('merged').c;
      const rejected = db.prepare('SELECT COUNT(*) as c FROM crm_dedup_candidates WHERE status = ?').get('rejected').c;
      res.json({ total, pending, merged, rejected });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/crm/dedup/auto-merge', requireAuth, (req, res) => {
    try {
      const { min_score = 0.95, page_id } = req.body || {};
      let contacts = db.prepare('SELECT * FROM crm_contacts_unified').all();
      if (page_id) contacts = contacts.filter(c => c.page_id === page_id);
      let autoMerged = 0;
      for (let i = 0; i < contacts.length; i++) {
        const dups = findDuplicates(contacts[i], contacts.slice(i + 1)).filter(d => d.match_score >= min_score);
        if (dups.length > 0) {
          const result = autoMergeDuplicates(contacts[i].id, dups.map(d => d.contact_id), db, U);
          autoMerged += result.merged;
        }
      }
      res.json({ auto_merged: autoMerged });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/dedup/settings', requireAuth, (req, res) => {
    try { res.json({ auto_merge_enabled: true, min_score: 0.95, auto_check_interval: '24h' }); }
    catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.put('/api/crm/dedup/settings', requireAuth, (req, res) => {
    try { res.json({ updated: true, settings: req.body || {} }); }
    catch (err) { res.status(500).json({ error: err.message }); }
  });

  // ============================================================
  //  JOURNEY EVENTS
  // ============================================================

  app.post('/api/crm/journey/events', requireAuth, (req, res) => {
    try {
      const body = req.body || {};
      const id = 'evt-' + U().substring(0, 8);
      db.prepare('INSERT INTO crm_journey_events (id, contact_id, event_type, event_category, event_source, event_data, page_url, referrer, device_type, campaign_id, value, score_change, industry_key) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)').run(id, body.contact_id, body.event_type, body.event_category || '', body.event_source || '', json(body.event_data || {}), body.page_url || '', body.referrer || '', body.device_type || '', body.campaign_id || null, body.value || 0, body.score_change || 0, body.industry_key || '');
      if (body.event_type === 'booking_made' || body.event_type === 'purchase') {
        db.prepare('UPDATE crm_contacts_unified SET total_orders = total_orders + 1, total_revenue = total_revenue + ?, last_seen_at = ? WHERE id = ?').run(body.value || 0, nowISO(), body.contact_id);
      }
      res.json({ id, recorded: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/journey/timeline', requireAuth, (req, res) => {
    try {
      const { contact_id, limit = 100 } = req.query;
      let sql = 'SELECT * FROM crm_journey_events';
      const params = [];
      if (contact_id) { sql += ' WHERE contact_id = ?'; params.push(contact_id); }
      sql += ' ORDER BY created_at DESC LIMIT ?';
      params.push(parseInt(limit));
      res.json(db.prepare(sql).all(...params).map(e => ({ ...e, event_data: parseJsonField(e.event_data, '{}') })));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/journey/category/:category', requireAuth, (req, res) => {
    try {
      const events = db.prepare('SELECT * FROM crm_journey_events WHERE event_category = ? ORDER BY created_at DESC LIMIT 100').all(req.params.category);
      res.json(events.map(e => ({ ...e, event_data: parseJsonField(e.event_data, '{}') })));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/journey/source/:source', requireAuth, (req, res) => {
    try {
      const events = db.prepare('SELECT * FROM crm_journey_events WHERE event_source = ? ORDER BY created_at DESC LIMIT 100').all(req.params.source);
      res.json(events.map(e => ({ ...e, event_data: parseJsonField(e.event_data, '{}') })));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/journey/funnel', requireAuth, (req, res) => {
    try {
      const stages = ['visitor', 'lead', 'prospect', 'customer', 'advocate'];
      const funnel = stages.map(stage => {
        const count = db.prepare('SELECT COUNT(*) as c FROM crm_contacts_unified WHERE lifecycle_stage = ?').get(stage).c;
        return { stage, count };
      });
      res.json(funnel);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/journey/events/:type', requireAuth, (req, res) => {
    try {
      const events = db.prepare('SELECT * FROM crm_journey_events WHERE event_type = ? ORDER BY created_at DESC LIMIT 100').all(req.params.type);
      res.json(events.map(e => ({ ...e, event_data: parseJsonField(e.event_data, '{}') })));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/journey/events', requireAuth, (req, res) => {
    try {
      const { contact_id, event_type, event_category, event_source, start_date, end_date, limit = 100 } = req.query;
      let sql = 'SELECT * FROM crm_journey_events WHERE 1=1';
      const params = [];
      if (contact_id) { sql += ' AND contact_id = ?'; params.push(contact_id); }
      if (event_type) { sql += ' AND event_type = ?'; params.push(event_type); }
      if (event_category) { sql += ' AND event_category = ?'; params.push(event_category); }
      if (event_source) { sql += ' AND event_source = ?'; params.push(event_source); }
      if (start_date) { sql += ' AND created_at >= ?'; params.push(start_date); }
      if (end_date) { sql += ' AND created_at <= ?'; params.push(end_date); }
      sql += ' ORDER BY created_at DESC LIMIT ?';
      params.push(parseInt(limit));
      res.json(db.prepare(sql).all(...params).map(e => ({ ...e, event_data: parseJsonField(e.event_data, '{}') })));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/journey/summary', requireAuth, (req, res) => {
    try {
      const { contact_id, days = 30 } = req.query;
      const since = new Date(Date.now() - days * 86400000).toISOString();
      const events = db.prepare('SELECT event_type, COUNT(*) as count, SUM(value) as total_value FROM crm_journey_events WHERE contact_id = ? AND created_at >= ? GROUP BY event_type').all(contact_id, since);
      res.json({ contact_id, days, events });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // ============================================================
  //  LEAD SCORES
  // ============================================================

  app.post('/api/crm/scores/calculate', requireAuth, (req, res) => {
    try {
      const { contact_id } = req.body || {};
      const contact = db.prepare('SELECT * FROM crm_contacts_unified WHERE id = ?').get(contact_id);
      if (!contact) return res.status(404).json({ error: 'Contact not found' });
      const journey = db.prepare('SELECT * FROM crm_journey_events WHERE contact_id = ?').all(contact_id);
      const result = calculateLeadScore(contact, journey);
      db.prepare('INSERT INTO crm_lead_scores (id, contact_id, score_type, score, previous_score, factors) VALUES (?,?,?,?,?,?)').run('score-' + U().substring(0, 8), contact_id, 'total', result.score, contact.lead_score, json(result.factors));
      db.prepare('UPDATE crm_contacts_unified SET lead_score = ?, engagement_score = ?, updated_at = ? WHERE id = ?').run(result.score, Math.min(100, journey.length * 5), nowISO(), contact_id);
      res.json({ contact_id, score: result.score, factors: result.factors });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/scores/history', requireAuth, (req, res) => {
    try {
      const { contact_id } = req.query;
      const scores = db.prepare('SELECT * FROM crm_lead_scores WHERE contact_id = ? ORDER BY calculated_at DESC').all(contact_id);
      res.json(scores);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/scores/top', requireAuth, (req, res) => {
    try {
      const { limit = 50, page_id } = req.query;
      let sql = 'SELECT id, full_name, primary_email, company_name, lead_score, lifecycle_stage FROM crm_contacts_unified WHERE 1=1';
      const params = [];
      if (page_id) { sql += ' AND page_id = ?'; params.push(page_id); }
      sql += ' ORDER BY lead_score DESC LIMIT ?';
      params.push(parseInt(limit));
      res.json(db.prepare(sql).all(...params));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/scores/distribution', requireAuth, (req, res) => {
    try {
      const distribution = {};
      const ranges = [[0, 20], [21, 40], [41, 60], [61, 80], [81, 100]];
      for (const [min, max] of ranges) {
        const key = min + '-' + max;
        distribution[key] = db.prepare('SELECT COUNT(*) as c FROM crm_contacts_unified WHERE lead_score >= ? AND lead_score <= ?').get(min, max).c;
      }
      res.json(distribution);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/scores/:contact_id', requireAuth, (req, res) => {
    try {
      const scores = db.prepare('SELECT * FROM crm_lead_scores WHERE contact_id = ? ORDER BY calculated_at DESC').all(req.params.contact_id);
      res.json(scores);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/scores/types/:scoreType', requireAuth, (req, res) => {
    try {
      const scores = db.prepare('SELECT * FROM crm_lead_scores WHERE score_type = ? ORDER BY calculated_at DESC LIMIT 100').all(req.params.scoreType);
      res.json(scores);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/crm/scores/batch-calculate', requireAuth, (req, res) => {
    try {
      const { page_id } = req.body || {};
      let contacts = db.prepare('SELECT id FROM crm_contacts_unified').all();
      if (page_id) contacts = contacts.filter(c => c.page_id === page_id);
      let calculated = 0;
      for (const c of contacts) {
        const contact = db.prepare('SELECT * FROM crm_contacts_unified WHERE id = ?').get(c.id);
        const journey = db.prepare('SELECT * FROM crm_journey_events WHERE contact_id = ?').all(c.id);
        const result = calculateLeadScore(contact, journey);
        db.prepare('INSERT INTO crm_lead_scores (id, contact_id, score_type, score, factors) VALUES (?,?,?,?,?)').run('score-' + U().substring(0, 8), c.id, 'total', result.score, json(result.factors));
        calculated++;
      }
      res.json({ calculated });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // ============================================================
  //  SEGMENTS
  // ============================================================

  app.get('/api/crm/segments', requireAuth, (req, res) => {
    try {
      const { page_id } = req.query;
      let segments = db.prepare('SELECT * FROM crm_segments WHERE 1=1').all();
      if (page_id) segments = segments.filter(s => s.page_id === page_id);
      res.json(segments);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/crm/segments', requireAuth, (req, res) => {
    try {
      const body = req.body || {};
      const id = 'seg-' + U().substring(0, 8);
      db.prepare('INSERT INTO crm_segments (id, page_id, segment_name, segment_type, description, rules, industry_key) VALUES (?,?,?,?,?,?,?)').run(id, body.page_id || '', body.segment_name, body.segment_type || 'dynamic', body.description || '', json(body.rules || []), body.industry_key || '');
      res.json({ id, name: body.segment_name });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/segments/:id', requireAuth, (req, res) => {
    try {
      const segment = db.prepare('SELECT * FROM crm_segments WHERE id = ?').get(req.params.id);
      if (!segment) return res.status(404).json({ error: 'Segment not found' });
      res.json(segment);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.put('/api/crm/segments/:id', requireAuth, (req, res) => {
    try {
      const body = req.body || {};
      const fields = ['segment_name', 'segment_type', 'description', 'rules', 'auto_update'];
      const updates = {};
      for (const f of fields) { if (body[f] !== undefined) updates[f] = typeof body[f] === 'object' ? json(body[f]) : body[f]; }
      if (Object.keys(updates).length > 0) {
        const setStr = Object.keys(updates).map(k => k + ' = ?').join(', ');
        db.prepare('UPDATE crm_segments SET ' + setStr + ' WHERE id = ?').run(...Object.values(updates), req.params.id);
      }
      res.json({ updated: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.delete('/api/crm/segments/:id', requireAuth, (req, res) => {
    try {
      db.prepare('DELETE FROM crm_segments WHERE id = ?').run(req.params.id);
      res.json({ deleted: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/crm/segments/:id/compute', requireAuth, (req, res) => {
    try {
      const result = recomputeSegment(req.params.id, db, U);
      res.json(result);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/segments/:id/members', requireAuth, (req, res) => {
    try {
      const members = db.prepare('SELECT c.* FROM crm_contacts_unified c JOIN crm_segment_memberships m ON c.id = m.contact_id WHERE m.segment_id = ?').all(req.params.id);
      res.json(members);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/segments/:id/analytics', requireAuth, (req, res) => {
    try {
      const members = db.prepare('SELECT c.* FROM crm_contacts_unified c JOIN crm_segment_memberships m ON c.id = m.contact_id WHERE m.segment_id = ?').all(req.params.id);
      const avgScore = members.length > 0 ? members.reduce((s, c) => s + c.lead_score, 0) / members.length : 0;
      const totalRevenue = members.reduce((s, c) => s + c.total_revenue, 0);
      res.json({ member_count: members.length, avg_lead_score: Math.round(avgScore), total_revenue: totalRevenue });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/crm/segments/:id/members/add', requireAuth, (req, res) => {
    try {
      const { contact_ids } = req.body || {};
      const insertMember = db.prepare('INSERT OR IGNORE INTO crm_segment_memberships (id, segment_id, contact_id) VALUES (?,?,?)');
      for (const cid of contact_ids) { insertMember.run('segm-' + U().substring(0, 8), req.params.id, cid); }
      res.json({ added: contact_ids.length });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/crm/segments/:id/members/remove', requireAuth, (req, res) => {
    try {
      const { contact_ids } = req.body || {};
      const deleteMember = db.prepare('DELETE FROM crm_segment_memberships WHERE segment_id = ? AND contact_id = ?');
      for (const cid of contact_ids) { deleteMember.run(req.params.id, cid); }
      res.json({ removed: contact_ids.length });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/crm/segments/recompute', requireAuth, (req, res) => {
    try {
      const { page_id } = req.body || {};
      let segments = db.prepare('SELECT id FROM crm_segments').all();
      if (page_id) segments = segments.filter(s => s.page_id === page_id);
      let updated = 0;
      for (const seg of segments) { recomputeSegment(seg.id, db, U); updated++; }
      res.json({ segments_updated: updated });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // ============================================================
  //  LIFECYCLE STAGES
  // ============================================================

  app.post('/api/crm/contacts/:id/stage', requireAuth, (req, res) => {
    try {
      const { to_stage, reason } = req.body || {};
      const contact = db.prepare('SELECT * FROM crm_contacts_unified WHERE id = ?').get(req.params.id);
      if (!contact) return res.status(404).json({ error: 'Contact not found' });
      const fromStage = contact.lifecycle_stage;
      db.prepare('INSERT INTO crm_lifecycle_stages (id, contact_id, from_stage, to_stage, reason, changed_by) VALUES (?,?,?,?,?,?)').run('stage-' + U().substring(0, 8), req.params.id, fromStage, to_stage, reason || '', req.user?.id || 'api');
      db.prepare('UPDATE crm_contacts_unified SET lifecycle_stage = ?, updated_at = ? WHERE id = ?').run(to_stage, nowISO(), req.params.id);
      res.json({ from_stage: fromStage, to_stage });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/contacts/:id/stages', requireAuth, (req, res) => {
    try {
      const stages = db.prepare('SELECT * FROM crm_lifecycle_stages WHERE contact_id = ? ORDER BY changed_at DESC').all(req.params.id);
      res.json(stages);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/stages/:stage/contacts', requireAuth, (req, res) => {
    try {
      const contacts = db.prepare('SELECT * FROM crm_contacts_unified WHERE lifecycle_stage = ? ORDER BY updated_at DESC').all(req.params.stage);
      res.json(contacts);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/stages', requireAuth, (req, res) => {
    try {
      const stages = db.prepare('SELECT lifecycle_stage, COUNT(*) as count FROM crm_contacts_unified GROUP BY lifecycle_stage').all();
      res.json(stages);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/contacts/:id/stage-history', requireAuth, (req, res) => {
    try {
      const history = db.prepare('SELECT * FROM crm_lifecycle_stages WHERE contact_id = ? ORDER BY changed_at DESC').all(req.params.id);
      res.json(history);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/crm/stages/batch-update', requireAuth, (req, res) => {
    try {
      const { updates } = req.body || [];
      let updated = 0;
      for (const u of updates) {
        db.prepare('UPDATE crm_contacts_unified SET lifecycle_stage = ?, updated_at = ? WHERE id = ?').run(u.to_stage, nowISO(), u.contact_id);
        updated++;
      }
      res.json({ updated });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // ============================================================
  //  CLV PREDICTIONS
  // ============================================================

  app.post('/api/crm/clv/predict', requireAuth, (req, res) => {
    try {
      const { contact_id } = req.body || {};
      const contact = db.prepare('SELECT * FROM crm_contacts_unified WHERE id = ?').get(contact_id);
      if (!contact) return res.status(404).json({ error: 'Contact not found' });
      const orders = db.prepare("SELECT * FROM crm_journey_events WHERE contact_id = ? AND event_type = 'purchase'").all(contact_id);
      const result = predictCLV(contact, orders);
      db.prepare('INSERT INTO crm_clv_predictions (id, contact_id, predicted_clv, confidence, factors) VALUES (?,?,?,?,?)').run('clv-' + U().substring(0, 8), contact_id, result.predicted_clv, result.confidence, json(result.factors));
      db.prepare('UPDATE crm_contacts_unified SET predicted_value = ?, lifetime_value = ?, updated_at = ? WHERE id = ?').run(result.predicted_clv, contact.lifetime_value || result.predicted_clv, nowISO(), contact_id);
      res.json(result);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/clv/:contact_id', requireAuth, (req, res) => {
    try {
      const prediction = db.prepare('SELECT * FROM crm_clv_predictions WHERE contact_id = ? ORDER BY predicted_at DESC LIMIT 1').get(req.params.contact_id);
      res.json(prediction || {});
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/crm/clv/batch', requireAuth, (req, res) => {
    try {
      const { contact_ids } = req.body || {};
      const contacts = contact_ids ? db.prepare('SELECT * FROM crm_contacts_unified WHERE id IN (' + contact_ids.map(() => '?').join(',') + ')').all(...contact_ids) : db.prepare('SELECT * FROM crm_contacts_unified').all();
      let predicted = 0;
      for (const c of contacts) {
        const orders = db.prepare("SELECT * FROM crm_journey_events WHERE contact_id = ? AND event_type = 'purchase'").all(c.id);
        const result = predictCLV(c, orders);
        db.prepare('INSERT INTO crm_clv_predictions (id, contact_id, predicted_clv, confidence, factors) VALUES (?,?,?,?,?)').run('clv-' + U().substring(0, 8), c.id, result.predicted_clv, result.confidence, json(result.factors));
        predicted++;
      }
      res.json({ predicted });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/clv/top', requireAuth, (req, res) => {
    try {
      const predictions = db.prepare('SELECT c.*, p.predicted_clv, p.confidence FROM crm_clv_predictions p JOIN crm_contacts_unified c ON p.contact_id = c.id ORDER BY p.predicted_clv DESC LIMIT 50').all();
      res.json(predictions);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/clv/batch', requireAuth, (req, res) => {
    try {
      const predictions = db.prepare('SELECT * FROM crm_clv_predictions ORDER BY predicted_at DESC LIMIT 100').all();
      res.json(predictions);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/clv/analytics', requireAuth, (req, res) => {
    try {
      const totalCLV = db.prepare('SELECT SUM(predicted_clv) as total FROM crm_clv_predictions').get().total || 0;
      const avgCLV = db.prepare('SELECT AVG(predicted_clv) as avg FROM crm_clv_predictions').get().avg || 0;
      res.json({ total_clv: totalCLV, avg_clv: avgCLV });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // ============================================================
  //  CHURN PREDICTIONS
  // ============================================================

  app.post('/api/crm/churn/predict', requireAuth, (req, res) => {
    try {
      const { contact_id } = req.body || {};
      const contact = db.prepare('SELECT * FROM crm_contacts_unified WHERE id = ?').get(contact_id);
      if (!contact) return res.status(404).json({ error: 'Contact not found' });
      const activity = db.prepare('SELECT * FROM crm_journey_events WHERE contact_id = ?').all(contact_id);
      const result = predictChurnRisk(contact, activity);
      db.prepare('INSERT INTO crm_churn_predictions (id, contact_id, churn_risk, risk_level, factors, recommended_action) VALUES (?,?,?,?,?,?)').run('churn-' + U().substring(0, 8), contact_id, result.churn_risk, result.risk_level, json(result.factors), 're_engagement_campaign');
      db.prepare('UPDATE crm_contacts_unified SET churn_risk = ?, health_score = ?, updated_at = ? WHERE id = ?').run(result.churn_risk, 100 - result.churn_risk, nowISO(), contact_id);
      res.json(result);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/churn/risk/:contact_id', requireAuth, (req, res) => {
    try {
      const prediction = db.prepare('SELECT * FROM crm_churn_predictions WHERE contact_id = ? ORDER BY predicted_at DESC LIMIT 1').get(req.params.contact_id);
      res.json(prediction || {});
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/churn/alerts', requireAuth, (req, res) => {
    try {
      const alerts = db.prepare("SELECT c.*, p.churn_risk, p.risk_level, p.predicted_at FROM crm_churn_predictions p JOIN crm_contacts_unified c ON p.contact_id = c.id WHERE p.churn_risk >= 50 AND p.intervention_sent = 0 ORDER BY p.churn_risk DESC").all();
      res.json(alerts);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/crm/churn/intervention/:contact_id', requireAuth, (req, res) => {
    try {
      db.prepare("UPDATE crm_churn_predictions SET intervention_sent = 1 WHERE contact_id = ?").run(req.params.contact_id);
      db.prepare('INSERT INTO crm_journey_events (id, contact_id, event_type, event_category, event_data) VALUES (?,?,?,?,?)').run('evt-' + U().substring(0, 8), req.params.contact_id, 'custom', 'churn_intervention', json({ action: req.body?.action || 'winback_campaign' }));
      res.json({ intervention_sent: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/churn/predictions', requireAuth, (req, res) => {
    try {
      const predictions = db.prepare('SELECT * FROM crm_churn_predictions ORDER BY churn_risk DESC LIMIT 100').all();
      res.json(predictions);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/crm/churn/batch', requireAuth, (req, res) => {
    try {
      const contacts = db.prepare('SELECT * FROM crm_contacts_unified').all();
      let predicted = 0;
      for (const c of contacts) {
        const activity = db.prepare('SELECT * FROM crm_journey_events WHERE contact_id = ?').all(c.id);
        const result = predictChurnRisk(c, activity);
        db.prepare('INSERT INTO crm_churn_predictions (id, contact_id, churn_risk, risk_level, factors, recommended_action) VALUES (?,?,?,?,?,?)').run('churn-' + U().substring(0, 8), c.id, result.churn_risk, result.risk_level, json(result.factors), 're_engagement_campaign');
        predicted++;
      }
      res.json({ predicted });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // ============================================================
  //  DATA SOURCES
  // ============================================================

  app.get('/api/crm/sources', requireAuth, (req, res) => {
    try { res.json(db.prepare('SELECT * FROM crm_data_sources').all()); }
    catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/sources/:id', requireAuth, (req, res) => {
    try {
      const source = db.prepare('SELECT * FROM crm_data_sources WHERE id = ?').get(req.params.id);
      if (!source) return res.status(404).json({ error: 'Source not found' });
      res.json(source);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/crm/sources', requireAuth, (req, res) => {
    try {
      const body = req.body || {};
      const id = 'src-' + U().substring(0, 8);
      db.prepare('INSERT INTO crm_data_sources (id, source_name, source_type, sync_config) VALUES (?,?,?,?)').run(id, body.source_name, body.source_type, json(body.sync_config || {}));
      res.json({ id, source_name: body.source_name });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.put('/api/crm/sources/:id', requireAuth, (req, res) => {
    try {
      const body = req.body || {};
      const fields = ['source_name', 'sync_status', 'sync_config'];
      const updates = {};
      for (const f of fields) { if (body[f] !== undefined) updates[f] = typeof body[f] === 'object' ? json(body[f]) : body[f]; }
      if (Object.keys(updates).length > 0) {
        const setStr = Object.keys(updates).map(k => k + ' = ?').join(', ');
        db.prepare('UPDATE crm_data_sources SET ' + setStr + ' WHERE id = ?').run(...Object.values(updates), req.params.id);
      }
      res.json({ updated: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.delete('/api/crm/sources/:id', requireAuth, (req, res) => {
    try { db.prepare('DELETE FROM crm_data_sources WHERE id = ?').run(req.params.id); res.json({ deleted: true }); }
    catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/sources/:id/stats', requireAuth, (req, res) => {
    try {
      const contacts = db.prepare('SELECT COUNT(*) as c FROM crm_contacts_unified WHERE source_platform = ?').get(req.params.id).c;
      res.json({ total_contacts: contacts, last_sync_at: new Date().toISOString() });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/crm/sources/:id/sync', requireAuth, (req, res) => {
    try { res.json({ synced: true, source_id: req.params.id, synced_at: nowISO() }); }
    catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/crm/sources/:id/reconnect', requireAuth, (req, res) => {
    try { res.json({ reconnected: true, source_id: req.params.id }); }
    catch (err) { res.status(500).json({ error: err.message }); }
  });

  // ============================================================
  //  DATA MAPPINGS
  // ============================================================

  app.get('/api/crm/mappings', requireAuth, (req, res) => {
    try {
      const { source_id } = req.query;
      let mappings = db.prepare('SELECT * FROM crm_data_mappings WHERE 1=1').all();
      if (source_id) mappings = mappings.filter(m => m.source_id === source_id);
      res.json(mappings);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/mappings/:id', requireAuth, (req, res) => {
    try {
      const mapping = db.prepare('SELECT * FROM crm_data_mappings WHERE id = ?').get(req.params.id);
      if (!mapping) return res.status(404).json({ error: 'Mapping not found' });
      res.json(mapping);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/crm/mappings', requireAuth, (req, res) => {
    try {
      const body = req.body || {};
      const id = 'map-' + U().substring(0, 8);
      db.prepare('INSERT INTO crm_data_mappings (id, source_id, source_field, canonical_field, transform_rule, is_required, industry_key) VALUES (?,?,?,?,?,?,?)').run(id, body.source_id, body.source_field, body.canonical_field, body.transform_rule || '', body.is_required ? 1 : 0, body.industry_key || '');
      res.json({ id });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.put('/api/crm/mappings/:id', requireAuth, (req, res) => {
    try {
      const body = req.body || {};
      const fields = ['source_field', 'canonical_field', 'transform_rule', 'is_required', 'industry_key'];
      const updates = {};
      for (const f of fields) { if (body[f] !== undefined) updates[f] = f === 'is_required' ? (body[f] ? 1 : 0) : body[f]; }
      if (Object.keys(updates).length > 0) {
        const setStr = Object.keys(updates).map(k => k + ' = ?').join(', ');
        db.prepare('UPDATE crm_data_mappings SET ' + setStr + ' WHERE id = ?').run(...Object.values(updates), req.params.id);
      }
      res.json({ updated: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.delete('/api/crm/mappings/:id', requireAuth, (req, res) => {
    try { db.prepare('DELETE FROM crm_data_mappings WHERE id = ?').run(req.params.id); res.json({ deleted: true }); }
    catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/mappings/source/:sourceId', requireAuth, (req, res) => {
    try {
      const mappings = db.prepare('SELECT * FROM crm_data_mappings WHERE source_id = ?').all(req.params.sourceId);
      res.json(mappings);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/crm/mappings/auto-detect', requireAuth, (req, res) => {
    try {
      const { source_type, sample_data } = req.body || {};
      const detected = [];
      for (const [key, value] of Object.entries(sample_data || {})) {
        let canonicalField = key;
        if (key.includes('email')) canonicalField = 'primary_email';
        else if (key.includes('phone') || key.includes('mobile')) canonicalField = 'primary_phone';
        else if (key.includes('name')) canonicalField = 'full_name';
        else if (key.includes('company')) canonicalField = 'company_name';
        else if (key.includes('city')) canonicalField = 'city';
        else if (key.includes('address')) canonicalField = 'addresses';
        detected.push({ source_field: key, canonical_field: canonicalField, confidence: 0.9 });
      }
      res.json({ detected_mappings: detected });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/mappings/industries', requireAuth, (req, res) => {
    try {
      const mappings = db.prepare('SELECT DISTINCT industry_key FROM crm_data_mappings WHERE industry_key != ""').all();
      res.json(mappings);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // ============================================================
  //  AUDIT
  // ============================================================

  app.get('/api/crm/audit/log', requireAuth, (req, res) => {
    try {
      const { contact_id, action, limit = 100 } = req.query;
      let sql = 'SELECT * FROM crm_360_audit WHERE 1=1';
      const params = [];
      if (contact_id) { sql += ' AND contact_id = ?'; params.push(contact_id); }
      if (action) { sql += ' AND action = ?'; params.push(action); }
      sql += ' ORDER BY performed_at DESC LIMIT ?';
      params.push(parseInt(limit));
      res.json(db.prepare(sql).all(...params).map(a => ({ ...a, changes: parseJsonField(a.changes, '{}') })));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/audit/contact/:id', requireAuth, (req, res) => {
    try {
      const logs = db.prepare('SELECT * FROM crm_360_audit WHERE contact_id = ? ORDER BY performed_at DESC LIMIT 50').all(req.params.id);
      res.json(logs.map(l => ({ ...l, changes: parseJsonField(l.changes, '{}') })));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/crm/audit/export', requireAuth, (req, res) => {
    try {
      const { contact_id, start_date, end_date } = req.body || {};
      let sql = 'SELECT * FROM crm_360_audit WHERE 1=1';
      const params = [];
      if (contact_id) { sql += ' AND contact_id = ?'; params.push(contact_id); }
      if (start_date) { sql += ' AND performed_at >= ?'; params.push(start_date); }
      if (end_date) { sql += ' AND performed_at <= ?'; params.push(end_date); }
      const logs = db.prepare(sql).all(...params);
      res.json({ exported: logs.length, format: 'json', data: logs });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/audit/actions', requireAuth, (req, res) => {
    try {
      const actions = db.prepare('SELECT action, COUNT(*) as count FROM crm_360_audit GROUP BY action').all();
      res.json(actions);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/audit/users', requireAuth, (req, res) => {
    try {
      const users = db.prepare('SELECT performed_by, COUNT(*) as action_count FROM crm_360_audit WHERE performed_by IS NOT NULL GROUP BY performed_by').all();
      res.json(users);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/audit/recent', requireAuth, (req, res) => {
    try {
      const logs = db.prepare('SELECT * FROM crm_360_audit ORDER BY performed_at DESC LIMIT 50').all();
      res.json(logs.map(l => ({ ...l, changes: parseJsonField(l.changes, '{}') })));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // ============================================================
  //  AI INSIGHTS
  // ============================================================

  app.post('/api/crm/insights/generate', requireAuth, (req, res) => {
    try {
      const { contact_id } = req.body || {};
      const insights = generateContactInsights(contact_id, db);
      const inserted = [];
      for (const insight of insights) {
        const id = 'ins-' + U().substring(0, 8);
        db.prepare('INSERT INTO crm_ai_insights (id, contact_id, insight_type, insight_text, confidence, recommended_actions) VALUES (?,?,?,?,?,?)').run(id, contact_id, insight.insight_type, insight.insight_text, insight.confidence, json(insight.recommended_actions));
        inserted.push({ id, ...insight });
      }
      res.json({ insights: inserted, count: inserted.length });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/insights/:contact_id', requireAuth, (req, res) => {
    try {
      const insights = db.prepare('SELECT * FROM crm_ai_insights WHERE contact_id = ? AND (applied = 0 OR dismissed = 0) ORDER BY created_at DESC LIMIT 20').all(req.params.contact_id);
      res.json(insights.map(i => ({ ...i, recommended_actions: parseJsonField(i.recommended_actions, '[]') })));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/crm/insights/:id/dismiss', requireAuth, (req, res) => {
    try {
      db.prepare('UPDATE crm_ai_insights SET dismissed = 1, dismissed_at = ? WHERE id = ?').run(nowISO(), req.params.id);
      res.json({ dismissed: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/crm/insights/:id/apply', requireAuth, (req, res) => {
    try {
      db.prepare('UPDATE crm_ai_insights SET applied = 1, applied_at = ? WHERE id = ?').run(nowISO(), req.params.id);
      res.json({ applied: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/insights/active', requireAuth, (req, res) => {
    try {
      const insights = db.prepare('SELECT * FROM crm_ai_insights WHERE applied = 0 AND dismissed = 0 ORDER BY created_at DESC LIMIT 50').all();
      res.json(insights.map(i => ({ ...i, recommended_actions: parseJsonField(i.recommended_actions, '[]') })));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/insights/summary', requireAuth, (req, res) => {
    try {
      const byType = db.prepare('SELECT insight_type, COUNT(*) as count FROM crm_ai_insights GROUP BY insight_type').all();
      const pending = db.prepare('SELECT COUNT(*) as c FROM crm_ai_insights WHERE applied = 0 AND dismissed = 0').get().c;
      res.json({ by_type: byType, pending_count: pending });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/crm/insights/high-confidence', requireAuth, (req, res) => {
    try {
      const insights = db.prepare('SELECT * FROM crm_ai_insights WHERE confidence >= 0.8 AND applied = 0 AND dismissed = 0 ORDER BY confidence DESC LIMIT 20').all();
      res.json(insights.map(i => ({ ...i, recommended_actions: parseJsonField(i.recommended_actions, '[]') })));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.delete('/api/crm/insights/:id', requireAuth, (req, res) => {
    try {
      db.prepare('DELETE FROM crm_ai_insights WHERE id = ?').run(req.params.id);
      res.json({ deleted: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/crm/insights/batch-generate', requireAuth, (req, res) => {
    try {
      const body = req.body || {};
      const { page_id } = body;
      const contacts = page_id ? db.prepare('SELECT id FROM crm_contacts_unified WHERE page_id = ?').all(page_id) : db.prepare('SELECT id FROM crm_contacts_unified').all();
      let generated = 0;
      for (const c of contacts) {
        const insights = generateContactInsights(c.id, db);
        for (const insight of insights) {
          const id = 'ins-' + U().substring(0, 8);
          db.prepare('INSERT INTO crm_ai_insights (id, contact_id, insight_type, insight_text, confidence, recommended_actions) VALUES (?,?,?,?,?,?)').run(id, c.id, insight.insight_type, insight.insight_text, insight.confidence, json(insight.recommended_actions));
        }
        generated++;
      }
      res.json({ processed: generated });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });
}

module.exports = { schema, seed, init };
