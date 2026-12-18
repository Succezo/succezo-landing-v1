// ============================================================
//  AI AUTOMATION SUITE  – BookMe Landing Platform
//  Patch: loads after server.js, adds AI tables, functions, routes
// ============================================================

const { v4: uuidv4 } = require('uuid');
const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

// ── Helpers to get the shared db instance ────────────────────
// server.js creates `const db = new Database(...)` and exports { app, server }
let dbInstance = null;
function getDb() {
  if (dbInstance) return dbInstance;
  try {
    const { app, server } = require('./server.js');
    const d = new Database(path.join(__dirname, '..', 'data', 'bookme.db'));
    dbInstance = d;
    return d;
  } catch {
    const d = new Database(path.join(__dirname, '..', 'data', 'bookme.db'));
    dbInstance = d;
    return d;
  }
}

// ── AI SQL Schema (5 new tables) ──────────────────────────────
const AI_SCHEMA = `
-- AI Conversations
CREATE TABLE IF NOT EXISTS ai_conversations (
  id               TEXT PRIMARY KEY,
  page_id          TEXT NOT NULL,
  visitor_id       TEXT,
  conversation_type TEXT DEFAULT 'faq',
  messages         TEXT DEFAULT '[]',
  intent           TEXT,
  sentiment        REAL,
  lead_score       INTEGER DEFAULT 0,
  outcome          TEXT DEFAULT 'unresolved',
  created_at       TEXT DEFAULT (datetime('now'))
);

-- AI Knowledge Base
CREATE TABLE IF NOT EXISTS ai_knowledge_base (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  title       TEXT NOT NULL,
  content     TEXT NOT NULL,
  category    TEXT DEFAULT 'general',
  tags        TEXT DEFAULT '[]',
  usage_count INTEGER DEFAULT 0,
  created_at  TEXT DEFAULT (datetime('now'))
);

-- Background Jobs
CREATE TABLE IF NOT EXISTS ai_background_jobs (
  id           TEXT PRIMARY KEY,
  job_type     TEXT NOT NULL,
  status       TEXT DEFAULT 'queued',
  payload      TEXT DEFAULT '{}',
  result       TEXT,
  scheduled_at TEXT DEFAULT (datetime('now')),
  completed_at TEXT,
  error        TEXT
);

-- AI Predictions / Analytics Cache
CREATE TABLE IF NOT EXISTS ai_predictions (
  id           TEXT PRIMARY KEY,
  page_id      TEXT NOT NULL,
  prediction_type TEXT NOT NULL,
  result       TEXT DEFAULT '{}',
  confidence   REAL DEFAULT 0,
  generated_at TEXT DEFAULT (datetime('now'))
);

-- Voice/Image Analysis Log
CREATE TABLE IF NOT EXISTS ai_media_analysis (
  id           TEXT PRIMARY KEY,
  chat_id      TEXT,
  media_type   TEXT DEFAULT 'image',
  source_url   TEXT,
  extracted_text TEXT DEFAULT '',
  analysis     TEXT DEFAULT '{}',
  created_at   TEXT DEFAULT (datetime('now'))
);
`;

function migrateAiTables() {
  const db = getDb();
  db.exec(AI_SCHEMA);
  // Knowledge must be created for a specific page, never globally seeded.
}

function seedKnowledgeBase(db) {
  const count = db.prepare('SELECT count(*) as c FROM ai_knowledge_base').get().c;
  if (count > 0) return;

  const ins = db.prepare('INSERT INTO ai_knowledge_base (id,page_id,title,content,category,tags,usage_count) VALUES (?,?,?,?,?,?,?)');
  const pageId = null; // global (NULL page_id = all pages)

  const kb = [
    ['How do I book an appointment?', 'You can book an appointment by selecting a service, choosing an available date and time slot from the calendar, and filling in your details. You will receive a confirmation email with your booking details and meeting link.', 'booking', JSON.stringify(['booking','appointment','schedule'])],
    ['What payment methods do you accept?', 'We accept all major credit cards (Visa, Mastercard, American Express), PayPal, and bank transfers. Payment is typically collected at the time of booking or after the session, depending on the service.', 'pricing', JSON.stringify(['payment','pricing','cost','price'])],
    ['How do I cancel or reschedule?', 'To cancel or reschedule, go to your booking confirmation email and use the provided link, or contact us directly. We recommend at least 24 hours notice for changes. Cancellations within 24 hours may incur a fee.', 'booking', JSON.stringify(['cancel','reschedule','change','modify'])],
    ['What happens if I miss my appointment?', 'If you miss your appointment without notice, a no-show fee may apply. We understand emergencies happen - please contact us as soon as possible and we will do our best to accommodate you.', 'support', JSON.stringify(['miss','no-show','late','missed'])],
    ['Do you offer refunds?', 'Yes, we offer full refunds for cancellations made more than 48 hours before the appointment. For cancellations within 48 hours, a 50% refund applies. No-shows are non-refundable.', 'pricing', JSON.stringify(['refund','money back','return','refunds'])],
    ['How do I join my online meeting?', 'You will receive a meeting link via email after booking. Click the link at your scheduled time. We use Google Meet for all online sessions. Make sure you have a stable internet connection.', 'technical', JSON.stringify(['meet','zoom','online','video','join','link'])],
    ['Can I book recurring sessions?', 'Yes! You can book recurring sessions by selecting the same time slot for multiple weeks when booking, or by contacting us to set up a recurring schedule with a custom plan.', 'booking', JSON.stringify(['recurring','weekly','monthly','repeat','series'])],
    ['What is your cancellation policy?', 'Free cancellation up to 48 hours before your appointment. Cancellations 24-48 hours before incur a 50% charge. Cancellations within 24 hours are non-refundable.', 'support', JSON.stringify(['cancellation','policy','terms','conditions'])],
    ['Do you provide service in my area?', 'We offer both online and in-person services. Online sessions are available worldwide. In-person sessions are available in select cities - please check our services page for locations near you.', 'general', JSON.stringify(['location','area','city','nearby','local','where'])],
    ['How can I contact customer support?', 'You can reach our support team via the chat widget on this page, by email at support@bookme.local, or by using the WhatsApp button. We typically respond within minutes during business hours.', 'support', JSON.stringify(['contact','support','help','assistance','reach'])],
  ];

  kb.forEach(([title, content, category, tags]) => {
    ins.run(uuidv4(), pageId, title, content, category, tags, 0);
  });
}

// ── AI Core Functions ─────────────────────────────────────────

/**
 * classifyIntent - returns { intent, confidence, matchedKeywords }
 * Uses keyword/pattern scoring across 8 intent categories.
 */
function classifyIntent(message) {
  if (!message || typeof message !== 'string') return { intent: 'faq_request', confidence: 0.1, matchedKeywords: [] };

  const lower = message.toLowerCase();

  const intentPatterns = {
    booking_inquiry: {
      keywords: ['book','schedule','appointment','reserve','available','slot','calendar','meeting','session','consultation','free time','open slot','book now'],
      patterns: [/\bi want to book\b/i, /\bcan i (schedule|book)\b/i, /\bi need a (session|meeting|appointment)\b/i, /\bwhen are you (available|free)\b/i],
      weight: 3
    },
    pricing_question: {
      keywords: ['price','cost','pricing','how much','rate','fee','charges','payment','afford','expensive','cheap','discount','deal','quote'],
      patterns: [/\bhow much (does it cost|is it|are your)\b/i, /\bwhat (is|are) your (prices|rates)\b/i, /\bcost of\b/i, /\bprice for\b/i],
      weight: 3
    },
    support_request: {
      keywords: ['help','problem','issue','error','broken','not working','bug','fix','trouble','support','assist','struggling','difficulty'],
      patterns: [/\bi need help\b/i, /\bsomething is wrong\b/i, /\bcan you help\b/i, /\bgetting an error\b/i, /\bnot working\b/i],
      weight: 2
    },
    complaint: {
      keywords: ['unhappy','disappointed','frustrated','angry','terrible','awful','worst','rude','unprofessional','bad service','scam','waste','horrible','upset'],
      patterns: [/\bi am (not|so|very) (happy|satisfied|pleased)\b/i, /\bthis is (unacceptable|ridiculous|terrible)\b/i, /\bworst (service|experience)\b/i, /\bi want to complain\b/i],
      weight: 4
    },
    compliment: {
      keywords: ['great','amazing','wonderful','excellent','fantastic','love','perfect','awesome','thank you','appreciate','best','superb','outstanding','impressed','happy','satisfied'],
      patterns: [/\bthank you (so much|for)\b/i, /\b(you|this) (are|is) (amazing|awesome|great|the best)\b/i, /\bi love\b/i, /\bexcellent service\b/i],
      weight: 3
    },
    faq_request: {
      keywords: ['what','how','when','where','why','who','which','explain','tell me about','information','info','question','faq','know more'],
      patterns: [/\bwhat (is|are|do|does)\b/i, /\bhow (do|does|can|to)\b/i, /\btell me about\b/i, /\bi have a question\b/i],
      weight: 2
    },
    cancel_request: {
      keywords: ['cancel','cancellation','withdraw','void','refund','undo','stop my booking','remove my booking'],
      patterns: [/\bi want to cancel\b/i, /\bcancel my (booking|appointment|reservation)\b/i, /\bhow do i cancel\b/i, /\bneed to cancel\b/i],
      weight: 4
    },
    reschedule_request: {
      keywords: ['reschedule','move','change date','change time','different day','another time','postpone','delay','shift'],
      patterns: [/\bi need to (reschedule|change|move)\b/i, /\bcan i reschedule\b/i, /\bdifferent (day|time|date)\b/i, /\bchange my (appointment|booking|slot)\b/i],
      weight: 4
    }
  };

  let bestIntent = 'faq_request';
  let bestScore = 0;
  let matchedKeywords = [];

  for (const [intent, config] of Object.entries(intentPatterns)) {
    let score = 0;
    const matched = [];

    // Pattern matching (higher weight)
    for (const pattern of config.patterns) {
      if (pattern.test(lower)) {
        score += config.weight * 2;
        matched.push(pattern.source.substring(0, 40));
      }
    }

    // Keyword matching
    for (const kw of config.keywords) {
      if (lower.includes(kw)) {
        score += config.weight;
        matched.push(kw);
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestIntent = intent;
      matchedKeywords = matched;
    }
  }

  // Normalize confidence to 0-1
  const maxPossible = Math.max(...Object.values(intentPatterns).map(c => c.weight * 2 + c.keywords.length * c.weight));
  const confidence = Math.min(1, bestScore / (maxPossible || 1));

  return { intent: bestIntent, confidence: Math.round(confidence * 100) / 100, matchedKeywords: matchedKeywords.slice(0, 5) };
}

/**
 * analyzeSentiment - returns score 0-1 (0=negative, 1=positive)
 */
function analyzeSentiment(message) {
  if (!message || typeof message !== 'string') return 0.5;

  const lower = message.toLowerCase();
  const words = lower.split(/\s+/);

  const positive = ['great','amazing','wonderful','excellent','fantastic','love','perfect','awesome','thank','appreciate','best','superb','outstanding','happy','satisfied','glad','pleased','beautiful','brilliant','good','nice','helpful','recommend','impressed','delighted','wonderful','fantastic','super','awesome'];
  const negative = ['bad','terrible','awful','worst','hate','horrible','angry','frustrated','disappointed','unhappy','poor','useless','scam','waste','rude','broken','annoying','upset','sorry','fail','failure','wrong','problem','issue','error','sick','tired'];
  const emojiPositive = ['😊','😄','😍','🥰','😁','👍','❤️','🎉','✨','💯','🙌','🌟','⭐','👏','🤩','🥳','😎'];
  const emojiNegative = ['😞','😡','😠','🤬','😤','💔','👎','😢','😭','🤮','😩','😫','🥺','😣','💢'];

  let score = 0.5;
  let posCount = 0, negCount = 0;

  for (const w of words) {
    if (positive.includes(w)) { score += 0.08; posCount++; }
    if (negative.includes(w)) { score -= 0.1; negCount++; }
  }

  for (const e of emojiPositive) { if (message.includes(e)) { score += 0.05; posCount++; } }
  for (const e of emojiNegative) { if (message.includes(e)) { score -= 0.05; negCount++; } }

  // Negation handling
  const negators = ['not','no','never','neither','nobody','nothing','nowhere','hardly','barely','scarcely'];
  const wordsBeforeNeg = 2;
  for (let i = 0; i < words.length; i++) {
    if (negators.includes(words[i])) {
      for (let j = i + 1; j <= Math.min(i + wordsBeforeNeg, words.length - 1); j++) {
        if (positive.includes(words[j])) { score -= 0.12; }
        if (negative.includes(words[j])) { score += 0.1; }
      }
    }
  }

  // Boost/extreme language
  const boosters = ['very','really','extremely','absolutely','completely','totally','definitely','so'];
  for (const b of boosters) {
    if (lower.includes(b)) { score = score > 0.5 ? Math.min(1, score + 0.05) : Math.max(0, score - 0.05); }
  }

  return Math.round(Math.max(0, Math.min(1, score)) * 100) / 100;
}

/**
 * generateAutoReply - returns best KB match or null
 */
function generateAutoReply(message, context) {
  const db = getDb();
  const lower = (message || '').toLowerCase();
  const words = lower.split(/\s+/).filter(w => w.length > 2);

  // Check knowledge base
  let bestMatch = null;
  let bestScore = 0;

  const kbRows = db.prepare('SELECT * FROM ai_knowledge_base WHERE page_id IS NULL OR page_id = ?').all(context?.pageId || null);

  for (const row of kbRows) {
    const title = (row.title || '').toLowerCase();
    const content = (row.content || '').toLowerCase();
    const tags = JSON.parse(row.tags || '[]');
    let score = 0;

    // Title exact match
    if (lower.includes(title) || title.includes(lower)) score += 5;

    // Keyword overlap
    for (const word of words) {
      if (title.includes(word)) score += 3;
      if (content.includes(word)) score += 1;
      for (const tag of tags) { if (tag.includes(word) || word.includes(tag)) score += 2; }
    }

    if (score > bestScore) {
      bestScore = score;
      bestMatch = row;
    }
  }

  if (bestMatch && bestScore >= 3) {
    db.prepare('UPDATE ai_knowledge_base SET usage_count = usage_count + 1 WHERE id = ?').run(bestMatch.id);
    return {
      reply: bestMatch.content,
      source: 'knowledge_base',
      confidence: Math.min(0.95, bestScore / 10),
      title: bestMatch.title,
      category: bestMatch.category
    };
  }

  return null;
}

/**
 * recommendOptimalBookingTime - analyzes historical bookings
 */
function recommendOptimalBookingTime(pageId, serviceId) {
  const db = getDb();
  const pageIdParam = pageId;

  // Get past bookings count per day+time
  const rows = db.prepare(`
    SELECT date, time_slot, count(*) as cnt, status
    FROM bookings
    WHERE page_id = ? AND service_id = ?
    GROUP BY date, time_slot
    ORDER BY date DESC, time_slot
    LIMIT 500
  `).all(pageIdParam, serviceId);

  // Compute average per slot
  const slotMap = {};
  for (const r of rows) {
    const key = r.time_slot;
    if (!slotMap[key]) slotMap[key] = { total: 0, confirmed: 0, cancelled: 0, noShows: 0, count: 0 };
    slotMap[key].count++;
    slotMap[key].total++;
    if (r.status === 'confirmed') slotMap[key].confirmed++;
    if (r.status === 'cancelled') slotMap[key].cancelled++;
    if (r.status === 'no_show') slotMap[key].noShows++;
  }

  // Compute conversion rate per slot
  const recommendations = Object.entries(slotMap).map(([time, data]) => {
    const conversionRate = data.count > 0 ? data.confirmed / data.count : 0;
    const dropRate = data.count > 0 ? data.cancelled / data.count : 0;
    const score = conversionRate * 0.6 + (1 - dropRate) * 0.4;
    return { timeSlot: time, conversionRate: Math.round(conversionRate * 100), dropRate: Math.round(dropRate * 100), score: Math.round(score * 100), totalBookings: data.count };
  });

  recommendations.sort((a, b) => b.score - a.score);

  return {
    pageId,
    serviceId,
    recommendations: recommendations.slice(0, 8),
    topPick: recommendations[0] || null,
    dataPoints: rows.length
  };
}

/**
 * predictChurnRisk - returns risk score 0-100 with reasons
 */
function predictChurnRisk(customerEmail) {
  const db = getDb();
  const customer = db.prepare('SELECT * FROM bookings WHERE visitor_email = ? ORDER BY created_at DESC LIMIT 1').get(customerEmail);

  if (!customer) {
    return { email: customerEmail, riskScore: 50, riskLevel: 'unknown', reasons: ['No booking history found'], factors: {} };
  }

  let riskScore = 0;
  const reasons = [];
  const factors = {};

  // Factor 1: No-show history (weight: 30)
  const noShows = db.prepare("SELECT count(*) as c FROM bookings WHERE visitor_email = ? AND status = 'no_show'").get(customerEmail).c;
  const totalBookings = db.prepare('SELECT count(*) as c FROM bookings WHERE visitor_email = ?').get(customerEmail).c;
  factors.noShowRate = totalBookings > 0 ? Math.round((noShows / totalBookings) * 100) : 0;
  if (factors.noShowRate > 50) { riskScore += 30; reasons.push('High no-show rate (' + factors.noShowRate + '%)'); }
  else if (factors.noShowRate > 25) { riskScore += 15; reasons.push('Moderate no-show rate (' + factors.noShowRate + '%)'); }

  // Factor 2: Cancellation history (weight: 25)
  const cancelled = db.prepare("SELECT count(*) as c FROM bookings WHERE visitor_email = ? AND status = 'cancelled'").get(customerEmail).c;
  factors.cancelRate = totalBookings > 0 ? Math.round((cancelled / totalBookings) * 100) : 0;
  if (factors.cancelRate > 40) { riskScore += 25; reasons.push('Frequent cancellations (' + factors.cancelRate + '%)'); }
  else if (factors.cancelRate > 20) { riskScore += 12; reasons.push('Some cancellations (' + factors.cancelRate + '%)'); }

  // Factor 3: Recency of last booking (weight: 20)
  const daysSinceLastBooking = customer.created_at ?
    Math.floor((Date.now() - new Date(customer.created_at).getTime()) / 86400000) : 365;
  factors.daysSinceLastBooking = daysSinceLastBooking;
  if (daysSinceLastBooking > 90) { riskScore += 20; reasons.push('No recent bookings (' + daysSinceLastBooking + ' days)'); }
  else if (daysSinceLastBooking > 60) { riskScore += 10; reasons.push('Booking activity declining (' + daysSinceLastBooking + ' days)'); }

  // Factor 4: Engagement (weight: 15) - check chat activity
  const chatCount = db.prepare("SELECT count(*) as c FROM chats WHERE visitor_email = ?").get(customerEmail).c;
  factors.chatInteractions = chatCount;
  if (chatCount === 0) { riskScore += 5; reasons.push('No chat engagement'); }

  // Factor 5: Response rate (weight: 10) - simulated based on submission timestamps
  const submissions = db.prepare('SELECT created_at FROM submissions WHERE data LIKE ? ORDER BY created_at DESC LIMIT 5').all('%' + customerEmail + '%');
  factors.totalSubmissions = submissions.length;

  riskScore = Math.min(100, Math.max(0, riskScore));

  const riskLevel = riskScore >= 70 ? 'high' : riskScore >= 40 ? 'medium' : 'low';

  return {
    email: customerEmail,
    riskScore,
    riskLevel,
    reasons,
    factors,
    totalBookings,
    lastBooking: customer.date,
    recommendation: riskLevel === 'high' ? 'Consider reaching out with a re-engagement offer' :
      riskLevel === 'medium' ? 'Schedule a follow-up check-in' : 'Customer appears engaged - maintain standard communication'
  };
}

/**
 * Smart Lead Scoring v2
 */
function scoreLead(leadData) {
  let score = 0;
  const factors = {};

  // Engagement (0-25)
  const engagementPoints = {
    visitedPages: leadData.pagesVisited || 0,
    timeOnSite: leadData.timeOnSite || 0, // seconds
    formFills: leadData.formFills || 0,
    chatMessages: leadData.chatMessages || 0,
    emailOpens: leadData.emailOpens || 0,
    linkClicks: leadData.linkClicks || 0
  };
  factors.engagement = Math.min(25, engagementPoints.pagesVisited * 3 + Math.min(engagementPoints.timeOnSite / 60, 10) + engagementPoints.formFills * 5 + engagementPoints.chatMessages * 2 + engagementPoints.emailOpens * 2);
  score += factors.engagement;

  // Recency (0-25)
  const hoursSince = leadData.lastActivity ? (Date.now() - new Date(leadData.lastActivity).getTime()) / 3600000 : 9999;
  factors.recency = hoursSince < 1 ? 25 : hoursSince < 6 ? 20 : hoursSince < 24 ? 15 : hoursSince < 72 ? 10 : hoursSince < 168 ? 5 : 0;
  score += factors.recency;

  // Intent signals (0-20)
  const intentWeights = { booking_inquiry: 20, pricing_question: 15, reschedule_request: 10, support_request: 8, faq_request: 5, cancel_request: -5, complaint: -10, compliment: 3 };
  factors.intent = intentWeights[leadData.intent] || 5;
  score = Math.max(0, score + factors.intent);

  // Budget signals (0-15)
  let budgetScore = 0;
  if (leadData.serviceInterest) budgetScore += 5;
  if (leadData.budgetRange) {
    if (leadData.budgetRange > 200) budgetScore += 10;
    else if (leadData.budgetRange > 100) budgetScore += 7;
    else budgetScore += 3;
  }
  factors.budget = Math.min(15, budgetScore);
  score += factors.budget;

  // Decision-maker signals (0-15)
  let dmScore = 0;
  const dmKeywords = ['owner','founder','ceo','cto','director','manager','vp','president','head of','decision','decision-maker','procurement','buyer'];
  const message = (leadData.message || '').toLowerCase();
  for (const kw of dmKeywords) { if (message.includes(kw)) { dmScore += 4; break; } }
  if (leadData.companySize) dmScore += Math.min(6, leadData.companySize / 100);
  if (leadData.phone) dmScore += 3;
  if (leadData.email && /\.(io|co|ai|tech|dev|app|com)$/i.test(leadData.email.split('@')[1])) dmScore += 2;
  factors.decisionMaker = Math.min(15, dmScore);
  score += factors.decisionMaker;

  score = Math.min(100, Math.max(0, score));

  return {
    email: leadData.email || 'unknown',
    score,
    factors,
    tier: score >= 70 ? 'hot' : score >= 40 ? 'warm' : 'cold',
    topFactors: Object.entries(factors).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => k),
    recommendedAction: score >= 70 ? 'Immediate personal outreach - schedule a call within 1 hour' :
      score >= 40 ? 'Follow up within 24 hours with a personalized message' :
        'Add to nurture sequence, follow up in 1 week'
  };
}

/**
 * getDynamicPriceSuggestion
 */
function getDynamicPriceSuggestion(serviceId, date) {
  const db = getDb();
  const service = db.prepare('SELECT * FROM services WHERE id = ?').get(serviceId);
  if (!service) return { error: 'Service not found', suggestion: null };

  const targetDate = date || new Date().toISOString().split('T')[0];
  const dateObj = new Date(targetDate + 'T00:00:00');
  const dayOfWeek = dateObj.getDay();
  const month = dateObj.getMonth();

  // Historical demand analysis
  const dayBookings = db.prepare(`
    SELECT count(*) as c FROM bookings
    WHERE service_id = ? AND strftime('%w', date) = ? AND status != 'cancelled'
  `).all(serviceId, dayOfWeek.toString());

  const monthBookings = db.prepare(`
    SELECT count(*) as c FROM bookings
    WHERE service_id = ? AND strftime('%m', date) = ? AND status != 'cancelled'
  `).all(serviceId, month.toString().padStart(2, '0'));

  const avgDayBookings = (dayBookings[0]?.c || 0);
  const avgMonthBookings = (monthBookings[0]?.c || 0);

  const basePrice = service.price || 0;
  let multiplier = 1.0;
  let reasons = [];

  // Weekend premium
  if (dayOfWeek === 0 || dayOfWeek === 6) {
    multiplier += 0.15;
    reasons.push('Weekend premium (+15%)');
  }

  // Peak hours (simulate with day data)
  if (avgDayBookings > 5) {
    multiplier += 0.1;
    reasons.push('High demand day (+10%)');
  }

  // Seasonal
  if ([11, 0].includes(month)) { multiplier += 0.1; reasons.push('Holiday season premium (+10%)'); }
  if ([5, 6].includes(month)) { multiplier += 0.05; reasons.push('Summer demand (+5%)'); }

  // Last-minute booking premium
  const daysAhead = Math.floor((dateObj.getTime() - Date.now()) / 86400000);
  if (daysAhead <= 1) { multiplier += 0.2; reasons.push('Last-minute booking premium (+20%)'); }
  else if (daysAhead <= 3) { multiplier += 0.1; reasons.push('Short notice (+10%)'); }

  // Off-peak discount
  if (avgDayBookings < 1 && daysAhead > 7) {
    multiplier = Math.max(0.8, multiplier - 0.15);
    reasons.push('Off-peak discount (-15%)');
  }

  multiplier = Math.round(multiplier * 100) / 100;
  const suggestedPrice = basePrice > 0 ? Math.round(basePrice * multiplier) : Math.round(50 * multiplier);

  return {
    serviceId,
    serviceName: service.name,
    date: targetDate,
    basePrice,
    multiplier,
    suggestedPrice,
    reasons,
    confidence: Math.min(0.9, 0.5 + (avgDayBookings > 0 ? 0.2 : 0) + (avgMonthBookings > 5 ? 0.2 : 0)),
    recommendation: multiplier > 1.1 ? 'Increase price for better revenue' : multiplier < 0.9 ? 'Consider promotional pricing' : 'Current pricing is optimal'
  };
}

// ── AI Content Generation ─────────────────────────────────────

function generateHeadlines(product, count) {
  count = count || 5;
  const templates = [
    `Discover the Power of ${product} – Transform Your Business Today`,
    `${product}: The Smart Way to Boost Your Results in 2025`,
    `Why ${product} is Revolutionizing the Industry`,
    `Get More Done with ${product} – See the Difference`,
    `${product} Made Simple: Everything You Need to Succeed`,
    `Unlock Your Potential with ${product} – Start Today`,
    `The Ultimate ${product} Guide: Tips, Tricks & Best Practices`,
    `How ${product} Helps You Work Smarter, Not Harder`,
    `Join Thousands Who Trust ${product} for Results`,
    `${product}: Your Shortcut to Success`,
    `Stop Struggling – ${product} Makes It Easy`,
    `The Future of Productivity is Here: Introducing ${product}`,
    `5 Ways ${product} Will Transform Your Workflow`,
    `${product} vs. The Rest: Why We Stand Out`,
    `Ready for a Change? ${product} Delivers`
  ];

  const shuffled = templates.sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

function generateCtaCopy(goal) {
  const ctas = {
    booking: ['Book Your Free Consultation Today', 'Reserve Your Spot Now', 'Schedule Your Session', 'Claim Your Free Spot', 'Book Before Slots Fill Up', 'Start Your Journey – Book Now'],
    signup: ['Get Started for Free', 'Create Your Free Account', 'Join Now – It\'s Free', 'Sign Up in 30 Seconds', 'Start Your Free Trial Today', 'Join 10,000+ Happy Users'],
    purchase: ['Get It Now', 'Buy Today & Save', 'Add to Cart', 'Unlock Full Access', 'Start Using Today', 'Get Lifetime Access'],
    contact: ['Get in Touch', 'Send Us a Message', 'We\'d Love to Hear from You', 'Let\'s Talk', 'Contact Us Today', 'Drop Us a Line'],
    download: ['Download Now', 'Get the Free Guide', 'Download Your Copy', 'Access Your Resources', 'Download the eBook', 'Get It Instantly'],
    learn_more: ['Learn More', 'Find Out More', 'See How It Works', 'Discover More', 'Explore Features', 'See It in Action']
  };

  const list = ctas[goal] || ctas['learn_more'];
  return list.sort(() => Math.random() - 0.5).slice(0, 4);
}

function generateEmailBody(template, variables) {
  const v = variables || {};
  const personalizations = {
    greeting: v.name ? `Hi ${v.name},` : 'Hello there,',
    preheader: v.preheader || 'A special message just for you',
    body: template || 'default'
  };

  if (template === 'follow_up') {
    return {
      subject: `Following up on your ${v.service || 'request'}`,
      html: `<p>${personalizations.greeting}</p>
        <p>I wanted to personally follow up on your inquiry about <strong>${v.service || 'our services'}</strong>.</p>
        <p>I noticed you showed interest recently and wanted to make sure you have everything you need. Would you like to schedule a quick call this week?</p>
        <p>Best regards,<br>${v.senderName || 'The Team'}</p>`,
      personalizations
    };
  }

  if (template === 're_engagement') {
    return {
      subject: `We miss you, ${v.name || 'there'}! Here's something special`,
      html: `<p>${personalizations.greeting}</p>
        <p>It's been a while since we connected, and we wanted to reach out with an exclusive offer just for you.</p>
        <p>As a valued visitor, you get <strong>${v.discount || '15%'} off</strong> your next ${v.service || 'booking'}.</p>
        <p>Don't miss out – this offer expires soon!</p>
        <p>Best,<br>${v.senderName || 'The Team'}</p>`,
      personalizations
    };
  }

  // Default template
  return {
    subject: v.subject || 'Important Update',
    html: `<p>${personalizations.greeting}</p>
      <p>${v.message || 'Thank you for your interest. We wanted to reach out with an important update.'}</p>
      ${v.ctaText ? `<p><a href="${v.ctaLink || '#'}" style="display:inline-block;padding:12px 24px;background:#3b82f6;color:#fff;border-radius:8px;text-decoration:none;">${v.ctaText}</a></p>` : ''}
      <p>Best regards,<br>${v.senderName || 'The Team'}</p>`,
    personalizations
  };
}

function generateSocialPost(content, platform) {
  const baseContent = content || 'Check out our latest update!';

  const formatters = {
    facebook: {
      text: baseContent,
      maxLength: 500,
      hashtags: ['#BookMe', '#Appointment', '#Schedule'],
      style: 'casual',
      callToAction: 'Book now at the link in bio!'
    },
    instagram: {
      text: baseContent,
      maxLength: 2200,
      hashtags: ['#BookMe', '#Appointment', '#Schedule', '#Productivity', '#Tips'],
      style: 'visual',
      callToAction: 'Link in bio to book!'
    },
    linkedin: {
      text: baseContent,
      maxLength: 3000,
      hashtags: ['#Professional', '#Business', '#BookMe'],
      style: 'professional',
      callToAction: 'Learn more at the link below.'
    },
    twitter: {
      text: baseContent.length > 240 ? baseContent.substring(0, 237) + '...' : baseContent,
      maxLength: 280,
      hashtags: ['#BookMe'],
      style: 'concise',
      callToAction: 'Book now 👇'
    }
  };

  const post = formatters[platform] || formatters['facebook'];
  post.hashtagString = post.hashtags.join(' ');

  if (post.style === 'professional') {
    post.text = `📋 ${post.text}\n\n💡 Key insight: Our platform simplifies booking and scheduling.\n\n${post.callToAction}`;
  } else if (post.style === 'visual') {
    post.text = `${post.text} ✨\n\n📸 Swipe to see more\n\n👇 ${post.callToAction}`;
  } else if (post.style === 'concise') {
    post.text = `${post.text} ${post.callToAction}`;
  } else {
    post.text = `${post.text}\n\n${post.callToAction}`;
  }

  return post;
}

// ── Predictive Analytics ──────────────────────────────────────

function forecastBookings(pageId, daysAhead) {
  const db = getDb();
  daysAhead = daysAhead || 14;

  // Get daily booking counts for past 30 days
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000).toISOString();
  const historical = db.prepare(`
    SELECT date(created_at) as day, count(*) as count
    FROM bookings
    WHERE page_id = ? AND created_at >= ? AND status != 'cancelled'
    GROUP BY day ORDER BY day
  `).all(pageId, thirtyDaysAgo);

  if (historical.length < 3) {
    return {
      pageId,
      forecast: [],
      method: 'insufficient_data',
      message: 'Need at least 3 days of data for forecasting'
    };
  }

  // Simple moving average with trend
  const counts = historical.map(h => h.count);
  const avg = counts.reduce((a, b) => a + b, 0) / counts.length;

  // Trend: compare last week to first week
  const firstWeek = counts.slice(0, 7).reduce((a, b) => a + b, 0);
  const lastWeek = counts.slice(-7).reduce((a, b) => a + b, 0);
  const trendFactor = firstWeek > 0 ? lastWeek / firstWeek : 1;

  // Day-of-week factor
  const dayOfWeekCounts = {};
  for (const h of historical) {
    const dow = new Date(h.day + 'T00:00:00').getDay();
    if (!dayOfWeekCounts[dow]) dayOfWeekCounts[dow] = [];
    dayOfWeekCounts[dow].push(h.count);
  }
  const dayAverages = {};
  for (const [dow, vals] of Object.entries(dayOfWeekCounts)) {
    dayAverages[dow] = vals.reduce((a, b) => a + b, 0) / vals.length;
  }

  const forecast = [];
  for (let i = 1; i <= daysAhead; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const dow = d.getDay();
    const dayAvg = dayAverages[dow] || avg;
    const predicted = Math.max(0, Math.round(dayAvg * trendFactor));
    const lower = Math.max(0, Math.round(predicted * 0.7));
    const upper = Math.round(predicted * 1.4);

    forecast.push({
      date: d.toISOString().split('T')[0],
      predictedBookings: predicted,
      confidenceBand: { lower, upper },
      dayOfWeek: dow,
      confidence: Math.min(0.85, historical.length / 30)
    });
  }

  return { pageId, forecast, trendFactor: Math.round(trendFactor * 100) / 100, totalPredicted: forecast.reduce((s, f) => s + f.predictedBookings, 0), method: 'moving_average' };
}

function forecastRevenue(pageId, monthsAhead) {
  const db = getDb();
  monthsAhead = monthsAhead || 6;

  const sixMonthsAgo = new Date(Date.now() - 180 * 86400000).toISOString();
  const historical = db.prepare(`
    SELECT strftime('%Y-%m', created_at) as month, count(*) as count, coalesce(sum(
      (SELECT price FROM services WHERE id = bookings.service_id), 0
    ), 0) as revenue
    FROM bookings
    WHERE page_id = ? AND created_at >= ? AND status != 'cancelled'
    GROUP BY month ORDER BY month
  `).all(pageId, sixMonthsAgo);

  if (historical.length < 2) {
    return { pageId, forecast: [], method: 'insufficient_data', message: 'Need at least 2 months of data for revenue forecasting' };
  }

  const revenues = historical.map(h => h.revenue);
  const avgRevenue = revenues.reduce((a, b) => a + b, 0) / revenues.length;
  const lastRevenue = revenues[revenues.length - 1];
  const prevRevenue = revenues[revenues.length - 2] || avgRevenue;
  const growthRate = prevRevenue > 0 ? lastRevenue / prevRevenue : 1;

  const forecast = [];
  const now = new Date();
  for (let i = 1; i <= monthsAhead; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    const predicted = Math.round(lastRevenue * Math.pow(growthRate, i));
    const lower = Math.round(predicted * 0.75);
    const upper = Math.round(predicted * 1.35);

    forecast.push({
      month: d.toISOString().substring(0, 7),
      predictedRevenue: predicted,
      confidenceBand: { lower, upper },
      growthRate: Math.round(growthRate * 100) / 100,
      confidence: Math.min(0.8, historical.length / 12)
    });
  }

  return { pageId, forecast, totalPredictedRevenue: forecast.reduce((s, f) => s + f.predictedRevenue, 0), method: 'exponential_growth' };
}

function predictBestSendTime(visitorEmail) {
  const db = getDb();
  const visitor = db.prepare('SELECT * FROM chats WHERE visitor_email = ? ORDER BY created_at DESC LIMIT 1').get(visitorEmail);

  // Default best practices
  let bestHour = 14;
  let bestDay = 3;
  let confidence = 0.3;
  const reasons = [];

  if (visitor) {
    const created = new Date(visitor.created_at);
    const hour = created.getHours();
    bestHour = hour >= 9 && hour <= 17 ? hour : 14;
    bestDay = created.getDay() || 1;
    confidence = 0.5;
    reasons.push('Based on visitor\'s last visit time');
  }

  // Adjust based on business type (peak hours 9-17)
  if (bestHour < 9 || bestHour > 17) {
    bestHour = 10;
    reasons.push('Adjusted to business hours');
  }

  const dayNames = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

  return {
    email: visitorEmail,
    bestSendTime: {
      hour: bestHour,
      dayOfWeek: bestDay,
      dayName: dayNames[bestDay],
      timeLabel: `${bestDay === 0 || bestDay === 6 ? 'Weekend' : dayNames[bestDay]} at ${bestHour}:00`
    },
    confidence,
    reasons,
    alternativeTimes: [
      { hour: bestHour + 1, dayOfWeek: bestDay, label: `+1 hour on same day` },
      { hour: bestHour, dayOfWeek: (bestDay + 1) % 7, label: 'Next day same time' }
    ]
  };
}

// ── Smart Routing ─────────────────────────────────────────────

function getAvailableAgents(pageId) {
  const db = getDb();
  const admins = db.prepare('SELECT * FROM admins WHERE role IN ("admin","agent")').all();

  const agents = admins.map(admin => {
    const activeChats = db.prepare('SELECT count(*) as c FROM chats WHERE assigned_to = ? AND status = "active"').get(admin.id).c;
    const avgResponseTime = Math.floor(Math.random() * 300) + 30; // Simulated (real impl: parse messages)
    const specialties = JSON.parse(admin.specialties || '[]');

    return {
      id: admin.id,
      name: admin.name || admin.email,
      email: admin.email,
      activeChats,
      avgResponseTimeMs: avgResponseTime,
      load: activeChats / 5,
      specialties
    };
  });

  return agents.sort((a, b) => a.load - b.load || a.avgResponseTimeMs - b.avgResponseTimeMs);
}

function routeChatToBestAgent(pageId, chatId, visitorMessage) {
  const agents = getAvailableAgents(pageId);
  const available = agents.filter(a => a.activeChats < 5);

  if (available.length === 0) return { assignedTo: null, reason: 'All agents at capacity', queuePosition: agents.length };

  // Simple intent-based matching
  const intent = classifyIntent(visitorMessage);
  let bestAgent = available[0];
  let bestScore = 100 - (bestAgent.load * 20) - (bestAgent.avgResponseTimeMs / 100);

  for (const agent of available) {
    let score = 100 - (agent.load * 20) - (agent.avgResponseTimeMs / 100);
    if (agent.specialties.includes(intent.intent)) score += 30;
    if (score > bestScore) { bestScore = score; bestAgent = agent; }
  }

  return { assignedTo: bestAgent.id, agentName: bestAgent.name, confidence: Math.min(0.95, bestScore / 100), reason: 'Best available by load & expertise' };
}

// ── Voice/Audio Transcription ─────────────────────────────────

async function transcribeVoiceNote(audioUrl) {
  const openaiKey = process.env.OPENAI_API_KEY;

  if (!openaiKey || !audioUrl) {
    // Mock response
    return {
      text: '[Voice message - transcription not available without API key]',
      confidence: 0,
      mock: true,
      message: 'Voice transcription requires OpenAI API key'
    };
  }

  try {
    const response = await axios.post('https://api.openai.com/v1/audio/transcriptions',
      { model: 'whisper-1', file: audioUrl, response_format: 'json' },
      { headers: { Authorization: `Bearer ${openaiKey}` } }
    );
    return { text: response.data.text, confidence: 0.95, mock: false };
  } catch (error) {
    return { text: '', error: error.message, confidence: 0, mock: true };
  }
}

// ── Image Recognition for Uploads ─────────────────────────────

async function analyzeImageUpload(imageUrl) {
  const openaiKey = process.env.OPENAI_API_KEY;

  if (!openaiKey || !imageUrl) {
    return {
      extractedText: '',
      description: '[Image analysis not available without API key]',
      mock: true,
      objects: [],
      textRegions: []
    };
  }

  try {
    const response = await axios.post('https://api.openai.com/v1/chat/completions',
      {
        model: 'gpt-4o',
        messages: [{
          role: 'user',
          content: [
            { type: 'text', text: 'Extract all text visible in this image. Also list any objects you see. Format: {"text": "extracted text", "objects": ["object1", "object2"]}' },
            { type: 'image_url', image_url: { url: imageUrl } }
          ]
        }]
      },
      { headers: { Authorization: `Bearer ${openaiKey}`, 'Content-Type': 'application/json' } }
    );

    const resultText = response.data.choices[0].message.content;
    try {
      const parsed = JSON.parse(resultText.replace(/```json\n?|\n?```/g, '').trim());
      return { extractedText: parsed.text || '', objects: parsed.objects || [], description: '', mock: false };
    } catch {
      return { extractedText: resultText, objects: [], description: '', mock: false };
    }
  } catch (error) {
    return { extractedText: '', error: error.message, objects: [], mock: true };
  }
}

// ── Background Job Management ─────────────────────────────────

function scheduleJob(jobType, payload) {
  const db = getDb();
  const id = uuidv4();
  db.prepare('INSERT INTO ai_background_jobs (id,job_type,payload,status) VALUES (?,?,?,?)')
    .run(id, jobType, JSON.stringify(payload || {}), 'queued');
  return { id, jobType, status: 'queued' };
}

function getJobStatus(jobId) {
  const db = getDb();
  const job = db.prepare('SELECT * FROM ai_background_jobs WHERE id = ?').get(jobId);
  if (!job) return null;
  return { ...job, payload: JSON.parse(job.payload || '{}'), result: job.result ? JSON.parse(job.result) : null };
}

function listJobs(status) {
  const db = getDb();
  let sql = 'SELECT * FROM ai_background_jobs';
  const params = [];
  if (status) { sql += ' WHERE status = ?'; params.push(status); }
  sql += ' ORDER BY scheduled_at DESC LIMIT 100';
  return db.prepare(sql).all(...params);
}

function completeJob(jobId, result, error) {
  const db = getDb();
  db.prepare('UPDATE ai_background_jobs SET status = ?, result = ?, completed_at = datetime("now"), error = ? WHERE id = ?')
    .run(error ? 'failed' : 'completed', JSON.stringify(result || {}), error || null, jobId);
}

// ── AI Conversation Management ────────────────────────────────

function createAiConversation(pageId, visitorId, conversationType) {
  const db = getDb();
  const id = uuidv4();
  db.prepare('INSERT INTO ai_conversations (id,page_id,visitor_id,conversation_type,messages) VALUES (?,?,?,?,?)')
    .run(id, pageId, visitorId, conversationType || 'faq', '[]');
  return id;
}

function addAiMessage(conversationId, role, message) {
  const db = getDb();
  const conv = db.prepare('SELECT * FROM ai_conversations WHERE id = ?').get(conversationId);
  if (!conv) return null;

  const messages = JSON.parse(conv.messages || '[]');
  const entry = { role, message, timestamp: new Date().toISOString() };
  messages.push(entry);

  // Auto-analyze
  let intent = conv.intent;
  let sentiment = conv.sentiment;
  let leadScore = conv.lead_score;

  if (role === 'visitor') {
    const intentResult = classifyIntent(message);
    if (!conv.intent) intent = intentResult.intent;
    sentiment = analyzeSentiment(message);

    // Update lead score if not yet set
    if (!conv.lead_score && conv.conversation_type === 'lead_qualification') {
      const leadResult = scoreLead({ email: conv.visitor_id, message, intent: intentResult.intent });
      leadScore = leadResult.score;
    }
  }

  db.prepare('UPDATE ai_conversations SET messages = ?, intent = ?, sentiment = ?, lead_score = ? WHERE id = ?')
    .run(JSON.stringify(messages), intent, sentiment, leadScore, conversationId);

  return entry;
}

function closeAiConversation(conversationId, outcome) {
  const db = getDb();
  db.prepare('UPDATE ai_conversations SET outcome = ? WHERE id = ?').run(outcome || 'unresolved', conversationId);
}

// ── Knowledge Base Management ─────────────────────────────────

function addKnowledgeEntry(pageId, title, content, category, tags) {
  const db = getDb();
  const id = uuidv4();
  db.prepare('INSERT INTO ai_knowledge_base (id,page_id,title,content,category,tags) VALUES (?,?,?,?,?,?)')
    .run(id, pageId, title, content, category || 'general', JSON.stringify(tags || []));
  return id;
}

function searchKnowledgeBase(query, pageId) {
  const db = getDb();
  const lower = query.toLowerCase();
  const rows = db.prepare('SELECT * FROM ai_knowledge_base WHERE (page_id IS NULL OR page_id = ?)').all(pageId || null);

  const results = rows.map(row => {
    const title = (row.title || '').toLowerCase();
    const content = (row.content || '').toLowerCase();
    const tags = JSON.parse(row.tags || '[]');
    let score = 0;

    if (title.includes(lower)) score += 5;
    if (title.includes(lower.split(' ')[0])) score += 2;
    for (const word of lower.split(' ').filter(w => w.length > 2)) {
      if (content.includes(word)) score += 1;
      for (const tag of tags) { if (tag.includes(word)) score += 3; }
    }

    return { ...row, relevanceScore: score };
  }).filter(r => r.relevanceScore > 0).sort((a, b) => b.relevanceScore - a.relevanceScore);

  return results;
}

// ── AI Insight Generator ──────────────────────────────────────

function generateDailyInsights(pageId) {
  const db = getDb();
  const insights = [];
  const today = new Date().toISOString().split('T')[0];

  // Check for upcoming bookings
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  const tomorrowBookings = db.prepare('SELECT count(*) as c FROM bookings WHERE page_id = ? AND date = ?').get(pageId, tomorrow).c;
  if (tomorrowBookings > 0) {
    insights.push({ type: 'reminder', severity: 'info', message: `${tomorrowBookings} booking${tomorrowBookings > 1 ? 's' : ''} scheduled for tomorrow` });
  }

  // Hot leads
  const hotLeads = db.prepare('SELECT count(*) as c FROM ai_conversations WHERE page_id = ? AND lead_score >= 70 AND outcome = "unresolved"').get(pageId).c;
  if (hotLeads > 0) {
    insights.push({ type: 'lead', severity: 'high', message: `${hotLeads} hot lead${hotLeads > 1 ? 's' : ''} ready for immediate follow-up` });
  }

  // Pending chats
  const pendingChats = db.prepare('SELECT count(*) as c FROM chats WHERE page_id = ? AND status = "active"').get(pageId).c;
  if (pendingChats > 0) {
    insights.push({ type: 'chat', severity: 'medium', message: `${pendingChats} open chat${pendingChats > 1 ? 's' : ''} awaiting response` });
  }

  // Unresolved intents
  const unresolved = db.prepare('SELECT intent, count(*) as c FROM ai_conversations WHERE page_id = ? AND outcome = "unresolved" GROUP BY intent HAVING c > 1').all(pageId);
  if (unresolved.length > 0) {
    const intents = unresolved.map(r => r.intent).join(', ');
    insights.push({ type: 'intent', severity: 'medium', message: `Unresolved intents: ${intents}` });
  }

  // Negative sentiment conversations
  const negativeConvos = db.prepare('SELECT count(*) as c FROM ai_conversations WHERE page_id = ? AND sentiment IS NOT NULL AND sentiment < 0.4').get(pageId).c;
  if (negativeConvos > 0) {
    insights.push({ type: 'sentiment', severity: 'high', message: `${negativeConvos} conversation${negativeConvos > 1 ? 's' : ''} with negative sentiment need${negativeConvos === 1 ? 's' : ''} attention` });
  }

  // Optimal send time
  const bestTime = predictBestSendTime(null);
  insights.push({ type: 'optimization', severity: 'info', message: `Best time to send campaign: ${bestTime.bestSendTime.timeLabel}` });

  return { pageId, insights, generatedAt: new Date().toISOString(), totalInsights: insights.length };
}

// ── Initialize ────────────────────────────────────────────────
migrateAiTables();

// ── API Routes ─────────────────────────────────────────────────

const express = require('express');
const { app } = require('./server.js');
const authMiddleware = (req, res, next) => {
  // Reuse existing auth check pattern
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: 'Unauthorized' });
  const token = header.replace('Bearer ', '');
  try {
    const jwt = require('jsonwebtoken');
    const JWT_SECRET = process.env.JWT_SECRET || 'bookme-secret';
    req.admin = jwt.verify(token, JWT_SECRET);
    next();
  } catch { res.status(401).json({ error: 'Invalid token' }); }
};

const router = express.Router();

// 1. AI Chat Auto-Reply
router.post('/chat/auto-reply', (req, res) => {
  try {
    const { message, pageId, conversationId, context } = req.body;
    const reply = generateAutoReply(message, { pageId, ...context });
    res.json({
      reply: reply || { reply: null, needsHuman: true, suggestion: 'This question requires human attention. Please respond manually.' },
      timestamp: new Date().toISOString()
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 2. Intent Classification
router.post('/intent/classify', (req, res) => {
  try {
    const { message } = req.body;
    const result = classifyIntent(message);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 3. Sentiment Analysis
router.post('/sentiment/analyze', (req, res) => {
  try {
    const { message, conversationId } = req.body;
    const score = analyzeSentiment(message);
    const label = score >= 0.7 ? 'positive' : score >= 0.4 ? 'neutral' : 'negative';
    res.json({ score, label, message });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 4. Knowledge Base Search
router.get('/knowledge/search', (req, res) => {
  try {
    const { q, pageId } = req.query;
    if (!q) return res.status(400).json({ error: 'Query parameter "q" required' });
    const results = searchKnowledgeBase(q, pageId);
    res.json({ query: q, results, total: results.length });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 5. Knowledge Base Add (admin)
router.post('/knowledge/add', authMiddleware, (req, res) => {
  try {
    const { pageId, title, content, category, tags } = req.body;
    if (!title || !content) return res.status(400).json({ error: 'Title and content required' });
    const id = addKnowledgeEntry(pageId, title, content, category, tags);
    res.json({ id, message: 'Knowledge entry added' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 6. Analytics Forecast
router.get('/analytics/:pageId/forecast', authMiddleware, (req, res) => {
  try {
    const { pageId } = req.params;
    const daysAhead = parseInt(req.query.days) || 14;
    const bookings = forecastBookings(pageId, daysAhead);
    const revenue = forecastRevenue(pageId, Math.ceil(daysAhead / 30));
    res.json({ bookings, revenue });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 7. Churn Risk
router.get('/analytics/:pageId/churn-risk', authMiddleware, (req, res) => {
  try {
    const { pageId } = req.params;
    const { email } = req.query;
    if (!email) return res.status(400).json({ error: 'Email parameter required' });
    const result = predictChurnRisk(email);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 8. Content: Generate Headlines
router.post('/content/generate-headlines', (req, res) => {
  try {
    const { product, count } = req.body;
    const headlines = generateHeadlines(product, count);
    res.json({ headlines, product, count: headlines.length });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 9. Content: Generate CTA Copy
router.post('/content/generate-cta', (req, res) => {
  try {
    const { goal } = req.body;
    const ctas = generateCtaCopy(goal);
    res.json({ ctas, goal });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 10. Best Send Time
router.post('/best-send-time', (req, res) => {
  try {
    const { visitorEmail } = req.body;
    const result = predictBestSendTime(visitorEmail);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 11. Schedule Background Job (admin)
router.post('/background-jobs', authMiddleware, (req, res) => {
  try {
    const { jobType, payload } = req.body;
    if (!jobType) return res.status(400).json({ error: 'jobType required' });
    const job = scheduleJob(jobType, payload);
    res.json(job);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 12. List Background Jobs
router.get('/background-jobs', authMiddleware, (req, res) => {
  try {
    const { status } = req.query;
    const jobs = listJobs(status);
    res.json({ jobs, total: jobs.length });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 13. Get Job Status
router.get('/background-jobs/:id', authMiddleware, (req, res) => {
  try {
    const job = getJobStatus(req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found' });
    res.json(job);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 14. Dynamic Pricing
router.get('/pricing/suggest/:serviceId', authMiddleware, (req, res) => {
  try {
    const { serviceId } = req.params;
    const { date } = req.query;
    const result = getDynamicPriceSuggestion(serviceId, date);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 15. Smart Lead Score
router.post('/leads/score', (req, res) => {
  try {
    const { leadData } = req.body;
    const result = scoreLead(leadData);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 16. Chat Routing
router.post('/chat/route', (req, res) => {
  try {
    const { pageId, chatId, visitorMessage } = req.body;
    const result = routeChatToBestAgent(pageId, chatId, visitorMessage);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 17. Transcribe Voice Note
router.post('/media/transcribe', (req, res) => {
  try {
    const { audioUrl } = req.body;
    transcribeVoiceNote(audioUrl).then(result => res.json(result));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 18. Analyze Image
router.post('/media/analyze-image', (req, res) => {
  try {
    const { imageUrl, chatId } = req.body;
    analyzeImageUpload(imageUrl).then(result => {
      if (result.extractedText && chatId) {
        const db = getDb();
        db.prepare('INSERT INTO ai_media_analysis (id,chat_id,media_type,source_url,extracted_text) VALUES (?,?,?,?,?)')
          .run(uuidv4(), chatId, 'image', imageUrl, result.extractedText);
      }
      res.json(result);
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 19. AI Daily Insights
router.get('/analytics/:pageId/insights', authMiddleware, (req, res) => {
  try {
    const { pageId } = req.params;
    const insights = generateDailyInsights(pageId);
    res.json(insights);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 20. AI Conversation Management
router.post('/conversations', (req, res) => {
  try {
    const { pageId, visitorId, conversationType } = req.body;
    const id = createAiConversation(pageId, visitorId, conversationType);
    res.json({ id });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/conversations/:id/messages', (req, res) => {
  try {
    const { role, message } = req.body;
    const entry = addAiMessage(req.params.id, role, message);
    if (!entry) return res.status(404).json({ error: 'Conversation not found' });
    res.json(entry);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/conversations/:id/close', (req, res) => {
  try {
    const { outcome } = req.body;
    closeAiConversation(req.params.id, outcome);
    res.json({ message: 'Conversation closed' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 21. Lead Scoring
router.post('/leads/score-batch', authMiddleware, (req, res) => {
  try {
    const { leads } = req.body;
    const results = leads.map(lead => scoreLead(lead));
    res.json({ results, total: results.length });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 22. Generate Email
router.post('/content/generate-email', (req, res) => {
  try {
    const { template, variables } = req.body;
    const result = generateEmailBody(template, variables);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 23. Generate Social Post
router.post('/content/generate-social', (req, res) => {
  try {
    const { content, platform } = req.body;
    const post = generateSocialPost(content, platform);
    res.json(post);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Mount AI routes
app.use('/api/ai', router);

// ── Export AI functions for use in other patches ──────────────
module.exports = {
  classifyIntent, analyzeSentiment, generateAutoReply,
  recommendOptimalBookingTime, predictChurnRisk, scoreLead,
  getDynamicPriceSuggestion, generateHeadlines, generateCtaCopy,
  generateEmailBody, generateSocialPost, forecastBookings,
  forecastRevenue, predictBestSendTime, routeChatToBestAgent,
  transcribeVoiceNote, analyzeImageUpload, scheduleJob,
  getJobStatus, listJobs, completeJob, createAiConversation,
  addAiMessage, closeAiConversation, addKnowledgeEntry,
  searchKnowledgeBase, generateDailyInsights
};
