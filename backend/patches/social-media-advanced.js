// ============================================================
//  BOOKME BACKEND — Social Media Advanced Module
// ============================================================
//  AI-powered social media automation: auto-replies, comment
//  moderation, DM flows, lead nurturing, impressions tracking,
//  sentiment analysis, competitor benchmarking, content AI,
//  workflow automation, webhook receivers, reporting insights.
// ============================================================

'use strict';

const { v4: uuidv4 } = require('uuid');

// ============================================================
//  INDUSTRY KNOWLEDGE BASE
// ============================================================
const INDUSTRY_AUTO_REPLIES = {
  ecommerce_retail: {
    greeting: 'Thanks for reaching out! 🛍️ Check our latest collection at {link}',
    follow_up: 'Did you get a chance to see our new arrivals?',
    abandoned_cart: 'Your cart is waiting! Complete purchase: {link}'
  },
  healthcare_pharma: {
    greeting: 'Hello! For medical queries, please consult a doctor. For medication info, visit {link}',
    follow_up: 'How are you feeling today? Remember to take your medication on time.',
    emergency: 'For medical emergencies, please call your local emergency number immediately.'
  },
  real_estate: {
    greeting: 'Thanks for your interest in {project}! Site visits available daily. Book: {link}',
    follow_up: 'Have you finalized your {property_type} decision?'
  },
  hospitality_hotels: {
    greeting: 'Welcome! Book your stay at {hotel}: {link}',
    follow_up: 'How was your experience with us?'
  },
  food_beverage: {
    greeting: 'Thanks for ordering! Estimated delivery: 30 mins',
    follow_up: 'How was your meal? Rate us: {link}'
  },
  education_edtech: {
    greeting: 'Welcome! Join our free demo class: {link}',
    follow_up: 'Have you started your {course} trial?'
  },
  automotive: {
    greeting: 'Thanks! Book your test drive: {link}',
    follow_up: 'Looking forward to delivering your new {vehicle}'
  },
  banking_fintech: {
    greeting: 'Secure your account in minutes: {link}',
    follow_up: 'Your application status: in progress'
  },
  insurance: {
    greeting: 'Get instant quote: {link}',
    follow_up: 'Your policy renews in {days} days. Renew now.'
  },
  ngo_social: {
    greeting: 'Thank you for supporting our cause! Every contribution matters 💝',
    follow_up: 'See how your donation helped: {impact_report}'
  }
};

const AI_PERSONAS = {
  friendly: 'Warm, casual, uses emojis',
  professional: 'Formal, clear, business-appropriate',
  playful: 'Fun, energetic, casual',
  expert: 'Knowledgeable, helpful, technical where appropriate',
  empathetic: 'Caring, understanding, supportive'
};

const SPAM_PATTERNS = [
  /buy\s+followers/i, /free\s+\$+/, /click\s+here/i, /make\s+money\s+fast/i,
  /congratulations\s+you\s+won/i, /winner\s+selected/i, /limited\s+time\s+offer/i,
  /act\s+now/i, /earn\s+\$\d+/i, /work\s+from\s+home/i, /bitcoin/i,
  /crypto\s+investment/i, /loan\s+approved/i, /weight\s+loss/i,
  /\bhttps?:\/\/[^\s]{30,}\b/i
];

const TOXIC_PATTERNS = [
  /\b(stupid|idiot|moron|dumb|hate\s+you|kill\s+yourself|kys)\b/i
];

const INDUSTRY_HASHTAG_POOLS = {
  ecommerce_retail: ['#ShopNow', '#NewArrival', '#FashionFinds', '#DealOfTheDay', '#Trending', '#Sale', '#StyleInspo', '#MustHave'],
  healthcare_pharma: ['#HealthTips', '#Wellness', '#HealthyLiving', '#MedicalCare', '#PreventiveCare', '#StayHealthy'],
  real_estate: ['#RealEstate', '#NewHome', '#Property', '#DreamHome', '#HouseHunting', '#Investment', '#HomeDecor'],
  hospitality_hotels: ['#Travel', '#HotelLife', '#Vacation', '#Staycation', '#Explore', '#Wanderlust', '#HotelView'],
  food_beverage: ['#Foodie', '#Delicious', '#FoodPhotography', '#Yum', '#Restaurant', '#FreshFood', '#TasteTest'],
  education_edtech: ['#LearnOnline', '#EdTech', '#SkillUp', '#EducationMatters', '#FutureReady', '#OnlineLearning'],
  automotive: ['#AutoLove', '#NewCar', '#TestDrive', '#CarLife', '#Driving', '#Vehicle', '#AutoDesign'],
  banking_fintech: ['#DigitalBanking', '#FinTech', '#SmartFinance', '#SecurePayments', '#BankingMadeEasy'],
  insurance: ['#InsuranceMatters', '#ProtectYourFuture', '#SecureLife', '#InsurancePlan', '#FamilySecurity'],
  ngo_social: ['#MakeADifference', '#GiveBack', '#SupportCause', '#Impact', '#Charity', '#ChangeMakers', '#Hope']
};

const INDUSTRY_CAPTION_TEMPLATES = {
  ecommerce_retail: [
    '✨ Introducing our latest {product_type}! {emoji} Shop now and elevate your style. Link in bio!',
    '🔥 Hot deal alert! Grab {product_type} at {discount}% off. Hurry, limited stock!',
    '💫 {product_type} just dropped and it\'s selling fast. Don\'t miss out!'
  ],
  healthcare_pharma: [
    '💊 Your health matters! Here\'s a quick tip for {health_topic}. Stay well!',
    '🏥 Learn more about {health_topic} and how to stay informed. Your wellness journey starts here.',
    '💪 {health_topic} awareness starts with knowledge. Here\'s what you need to know today.'
  ],
  real_estate: [
    '🏡 Dreaming of a new home? Explore {project} — where luxury meets comfort.',
    '🔑 Ready to make your move? {property_type} available now. Schedule a visit!',
    '🌟 Your dream {property_type} awaits. Discover what makes {project} special.'
  ],
  food_beverage: [
    '🍕 Fresh and delicious! Order now and get it delivered to your doorstep.',
    '😋 Craving something special? Our {food_item} is the answer.',
    '🍔 Meal time just got better! Check out today\'s special.'
  ],
  education_edtech: [
    '📚 Unlock your potential with our {course} course. Start learning today!',
    '🎓 Skill up for the future. Join {course} — free demo class available.',
    '💡 Learn {skill_topic} at your own pace. Expert instructors, flexible schedules.'
  ]
};

const INDUSTRY_AVG_ENGAGEMENT = {
  ecommerce_retail: 1.8, healthcare_pharma: 2.1, real_estate: 1.5,
  hospitality_hotels: 2.5, food_beverage: 3.2, education_edtech: 2.8,
  automotive: 1.9, banking_fintech: 1.2, insurance: 1.4, ngo_social: 2.0
};

// ============================================================
//  DATABASE SCHEMA
// ============================================================
function schema() {
  return `
-- AI Auto-Replies
CREATE TABLE IF NOT EXISTS sm_auto_replies (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  name TEXT NOT NULL,
  trigger_type TEXT NOT NULL,
  trigger_keywords TEXT DEFAULT '[]',
  platforms TEXT DEFAULT '[]',
  response_type TEXT DEFAULT 'text',
  response_content TEXT DEFAULT '',
  quick_replies TEXT DEFAULT '[]',
  match_type TEXT DEFAULT 'contains',
  ai_enabled INTEGER DEFAULT 0,
  ai_personality TEXT DEFAULT 'friendly',
  delay_seconds INTEGER DEFAULT 0,
  active INTEGER DEFAULT 1,
  impressions INTEGER DEFAULT 0,
  triggers INTEGER DEFAULT 0,
  conversions INTEGER DEFAULT 0,
  industry_key TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

-- Comment Moderation
CREATE TABLE IF NOT EXISTS sm_comment_moderation (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  platform_id TEXT,
  post_id TEXT,
  comment_id TEXT,
  author_name TEXT DEFAULT '',
  author_handle TEXT DEFAULT '',
  comment_text TEXT NOT NULL,
  sentiment_score REAL DEFAULT 0,
  sentiment_label TEXT DEFAULT 'neutral',
  toxicity_score REAL DEFAULT 0,
  spam_score REAL DEFAULT 0,
  language TEXT DEFAULT 'en',
  moderation_action TEXT DEFAULT 'pending',
  auto_action TEXT DEFAULT '',
  reply_text TEXT DEFAULT '',
  industry_key TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

-- DM Conversations
CREATE TABLE IF NOT EXISTS sm_dm_conversations (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  platform_id TEXT NOT NULL,
  conversation_id TEXT NOT NULL,
  customer_name TEXT DEFAULT '',
  customer_handle TEXT DEFAULT '',
  customer_id TEXT,
  contact_id TEXT,
  last_message TEXT DEFAULT '',
  last_message_at TEXT,
  unread_count INTEGER DEFAULT 0,
  status TEXT DEFAULT 'open',
  tags TEXT DEFAULT '[]',
  sentiment_avg REAL DEFAULT 0,
  messages_count INTEGER DEFAULT 0,
  agent_assigned TEXT DEFAULT '',
  auto_response_pending INTEGER DEFAULT 0,
  intent TEXT DEFAULT '',
  industry_key TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

-- DM Messages
CREATE TABLE IF NOT EXISTS sm_dm_messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL,
  sender TEXT NOT NULL,
  message_text TEXT NOT NULL,
  message_type TEXT DEFAULT 'text',
  attachments TEXT DEFAULT '[]',
  read_at TEXT,
  delivered_at TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Nurturing Sequences
CREATE TABLE IF NOT EXISTS sm_nurturing_sequences (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  trigger_event TEXT NOT NULL,
  platforms TEXT DEFAULT '[]',
  industry_key TEXT DEFAULT '',
  active INTEGER DEFAULT 1,
  total_enrolled INTEGER DEFAULT 0,
  total_completed INTEGER DEFAULT 0,
  total_converted INTEGER DEFAULT 0,
  conversion_rate REAL DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Nurturing Steps
CREATE TABLE IF NOT EXISTS sm_nurturing_steps (
  id TEXT PRIMARY KEY,
  sequence_id TEXT NOT NULL,
  step_order INTEGER NOT NULL,
  delay_hours INTEGER DEFAULT 24,
  channel TEXT NOT NULL,
  template_id TEXT,
  content TEXT DEFAULT '',
  conditions TEXT DEFAULT '{}',
  industry_key TEXT DEFAULT ''
);

-- Nurturing Enrollments
CREATE TABLE IF NOT EXISTS sm_nurturing_enrollments (
  id TEXT PRIMARY KEY,
  sequence_id TEXT NOT NULL,
  contact_id TEXT NOT NULL,
  customer_handle TEXT DEFAULT '',
  platform_id TEXT,
  current_step INTEGER DEFAULT 0,
  status TEXT DEFAULT 'active',
  enrolled_at TEXT DEFAULT (datetime('now')),
  last_action_at TEXT,
  converted INTEGER DEFAULT 0
);

-- Workflows
CREATE TABLE IF NOT EXISTS sm_workflows (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  trigger_event TEXT NOT NULL,
  trigger_conditions TEXT DEFAULT '{}',
  steps TEXT DEFAULT '[]',
  platforms TEXT DEFAULT '[]',
  active INTEGER DEFAULT 1,
  run_count INTEGER DEFAULT 0,
  success_count INTEGER DEFAULT 0,
  last_run_at TEXT,
  industry_key TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

-- Workflow Logs
CREATE TABLE IF NOT EXISTS sm_workflow_logs (
  id TEXT PRIMARY KEY,
  workflow_id TEXT NOT NULL,
  triggered_by TEXT DEFAULT '',
  input_data TEXT DEFAULT '{}',
  steps_executed TEXT DEFAULT '[]',
  status TEXT DEFAULT 'running',
  error_message TEXT DEFAULT '',
  duration_ms INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Impressions Tracking
CREATE TABLE IF NOT EXISTS sm_impressions (
  id TEXT PRIMARY KEY,
  post_id TEXT,
  campaign_id TEXT,
  platform_id TEXT NOT NULL,
  account_id TEXT,
  date TEXT NOT NULL,
  impressions INTEGER DEFAULT 0,
  reach INTEGER DEFAULT 0,
  frequency REAL DEFAULT 0,
  paid_impressions INTEGER DEFAULT 0,
  organic_impressions INTEGER DEFAULT 0,
  ctr REAL DEFAULT 0,
  cpm REAL DEFAULT 0,
  cpc REAL DEFAULT 0,
  spend REAL DEFAULT 0,
  currency TEXT DEFAULT 'INR'
);

-- Sentiment Tracking
CREATE TABLE IF NOT EXISTS sm_sentiment_tracking (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  platform_id TEXT,
  date TEXT NOT NULL,
  positive_count INTEGER DEFAULT 0,
  neutral_count INTEGER DEFAULT 0,
  negative_count INTEGER DEFAULT 0,
  positive_pct REAL DEFAULT 0,
  neutral_pct REAL DEFAULT 0,
  negative_pct REAL DEFAULT 0,
  avg_sentiment REAL DEFAULT 0,
  total_mentions INTEGER DEFAULT 0,
  top_positive_keywords TEXT DEFAULT '[]',
  top_negative_keywords TEXT DEFAULT '[]',
  industry_key TEXT DEFAULT ''
);

-- Competitor Benchmarks
CREATE TABLE IF NOT EXISTS sm_competitor_benchmarks (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  platform_id TEXT NOT NULL,
  competitor_handle TEXT NOT NULL,
  date TEXT NOT NULL,
  our_followers INTEGER DEFAULT 0,
  competitor_followers INTEGER DEFAULT 0,
  our_engagement REAL DEFAULT 0,
  competitor_engagement REAL DEFAULT 0,
  our_posts INTEGER DEFAULT 0,
  competitor_posts INTEGER DEFAULT 0,
  follower_gap_pct REAL DEFAULT 0,
  engagement_gap_pct REAL DEFAULT 0,
  industry_avg_engagement REAL DEFAULT 0
);

-- Competitor Posts
CREATE TABLE IF NOT EXISTS sm_competitor_posts (
  id TEXT PRIMARY KEY,
  competitor_handle TEXT NOT NULL,
  platform_id TEXT NOT NULL,
  post_url TEXT,
  post_text TEXT DEFAULT '',
  post_type TEXT DEFAULT '',
  media_url TEXT DEFAULT '',
  posted_at TEXT,
  likes INTEGER DEFAULT 0,
  comments INTEGER DEFAULT 0,
  shares INTEGER DEFAULT 0,
  engagement_total INTEGER DEFAULT 0,
  engagement_rate REAL DEFAULT 0,
  sentiment TEXT DEFAULT 'neutral',
  detected_at TEXT DEFAULT (datetime('now'))
);

-- Content Suggestions
CREATE TABLE IF NOT EXISTS sm_content_suggestions (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  industry_key TEXT DEFAULT '',
  topic TEXT NOT NULL,
  caption_text TEXT DEFAULT '',
  hashtags TEXT DEFAULT '[]',
  alt_text TEXT DEFAULT '',
  best_platform TEXT DEFAULT '',
  estimated_engagement REAL DEFAULT 0,
  sentiment TEXT DEFAULT 'positive',
  selected INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Reports Insights
CREATE TABLE IF NOT EXISTS sm_reports_insights (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  report_type TEXT NOT NULL,
  period_start TEXT NOT NULL,
  period_end TEXT NOT NULL,
  ai_summary TEXT DEFAULT '',
  key_insights TEXT DEFAULT '[]',
  top_performing_posts TEXT DEFAULT '[]',
  recommendations TEXT DEFAULT '[]',
  anomalies TEXT DEFAULT '[]',
  predicted_next_period TEXT DEFAULT '{}',
  total_metrics TEXT DEFAULT '{}',
  generated_at TEXT DEFAULT (datetime('now'))
);

-- Webhook Events Log
CREATE TABLE IF NOT EXISTS sm_webhook_events (
  id TEXT PRIMARY KEY,
  platform_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  event_id TEXT,
  payload TEXT DEFAULT '{}',
  verified INTEGER DEFAULT 0,
  processed INTEGER DEFAULT 0,
  processing_result TEXT DEFAULT '',
  received_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_sm_auto_replies_page ON sm_auto_replies(page_id);
CREATE INDEX IF NOT EXISTS idx_sm_auto_replies_trigger ON sm_auto_replies(trigger_type);
CREATE INDEX IF NOT EXISTS idx_sm_comment_mod_page ON sm_comment_moderation(page_id);
CREATE INDEX IF NOT EXISTS idx_sm_comment_mod_post ON sm_comment_moderation(post_id);
CREATE INDEX IF NOT EXISTS idx_sm_comment_mod_action ON sm_comment_moderation(moderation_action);
CREATE INDEX IF NOT EXISTS idx_sm_dm_conv_page ON sm_dm_conversations(page_id);
CREATE INDEX IF NOT EXISTS idx_sm_dm_conv_platform ON sm_dm_conversations(platform_id);
CREATE INDEX IF NOT EXISTS idx_sm_dm_msg_conv ON sm_dm_messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_sm_nurt_seq_page ON sm_nurturing_sequences(page_id);
CREATE INDEX IF NOT EXISTS idx_sm_nurt_enroll_seq ON sm_nurturing_enrollments(sequence_id);
CREATE INDEX IF NOT EXISTS idx_sm_nurt_enroll_contact ON sm_nurturing_enrollments(contact_id);
CREATE INDEX IF NOT EXISTS idx_sm_workflow_page ON sm_workflows(page_id);
CREATE INDEX IF NOT EXISTS idx_sm_impressions_date ON sm_impressions(date);
CREATE INDEX IF NOT EXISTS idx_sm_impressions_post ON sm_impressions(post_id);
CREATE INDEX IF NOT EXISTS idx_sm_sentiment_page ON sm_sentiment_tracking(page_id);
CREATE INDEX IF NOT EXISTS idx_sm_competitor_page ON sm_competitor_benchmarks(page_id);
CREATE INDEX IF NOT EXISTS idx_sm_content_page ON sm_content_suggestions(page_id);
CREATE INDEX IF NOT EXISTS idx_sm_reports_page ON sm_reports_insights(page_id);
CREATE INDEX IF NOT EXISTS idx_sm_webhook_events ON sm_webhook_events(event_type);
`;
}

// ============================================================
//  SEED DATA
// ============================================================
function seed(db) {
  function uid(prefix) { return prefix + '-' + uuidv4().slice(0, 8); }
  const now = new Date().toISOString();

  function ins(table, obj) {
    const keys = Object.keys(obj);
    const vals = Object.values(obj);
    const placeholders = keys.map(() => '?').join(',');
    try {
      db.prepare(`INSERT OR IGNORE INTO ${table} (${keys.join(',')}) VALUES (${placeholders})`).run(...vals);
    } catch (_) { /* skip */ }
  }

  // Default auto-replies
  ins('sm_auto_replies', {
    id: uid('sar'), page_id: 'default',
    name: 'Welcome Greeting',
    trigger_type: 'comment',
    trigger_keywords: JSON.stringify(['hello', 'hi', 'hey', 'welcome']),
    platforms: JSON.stringify(['facebook', 'instagram', 'twitter']),
    response_type: 'text',
    response_content: 'Hey there! Thanks for reaching out! 😊 How can we help you today?',
    quick_replies: JSON.stringify(['Check our offers', 'Book a demo', 'Contact support']),
    match_type: 'contains',
    ai_enabled: 0, ai_personality: 'friendly',
    delay_seconds: 0, active: 1,
    impressions: 0, triggers: 0, conversions: 0,
    industry_key: '', created_at: now
  });

  ins('sm_auto_replies', {
    id: uid('sar'), page_id: 'default',
    name: 'DM Welcome Message',
    trigger_type: 'dm',
    trigger_keywords: JSON.stringify([]),
    platforms: JSON.stringify(['facebook', 'instagram', 'whatsapp']),
    response_type: 'text',
    response_content: 'Hi! Thanks for messaging us. One of our team members will get back to you shortly. In the meantime, check out our FAQ!',
    quick_replies: JSON.stringify(['View pricing', 'Book now', 'Talk to human']),
    match_type: 'always',
    ai_enabled: 0, ai_personality: 'friendly',
    delay_seconds: 0, active: 1,
    impressions: 0, triggers: 0, conversions: 0,
    industry_key: '', created_at: now
  });

  ins('sm_auto_replies', {
    id: uid('sar'), page_id: 'default',
    name: 'Lead Capture Reply',
    trigger_type: 'mention',
    trigger_keywords: JSON.stringify(['price', 'cost', 'pricing', 'how much']),
    platforms: JSON.stringify(['facebook', 'instagram', 'linkedin']),
    response_type: 'text',
    response_content: 'Our pricing starts at affordable rates! Drop us a DM for a personalized quote based on your needs.',
    quick_replies: JSON.stringify(['Get Quote', 'View Plans', 'Schedule Call']),
    match_type: 'contains',
    ai_enabled: 0, ai_personality: 'professional',
    delay_seconds: 5, active: 1,
    impressions: 0, triggers: 0, conversions: 0,
    industry_key: '', created_at: now
  });

  // Default nurturing sequence
  const seqId = uid('seq');
  ins('sm_nurturing_sequences', {
    id: seqId, page_id: 'default',
    name: 'New Follower Welcome',
    description: 'Welcome sequence for new social media followers',
    trigger_event: 'new_follower',
    platforms: JSON.stringify(['facebook', 'instagram', 'linkedin']),
    industry_key: '', active: 1,
    total_enrolled: 0, total_completed: 0, total_converted: 0,
    conversion_rate: 0, created_at: now
  });

  const steps = [
    { delay: 0, channel: 'dm', content: 'Welcome aboard! 🎉 Thanks for following us. Check out our latest content!' },
    { delay: 48, channel: 'comment_reply', content: 'Hope you\'re enjoying our content! What topics interest you most?' },
    { delay: 120, channel: 'dm', content: 'Here\'s a special offer just for you: 10% off your first order!' }
  ];
  steps.forEach((step, idx) => {
    ins('sm_nurturing_steps', {
      id: uid('ns'), sequence_id: seqId, step_order: idx + 1,
      delay_hours: step.delay, channel: step.channel,
      content: step.content, conditions: JSON.stringify({}), industry_key: ''
    });
  });
}

// ============================================================
//  HELPER FUNCTIONS
// ============================================================

function analyzeSentiment(text) {
  if (!text || typeof text !== 'string') return { score: 0, label: 'neutral' };

  const positiveWords = ['good', 'great', 'excellent', 'amazing', 'wonderful', 'love', 'happy', 'best',
    'fantastic', 'awesome', 'nice', 'beautiful', 'perfect', 'thank', 'thanks', 'helpful', 'recommend',
    'brilliant', 'outstanding', 'superb', 'delight', 'pleased', 'satisfied', 'impressive'];
  const negativeWords = ['bad', 'terrible', 'awful', 'horrible', 'worst', 'hate', 'poor', 'disappointing',
    'angry', 'frustrated', 'useless', 'waste', 'broken', 'slow', 'rude', 'worried', 'sad', 'never',
    'problem', 'issue', 'complaint', 'refund', 'scam', 'cheat', 'lies', 'worried'];
  const negationWords = ['not', 'no', 'never', 'neither', 'nobody', 'nowhere', 'nothing', 'nope', "don't", "won't", "can't"];

  const lower = text.toLowerCase();
  const words = lower.split(/[\s,.;:!?()[\]{}'"\/\\]+/);

  let posCount = 0, negCount = 0;
  let negateNext = false;

  for (const word of words) {
    if (negationWords.includes(word)) {
      negateNext = true;
      continue;
    }
    if (positiveWords.includes(word)) {
      if (negateNext) { negCount++; } else { posCount++; }
      negateNext = false;
    } else if (negativeWords.includes(word)) {
      if (negateNext) { posCount++; } else { negCount++; }
      negateNext = false;
    } else {
      negateNext = false;
    }
  }

  const total = posCount + negCount;
  const score = total > 0 ? +(posCount - negCount) / total : 0;
  const label = score > 0.3 ? 'positive' : score < -0.3 ? 'negative' : 'neutral';

  return { score, label, positiveWords: posCount, negativeWords: negCount };
}

function generateAutoReply(context, persona, aiEnabled) {
  const personaStyle = AI_PERSONAS[persona] || AI_PERSONAS.friendly;
  const industryKey = context.industry || '';
  const industry = INDUSTRY_AUTO_REPLIES[industryKey];

  if (aiEnabled) {
    const templates = {
      friendly: `Hey! 👋 Thanks for your message! ${industry ? industry.greeting.replace('{link}', '') : 'We appreciate you reaching out!'}`,
      professional: `Thank you for contacting us. We have received your inquiry and will respond promptly.`,
      playful: `Woohoo! 🎉 You found us! Let's chat — what's on your mind?`,
      expert: `Thank you for your inquiry. Based on your question, here's what I can help you with.`,
      empathetic: `We hear you and appreciate you reaching out. Let us help you with this.`
    };
    return templates[persona] || templates.friendly;
  }

  if (context.trigger === 'greeting' && industry) {
    return industry.greeting.replace('{link}', '').replace('{project}', 'us').replace('{property_type}', 'home').replace('{hotel}', 'our hotel');
  }
  if (context.trigger === 'follow_up' && industry) {
    return industry.follow_up.replace('{days}', '7').replace('{impact_report}', 'our impact page');
  }
  if (context.trigger === 'pricing') {
    return 'Thanks for your interest! Our pricing starts from affordable rates. Check our plans for details!';
  }
  if (context.trigger === 'support') {
    return 'We are here to help! Please provide more details about your issue and we will get back to you soon.';
  }
  if (context.trigger === 'complaint') {
    return 'We are sorry to hear about your experience. We take this seriously and will look into it. Please share more details.';
  }

  return 'Thank you for your message! We will get back to you shortly.';
}

function moderateComment(text) {
  if (!text || typeof text !== 'string') return { spamScore: 0, toxicityScore: 0, sentiment: 'neutral', suggestedAction: 'pending' };

  let spamScore = 0;
  let toxicityScore = 0;

  for (const pattern of SPAM_PATTERNS) {
    if (pattern.test(text)) spamScore += 25;
  }
  spamScore = Math.min(spamScore, 100);

  for (const pattern of TOXIC_PATTERNS) {
    if (pattern.test(text)) toxicityScore += 40;
  }
  toxicityScore = Math.min(toxicityScore, 100);

  if (text.length > 5000) spamScore += 10;
  if ((text.match(/[A-Z]/g) || []).length > text.length * 0.6) spamScore += 15;

  const sentiment = analyzeSentiment(text);

  let suggestedAction = 'pending';
  if (spamScore >= 70 || toxicityScore >= 60) suggestedAction = 'hidden';
  else if (spamScore >= 40 || toxicityScore >= 30) suggestedAction = 'flagged';
  else if (sentiment.label === 'negative' && sentiment.negativeWords > 3) suggestedAction = 'flagged';
  else if (spamScore === 0 && toxicityScore === 0) suggestedAction = 'approved';

  return {
    spamScore,
    toxicityScore,
    sentiment: sentiment.label,
    sentimentScore: sentiment.score,
    suggestedAction
  };
}

function generateContentSuggestion(topic, platform, industry) {
  const templates = INDUSTRY_CAPTION_TEMPLATES[industry] || INDUSTRY_CAPTION_TEMPLATES.ecommerce_retail;
  const hashtags = INDUSTRY_HASHTAG_POOLS[industry] || INDUSTRY_HASHTAG_POOLS.ecommerce_retail;

  const captionTemplate = templates[Math.floor(Math.random() * templates.length)];
  const emojis = ['✨', '🔥', '💫', '🎉', '💡', '📌', '🚀', '💪', '🌟', '🎯', '🏆', '📈'];
  const emoji = emojis[Math.floor(Math.random() * emojis.length)];

  const caption = captionTemplate
    .replace('{product_type}', topic)
    .replace('{health_topic}', topic)
    .replace('{skill_topic}', topic)
    .replace('{food_item}', topic)
    .replace('{course}', topic)
    .replace('{vehicle}', topic)
    .replace('{project}', topic)
    .replace('{property_type}', 'property')
    .replace('{hotel}', 'our hotel')
    .replace('{discount}', '20')
    .replace('{emoji}', emoji);

  const selectedHashtags = hashtags.slice(0, 4 + Math.floor(Math.random() * 3));
  const altText = `Image showing ${topic} - ${caption.replace(/[^\w\s]/g, '').substring(0, 100)}`;
  const estimatedEngagement = +(INDUSTRY_AVG_ENGAGEMENT[industry] || 2.0 + Math.random() * 1.5).toFixed(2);

  const platformMap = {
    instagram: 'Instagram', facebook: 'Facebook', linkedin: 'LinkedIn',
    twitter: 'Twitter', tiktok: 'TikTok', youtube: 'YouTube', pinterest: 'Pinterest'
  };

  return {
    caption_text: caption,
    hashtags: selectedHashtags,
    alt_text: altText,
    best_platform: platformMap[platform] || 'Instagram',
    estimated_engagement: estimatedEngagement,
    sentiment: 'positive'
  };
}

function calculateCompetitorGap(ourData, competitorData, industryAvg) {
  const followerGap = ourData.followers && competitorData.followers
    ? +((ourData.followers - competitorData.followers) / competitorData.followers * 100).toFixed(1)
    : 0;
  const engagementGap = ourData.engagement && competitorData.engagement
    ? +(ourData.engagement - competitorData.engagement).toFixed(1)
    : 0;
  const industryGap = ourData.engagement && industryAvg
    ? +(ourData.engagement - industryAvg).toFixed(1)
    : 0;

  return {
    follower_gap_pct: followerGap,
    engagement_gap_pct: engagementGap,
    industry_avg_engagement: industryAvg || 0,
    status: followerGap < -20 ? 'need_growth' : 'on_track',
    recommendation: engagementGap < 0
      ? 'Improve content strategy to match or exceed competitor engagement rates.'
      : 'Maintain current strategy — engagement is above competitor average.'
  };
}

function generateInsightsReport(period, industryKey) {
  const days = period === 'weekly' ? 7 : period === 'monthly' ? 30 : 7;
  const industryAvg = INDUSTRY_AVG_ENGAGEMENT[industryKey] || 2.0;

  const keyInsights = [
    { metric: 'total_impressions', value: Math.floor(10000 + Math.random() * 50000), trend: '+12%', impact: 'positive' },
    { metric: 'engagement_rate', value: +(industryAvg + (Math.random() - 0.5)).toFixed(2), trend: '+3.2%', impact: 'positive' },
    { metric: 'new_followers', value: Math.floor(50 + Math.random() * 200), trend: '+8%', impact: 'positive' },
    { metric: 'avg_response_time', value: Math.floor(2 + Math.random() * 15) + ' min', trend: '-5%', impact: 'positive' }
  ];

  const recommendations = [
    'Post more video content during peak hours (6-9 PM)',
    'Engage with top commenters within 1 hour of posting',
    'Increase hashtag diversity to reach wider audiences',
    'Consider A/B testing post captions for higher engagement'
  ];

  const anomalies = Math.random() > 0.6 ? [{
    type: 'engagement_spike',
    date: new Date(Date.now() - Math.random() * days * 86400000).toISOString().split('T')[0],
    description: 'Unusual spike in engagement detected — review top-performing content',
    severity: 'info'
  }] : [];

  return {
    period,
    ai_summary: `During the ${period} period, social media performance showed ${industryAvg > 2 ? 'strong' : 'moderate'} engagement with a positive growth trajectory. Key opportunities identified in content strategy and audience engagement timing.`,
    key_insights: keyInsights,
    recommendations,
    anomalies
  };
}

function buildNurturingStepOrder(steps) {
  if (!Array.isArray(steps)) return [];
  const sorted = [...steps].sort((a, b) => (a.step_order || 0) - (b.step_order || 0));
  for (let i = 0; i < sorted.length; i++) {
    sorted[i].step_order = i + 1;
  }
  return sorted;
}

function processWebhookEvent(payload, platform) {
  const eventType = payload.event_type || payload.type || 'unknown';
  const objectType = payload.object_type || 'unknown';
  const entry = payload.entry ? payload.entry[0] : null;
  const changes = payload.changes || (entry && entry.changes ? entry.changes : []);

  let processedData = {
    event_type: eventType,
    platform,
    object_type: objectType,
    object_id: payload.object_id || payload.id || (entry && entry.id) || '',
    timestamp: new Date().toISOString(),
    changes_count: Array.isArray(changes) ? changes.length : 0,
    summary: ''
  };

  switch (eventType) {
    case 'comment':
    case 'comment_created':
      processedData.summary = 'New comment received';
      processedData.comment_id = payload.comment_id || (changes[0] && changes[0].comment_id) || '';
      processedData.post_id = payload.post_id || '';
      processedData.author = payload.author || (changes[0] && changes[0].author) || '';
      break;
    case 'message':
    case 'message_created':
      processedData.summary = 'New DM message received';
      processedData.sender_id = payload.sender_id || '';
      processedData.message_preview = (payload.message || '').substring(0, 200);
      break;
    case 'mention':
    case 'status_mention':
      processedData.summary = 'Account mentioned in a post';
      processedData.mention_id = payload.mention_id || '';
      break;
    case 'like':
      processedData.summary = 'Post received a like';
      processedData.post_id = payload.post_id || '';
      break;
    case 'follow':
      processedData.summary = 'New follower';
      processedData.follower_id = payload.follower_id || '';
      break;
    case 'post':
    case 'post_published':
      processedData.summary = 'Post published successfully';
      processedData.post_id = payload.post_id || '';
      break;
    default:
      processedData.summary = `Unhandled event type: ${eventType}`;
  }

  return processedData;
}

function matchAutoReply(message, rules) {
  if (!Array.isArray(rules) || rules.length === 0) return null;
  const lower = (message || '').toLowerCase();

  for (const rule of rules) {
    if (!rule.active) continue;
    const keywords = Array.isArray(rule.trigger_keywords) ? rule.trigger_keywords : [];
    const matchType = rule.match_type || 'contains';

    if (matchType === 'always') {
      return rule;
    }

    if (keywords.length === 0 && matchType !== 'always') continue;

    let matched = false;
    if (matchType === 'contains' || matchType === 'any') {
      matched = keywords.some(kw => lower.includes(kw.toLowerCase()));
    } else if (matchType === 'exact') {
      matched = keywords.some(kw => lower.trim() === kw.toLowerCase());
    } else if (matchType === 'starts_with') {
      matched = keywords.some(kw => lower.startsWith(kw.toLowerCase()));
    }

    if (matched) return rule;
  }
  return null;
}

function leadScoreFromSocial(engagement, contactData) {
  let score = 0;

  if (engagement) {
    if (engagement.likes) score += 2;
    if (engagement.comments) score += 5;
    if (engagement.shares) score += 10;
    if (engagement.clicks) score += 15;
    if (engagement.form_submits) score += 25;
  }

  if (contactData) {
    if (contactData.phone) score += 5;
    if (contactData.email) score += 5;
    if (contactData.company) score += 5;
    if (contactData.job_title) score += 5;
    if (contactData.website) score += 3;
  }

  return Math.min(score, 100);
}

// ============================================================
//  INIT — Route Registration
// ============================================================
function init(application, db, auth, audit, _uuidv4) {
  const app = application;
  const U = _uuidv4 || uuidv4;

  if (!app || !db) {
    console.warn('  social-media-advanced: host app/db not found, skipping route registration.');
    return;
  }

  // ── Local helpers ────────────────────────────────────────────
  function json(res, data, statusCode) {
    res.status(statusCode || 200).json(data);
  }
  function errorJson(res, message, statusCode) {
    res.status(statusCode || 400).json({ error: message });
  }

  function requireAuth(req, res, next) {
    if (typeof auth === 'function') return auth(req, res, next);
    req.user = { id: 'system', role: 'admin' };
    next();
  }

  function registerRoute(method, urlPattern, handler) {
    try {
      if (typeof app[method] === 'function') {
        app[method](urlPattern, ...(handler.length > 2 ? [requireAuth, handler] : [handler]));
      }
    } catch (_) { /* framework may differ */ }
  }

  function logAudit(req, action, targetType, targetId, details) {
    try { if (typeof audit === 'function') audit(req, action, targetType, targetId, details || {}); } catch (_) {}
  }

  function resolvePageId(req) {
    return (req.body && req.body.page_id) ||
           (req.query && req.query.page_id) ||
           (req.user && req.user.page_id) ||
           'default';
  }

  // ============================================================
  //  AUTO-REPLIES (10 routes)
  // ============================================================

  // POST /api/social/auto-replies
  registerRoute('post', '/api/social/auto-replies', (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const { name, trigger_type, trigger_keywords, platforms, response_type,
            response_content, quick_replies, match_type, ai_enabled,
            ai_personality, delay_seconds, industry_key } = data;

    if (!name || !trigger_type) return errorJson(res, 'name and trigger_type are required');

    const id = U();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO sm_auto_replies
        (id, page_id, name, trigger_type, trigger_keywords, platforms,
         response_type, response_content, quick_replies, match_type,
         ai_enabled, ai_personality, delay_seconds, active, industry_key, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `).run(id, pid, name, trigger_type,
      JSON.stringify(Array.isArray(trigger_keywords) ? trigger_keywords : []),
      JSON.stringify(Array.isArray(platforms) ? platforms : []),
      response_type || 'text', response_content || '',
      JSON.stringify(Array.isArray(quick_replies) ? quick_replies : []),
      match_type || 'contains', ai_enabled ? 1 : 0,
      ai_personality || 'friendly', delay_seconds || 0, industry_key || '', now);

    logAudit(req, 'create_auto_reply', 'sm_auto_reply', id, { name, trigger_type });
    json(res, { id, name, trigger_type }, 201);
  });

  // GET /api/social/auto-replies
  registerRoute('get', '/api/social/auto-replies', (req, res) => {
    const pid = resolvePageId(req);
    const rows = db.prepare(
      'SELECT * FROM sm_auto_replies WHERE page_id = ? ORDER BY created_at DESC'
    ).all(pid);
    json(res, rows);
  });

  // GET /api/social/auto-replies/:id
  registerRoute('get', '/api/social/auto-replies/:id', (req, res) => {
    const pid = resolvePageId(req);
    const row = db.prepare(
      'SELECT * FROM sm_auto_replies WHERE id = ? AND page_id = ?'
    ).get(req.params.id, pid);
    if (!row) return errorJson(res, 'Auto-reply not found', 404);
    json(res, row);
  });

  // PUT /api/social/auto-replies/:id
  registerRoute('put', '/api/social/auto-replies/:id', (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const result = db.prepare(`
      UPDATE sm_auto_replies SET
        name = COALESCE(?, name),
        trigger_type = COALESCE(?, trigger_type),
        trigger_keywords = COALESCE(?, trigger_keywords),
        platforms = COALESCE(?, platforms),
        response_type = COALESCE(?, response_type),
        response_content = COALESCE(?, response_content),
        quick_replies = COALESCE(?, quick_replies),
        match_type = COALESCE(?, match_type),
        ai_enabled = COALESCE(?, ai_enabled),
        ai_personality = COALESCE(?, ai_personality),
        delay_seconds = COALESCE(?, delay_seconds),
        active = COALESCE(?, active),
        industry_key = COALESCE(?, industry_key)
      WHERE id = ? AND page_id = ?
    `).run(
      data.name, data.trigger_type, data.trigger_keywords, data.platforms,
      data.response_type, data.response_content, data.quick_replies,
      data.match_type, data.ai_enabled, data.ai_personality,
      data.delay_seconds, data.active, data.industry_key,
      req.params.id, pid
    );
    if (result.changes === 0) return errorJson(res, 'Auto-reply not found', 404);
    logAudit(req, 'update_auto_reply', 'sm_auto_reply', req.params.id);
    json(res, { updated: true });
  });

  // DELETE /api/social/auto-replies/:id
  registerRoute('delete', '/api/social/auto-replies/:id', (req, res) => {
    const pid = resolvePageId(req);
    const result = db.prepare(
      'DELETE FROM sm_auto_replies WHERE id = ? AND page_id = ?'
    ).run(req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Auto-reply not found', 404);
    logAudit(req, 'delete_auto_reply', 'sm_auto_reply', req.params.id);
    json(res, { deleted: true });
  });

  // GET /api/social/auto-replies/:id/impressions
  registerRoute('get', '/api/social/auto-replies/:id/impressions', (req, res) => {
    const pid = resolvePageId(req);
    const row = db.prepare(
      'SELECT id, impressions, triggers, conversions FROM sm_auto_replies WHERE id = ? AND page_id = ?'
    ).get(req.params.id, pid);
    if (!row) return errorJson(res, 'Auto-reply not found', 404);
    json(res, row);
  });

  // GET /api/social/auto-replies/:id/conversions
  registerRoute('get', '/api/social/auto-replies/:id/conversions', (req, res) => {
    const pid = resolvePageId(req);
    const row = db.prepare(
      'SELECT id, triggers, conversions, impressions FROM sm_auto_replies WHERE id = ? AND page_id = ?'
    ).get(req.params.id, pid);
    if (!row) return errorJson(res, 'Auto-reply not found', 404);
    const convRate = row.impressions > 0 ? +((row.conversions / row.impressions) * 100).toFixed(2) : 0;
    json(res, { ...row, conversion_rate: convRate });
  });

  // POST /api/social/auto-replies/:id/test
  registerRoute('post', '/api/social/auto-replies/:id/test', (req, res) => {
    const pid = resolvePageId(req);
    const rule = db.prepare(
      'SELECT * FROM sm_auto_replies WHERE id = ? AND page_id = ?'
    ).get(req.params.id, pid);
    if (!rule) return errorJson(res, 'Auto-reply not found', 404);

    const testMessage = (req.body && req.body.test_message) || 'hello';
    const match = matchAutoReply(testMessage, [rule]);
    if (match) {
      const reply = generateAutoReply(
        { trigger: match.trigger_type, message: testMessage, industry: rule.industry_key },
        match.ai_personality,
        match.ai_enabled
      );
      json(res, { matched: true, reply, trigger_type: match.trigger_type });
    } else {
      json(res, { matched: false, reply: null });
    }
  });

  // GET /api/social/auto-replies/triggers
  registerRoute('get', '/api/social/auto-replies/triggers', (req, res) => {
    const pid = resolvePageId(req);
    const rows = db.prepare(
      'SELECT DISTINCT trigger_type FROM sm_auto_replies WHERE page_id = ? AND active = 1'
    ).all(pid);
    json(res, rows.map(r => r.trigger_type));
  });

  // PUT /api/social/auto-replies/:id/toggle
  registerRoute('put', '/api/social/auto-replies/:id/toggle', (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const result = db.prepare(
      'UPDATE sm_auto_replies SET active = COALESCE(?, active) WHERE id = ? AND page_id = ?'
    ).run(data.active ? 1 : 0, req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Auto-reply not found', 404);
    json(res, { toggled: true, active: data.active ? 1 : 0 });
  });

  // ============================================================
  //  COMMENT MODERATION (8 routes)
  // ============================================================

  // GET /api/social/comments/pending
  registerRoute('get', '/api/social/comments/pending', (req, res) => {
    const pid = resolvePageId(req);
    const rows = db.prepare(`
      SELECT * FROM sm_comment_moderation
      WHERE page_id = ? AND moderation_action = 'pending'
      ORDER BY created_at DESC LIMIT 100
    `).all(pid);
    json(res, { pending: rows, count: rows.length });
  });

  // POST /api/social/comments/moderate
  registerRoute('post', '/api/social/comments/moderate', (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const { comment_text, platform_id, post_id, comment_id, author_name, author_handle } = data;

    if (!comment_text) return errorJson(res, 'comment_text is required');

    const moderation = moderateComment(comment_text);
    const id = U();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO sm_comment_moderation
        (id, page_id, platform_id, post_id, comment_id, author_name, author_handle,
         comment_text, sentiment_score, sentiment_label, toxicity_score, spam_score,
         auto_action, industry_key, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, pid, platform_id || '', post_id || '', comment_id || '',
      author_name || '', author_handle || '', comment_text,
      moderation.sentimentScore, moderation.sentiment, moderation.toxicityScore,
      moderation.spamScore, moderation.suggestedAction, '', now);

    logAudit(req, 'moderate_comment', 'sm_comment_moderation', id, { action: moderation.suggestedAction });
    json(res, { id, moderation }, 201);
  });

  // PUT /api/social/comments/:id/approve
  registerRoute('put', '/api/social/comments/:id/approve', (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const result = db.prepare(
      'UPDATE sm_comment_moderation SET moderation_action = "approved", reply_text = COALESCE(?, reply_text) WHERE id = ? AND page_id = ?'
    ).run(data.reply_text || '', req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Comment not found', 404);
    logAudit(req, 'approve_comment', 'sm_comment_moderation', req.params.id);
    json(res, { approved: true });
  });

  // PUT /api/social/comments/:id/reject
  registerRoute('put', '/api/social/comments/:id/reject', (req, res) => {
    const pid = resolvePageId(req);
    const result = db.prepare(
      'UPDATE sm_comment_moderation SET moderation_action = "hidden" WHERE id = ? AND page_id = ?'
    ).run(req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Comment not found', 404);
    logAudit(req, 'reject_comment', 'sm_comment_moderation', req.params.id);
    json(res, { rejected: true });
  });

  // PUT /api/social/comments/:id/reply
  registerRoute('put', '/api/social/comments/:id/reply', (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const { reply_text } = data;
    if (!reply_text) return errorJson(res, 'reply_text is required');

    const result = db.prepare(
      'UPDATE sm_comment_moderation SET moderation_action = "replied", reply_text = ? WHERE id = ? AND page_id = ?'
    ).run(reply_text, req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Comment not found', 404);
    logAudit(req, 'reply_comment', 'sm_comment_moderation', req.params.id);
    json(res, { replied: true, reply_text });
  });

  // POST /api/social/comments/auto-moderate
  registerRoute('post', '/api/social/comments/auto-moderate', (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const { auto_approve, auto_hide_spam, auto_hide_toxic, spam_threshold, toxic_threshold } = data;

    // Apply auto-moderation to pending comments
    let threshold = spam_threshold || 50;
    let toxicThreshold = toxic_threshold || 40;
    let approved = 0, hidden = 0;

    const pending = db.prepare(
      'SELECT * FROM sm_comment_moderation WHERE page_id = ? AND moderation_action = "pending"'
    ).all(pid);

    for (const comment of pending) {
      let newAction = 'pending';
      if (comment.spam_score >= threshold || comment.toxicity_score >= toxicThreshold) {
        newAction = 'hidden';
        hidden++;
      } else if (auto_approve) {
        newAction = 'approved';
        approved++;
      }
      db.prepare(
        'UPDATE sm_comment_moderation SET moderation_action = ?, auto_action = ? WHERE id = ?'
      ).run(newAction, 'auto_moderated', comment.id);
    }

    logAudit(req, 'auto_moderate_comments', 'sm_comment_moderation', null, { approved, hidden });
    json(res, { auto_moderated: true, approved, hidden, remaining: pending.length - approved - hidden });
  });

  // GET /api/social/comments/stats
  registerRoute('get', '/api/social/comments/stats', (req, res) => {
    const pid = resolvePageId(req);
    const total = db.prepare(
      'SELECT count(*) as c FROM sm_comment_moderation WHERE page_id = ?'
    ).get(pid).c;
    const byAction = db.prepare(
      'SELECT moderation_action, count(*) as c FROM sm_comment_moderation WHERE page_id = ? GROUP BY moderation_action'
    ).all(pid);
    const avgSpam = db.prepare(
      'SELECT avg(spam_score) as v FROM sm_comment_moderation WHERE page_id = ?'
    ).get(pid).v;
    const avgToxicity = db.prepare(
      'SELECT avg(toxicity_score) as v FROM sm_comment_moderation WHERE page_id = ?'
    ).get(pid).v;

    json(res, {
      total, by_action: byAction,
      avg_spam_score: +((avgSpam || 0).toFixed(2)),
      avg_toxicity_score: +((avgToxicity || 0).toFixed(2))
    });
  });

  // GET /api/social/comments
  registerRoute('get', '/api/social/comments', (req, res) => {
    const pid = resolvePageId(req);
    const { action, post_id } = req.query;
    let sql = 'SELECT * FROM sm_comment_moderation WHERE page_id = ?';
    const params = [pid];
    if (action) { sql += ' AND moderation_action = ?'; params.push(action); }
    if (post_id) { sql += ' AND post_id = ?'; params.push(post_id); }
    sql += ' ORDER BY created_at DESC LIMIT 100';
    json(res, db.prepare(sql).all(...params));
  });

  // ============================================================
  //  DM CONVERSATIONS (12 routes)
  // ============================================================

  // GET /api/social/dm/conversations
  registerRoute('get', '/api/social/dm/conversations', (req, res) => {
    const pid = resolvePageId(req);
    const { platform_id, status } = req.query;
    let sql = 'SELECT * FROM sm_dm_conversations WHERE page_id = ?';
    const params = [pid];
    if (platform_id) { sql += ' AND platform_id = ?'; params.push(platform_id); }
    if (status) { sql += ' AND status = ?'; params.push(status); }
    sql += ' ORDER BY last_message_at DESC LIMIT 100';
    json(res, db.prepare(sql).all(...params));
  });

  // GET /api/social/dm/conversations/:id
  registerRoute('get', '/api/social/dm/conversations/:id', (req, res) => {
    const pid = resolvePageId(req);
    const conv = db.prepare(
      'SELECT * FROM sm_dm_conversations WHERE id = ? AND page_id = ?'
    ).get(req.params.id, pid);
    if (!conv) return errorJson(res, 'Conversation not found', 404);

    const messages = db.prepare(
      'SELECT * FROM sm_dm_messages WHERE conversation_id = ? ORDER BY created_at ASC'
    ).all(req.params.id);

    json(res, { ...conv, messages });
  });

  // GET /api/social/dm/conversations/:id/messages
  registerRoute('get', '/api/social/dm/conversations/:id/messages', (req, res) => {
    const pid = resolvePageId(req);
    const conv = db.prepare(
      'SELECT id FROM sm_dm_conversations WHERE id = ? AND page_id = ?'
    ).get(req.params.id, pid);
    if (!conv) return errorJson(res, 'Conversation not found', 404);

    const messages = db.prepare(
      'SELECT * FROM sm_dm_messages WHERE conversation_id = ? ORDER BY created_at ASC LIMIT 100'
    ).all(req.params.id);
    json(res, messages);
  });

  // POST /api/social/dm/conversations/:id/reply
  registerRoute('post', '/api/social/dm/conversations/:id/reply', (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const { message_text, message_type, attachments } = data;
    if (!message_text) return errorJson(res, 'message_text is required');

    const id = U();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO sm_dm_messages (id, conversation_id, sender, message_text, message_type, attachments, delivered_at)
      VALUES (?, ?, 'agent', ?, ?, ?, ?)
    `).run(id, req.params.id, message_text, message_type || 'text',
      JSON.stringify(Array.isArray(attachments) ? attachments : []), now);

    db.prepare(
      'UPDATE sm_dm_conversations SET last_message = ?, last_message_at = ?, messages_count = messages_count + 1 WHERE id = ?'
    ).run(message_text, now, req.params.id);

    logAudit(req, 'send_dm_reply', 'sm_dm_message', id);
    json(res, { id, message_text, sender: 'agent', created_at: now }, 201);
  });

  // POST /api/social/dm/conversations/:id/close
  registerRoute('post', '/api/social/dm/conversations/:id/close', (req, res) => {
    const pid = resolvePageId(req);
    const result = db.prepare(
      'UPDATE sm_dm_conversations SET status = "resolved" WHERE id = ? AND page_id = ?'
    ).run(req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Conversation not found', 404);
    logAudit(req, 'close_dm_conversation', 'sm_dm_conversation', req.params.id);
    json(res, { closed: true });
  });

  // POST /api/social/dm/conversations/:id/escalate
  registerRoute('post', '/api/social/dm/conversations/:id/escalate', (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const result = db.prepare(
      'UPDATE sm_dm_conversations SET status = "escalated", tags = json_set(COALESCE(tags, "[]"), "$[#]", ?) WHERE id = ? AND page_id = ?'
    ).run(data.reason || 'escalated', req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Conversation not found', 404);
    logAudit(req, 'escalate_conversation', 'sm_dm_conversation', req.params.id, { reason: data.reason });
    json(res, { escalated: true });
  });

  // PUT /api/social/dm/conversations/:id/assign
  registerRoute('put', '/api/social/dm/conversations/:id/assign', (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const { agent_assigned } = data;
    if (!agent_assigned) return errorJson(res, 'agent_assigned is required');

    const result = db.prepare(
      'UPDATE sm_dm_conversations SET agent_assigned = ?, status = "in_progress" WHERE id = ? AND page_id = ?'
    ).run(agent_assigned, req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Conversation not found', 404);
    json(res, { assigned: true, agent_assigned });
  });

  // POST /api/social/dm/conversations
  registerRoute('post', '/api/social/dm/conversations', (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const { platform_id, conversation_id, customer_name, customer_handle, customer_id, contact_id, intent, industry_key } = data;

    if (!platform_id || !conversation_id) return errorJson(res, 'platform_id and conversation_id are required');

    const existing = db.prepare(
      'SELECT * FROM sm_dm_conversations WHERE conversation_id = ? AND page_id = ?'
    ).get(conversation_id, pid);

    if (existing) {
      db.prepare(
        'UPDATE sm_dm_conversations SET last_message_at = ? WHERE id = ?'
      ).run(new Date().toISOString(), existing.id);
      return json(res, { id: existing.id, existing: true });
    }

    const id = U();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO sm_dm_conversations
        (id, page_id, platform_id, conversation_id, customer_name, customer_handle,
         customer_id, contact_id, status, intent, industry_key, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, ?, ?)
    `).run(id, pid, platform_id, conversation_id, customer_name || '', customer_handle || '',
      customer_id || null, contact_id || null, intent || '', industry_key || '', now);

    logAudit(req, 'create_dm_conversation', 'sm_dm_conversation', id);
    json(res, { id, conversation_id, status: 'open' }, 201);
  });

  // POST /api/social/dm/auto-respond
  registerRoute('post', '/api/social/dm/auto-respond', (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const { conversation_id, message_text, platform_id, industry_key } = data;
    if (!conversation_id || !message_text) return errorJson(res, 'conversation_id and message_text are required');

    const conv = db.prepare(
      'SELECT * FROM sm_dm_conversations WHERE conversation_id = ? AND page_id = ?'
    ).get(conversation_id, pid);
    if (!conv) return errorJson(res, 'Conversation not found', 404);

    const sentiment = analyzeSentiment(message_text);
    const reply = generateAutoReply(
      { trigger: 'dm', message: message_text, industry: industry_key || conv.industry_key },
      'friendly',
      0
    );

    const msgId = U();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO sm_dm_messages (id, conversation_id, sender, message_text, message_type, delivered_at)
      VALUES (?, ?, 'bot', ?, 'text', ?)
    `).run(msgId, conv.id, reply, now);

    db.prepare(
      'UPDATE sm_dm_conversations SET last_message = ?, last_message_at = ?, sentiment_avg = ?, messages_count = messages_count + 1 WHERE id = ?'
    ).run(reply, now, sentiment.score, conv.id);

    json(res, { id: msgId, reply, sentiment: sentiment.label, created_at: now }, 201);
  });

  // GET /api/social/dm/stats
  registerRoute('get', '/api/social/dm/stats', (req, res) => {
    const pid = resolvePageId(req);
    const total = db.prepare(
      'SELECT count(*) as c FROM sm_dm_conversations WHERE page_id = ?'
    ).get(pid).c;
    const byStatus = db.prepare(
      'SELECT status, count(*) as c FROM sm_dm_conversations WHERE page_id = ? GROUP BY status'
    ).all(pid);
    const avgSentiment = db.prepare(
      'SELECT avg(sentiment_avg) as v FROM sm_dm_conversations WHERE page_id = ?'
    ).get(pid).v;
    const unread = db.prepare(
      'SELECT sum(unread_count) as v FROM sm_dm_conversations WHERE page_id = ?'
    ).get(pid).v;

    json(res, { total, by_status: byStatus, avg_sentiment: +((avgSentiment || 0).toFixed(2)), unread: unread || 0 });
  });

  // PUT /api/social/dm/conversations/:id/mark-read
  registerRoute('put', '/api/social/dm/conversations/:id/mark-read', (req, res) => {
    const pid = resolvePageId(req);
    db.prepare(
      'UPDATE sm_dm_conversations SET unread_count = 0 WHERE id = ? AND page_id = ?'
    ).run(req.params.id, pid);
    json(res, { marked_read: true });
  });

  // PUT /api/social/dm/conversations/:id/tags
  registerRoute('put', '/api/social/dm/conversations/:id/tags', (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const tags = JSON.stringify(Array.isArray(data.tags) ? data.tags : []);
    db.prepare(
      'UPDATE sm_dm_conversations SET tags = ? WHERE id = ? AND page_id = ?'
    ).run(tags, req.params.id, pid);
    json(res, { tags_updated: true });
  });

  // ============================================================
  //  NURTURING SEQUENCES (14 routes)
  // ============================================================

  // POST /api/social/nurturing/sequences
  registerRoute('post', '/api/social/nurturing/sequences', (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const { name, description, trigger_event, platforms, industry_key } = data;
    if (!name || !trigger_event) return errorJson(res, 'name and trigger_event are required');

    const id = U();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO sm_nurturing_sequences
        (id, page_id, name, description, trigger_event, platforms, industry_key, active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
    `).run(id, pid, name, description || '', trigger_event,
      JSON.stringify(Array.isArray(platforms) ? platforms : []),
      industry_key || '', now);

    logAudit(req, 'create_nurturing_sequence', 'sm_nurturing_sequence', id);
    json(res, { id, name, trigger_event }, 201);
  });

  // GET /api/social/nurturing/sequences
  registerRoute('get', '/api/social/nurturing/sequences', (req, res) => {
    const pid = resolvePageId(req);
    json(res, db.prepare(
      'SELECT * FROM sm_nurturing_sequences WHERE page_id = ? ORDER BY created_at DESC'
    ).all(pid));
  });

  // GET /api/social/nurturing/sequences/:id
  registerRoute('get', '/api/social/nurturing/sequences/:id', (req, res) => {
    const pid = resolvePageId(req);
    const seq = db.prepare(
      'SELECT * FROM sm_nurturing_sequences WHERE id = ? AND page_id = ?'
    ).get(req.params.id, pid);
    if (!seq) return errorJson(res, 'Sequence not found', 404);

    const steps = db.prepare(
      'SELECT * FROM sm_nurturing_steps WHERE sequence_id = ? ORDER BY step_order ASC'
    ).all(req.params.id);

    const enrollments = db.prepare(
      'SELECT * FROM sm_nurturing_enrollments WHERE sequence_id = ? ORDER BY enrolled_at DESC LIMIT 20'
    ).all(req.params.id);

    json(res, { ...seq, steps, enrollments });
  });

  // PUT /api/social/nurturing/sequences/:id
  registerRoute('put', '/api/social/nurturing/sequences/:id', (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const result = db.prepare(`
      UPDATE sm_nurturing_sequences SET
        name = COALESCE(?, name),
        description = COALESCE(?, description),
        trigger_event = COALESCE(?, trigger_event),
        platforms = COALESCE(?, platforms),
        active = COALESCE(?, active),
        industry_key = COALESCE(?, industry_key)
      WHERE id = ? AND page_id = ?
    `).run(
      data.name, data.description, data.trigger_event,
      data.platforms, data.active, data.industry_key,
      req.params.id, pid
    );
    if (result.changes === 0) return errorJson(res, 'Sequence not found', 404);
    logAudit(req, 'update_nurturing_sequence', 'sm_nurturing_sequence', req.params.id);
    json(res, { updated: true });
  });

  // DELETE /api/social/nurturing/sequences/:id
  registerRoute('delete', '/api/social/nurturing/sequences/:id', (req, res) => {
    const pid = resolvePageId(req);
    const result = db.prepare(
      'DELETE FROM sm_nurturing_sequences WHERE id = ? AND page_id = ?'
    ).run(req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Sequence not found', 404);
    logAudit(req, 'delete_nurturing_sequence', 'sm_nurturing_sequence', req.params.id);
    json(res, { deleted: true });
  });

  // POST /api/social/nurturing/sequences/:id/steps
  registerRoute('post', '/api/social/nurturing/sequences/:id/steps', (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const { delay_hours, channel, content, conditions, industry_key } = data;
    if (!channel || !content) return errorJson(res, 'channel and content are required');

    const seq = db.prepare(
      'SELECT id FROM sm_nurturing_sequences WHERE id = ? AND page_id = ?'
    ).get(req.params.id, pid);
    if (!seq) return errorJson(res, 'Sequence not found', 404);

    const existingSteps = db.prepare(
      'SELECT max(step_order) as max_order FROM sm_nurturing_steps WHERE sequence_id = ?'
    ).get(req.params.id);
    const nextOrder = (existingSteps.max_order || 0) + 1;

    const id = U();
    db.prepare(`
      INSERT INTO sm_nurturing_steps
        (id, sequence_id, step_order, delay_hours, channel, content, conditions, industry_key)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, req.params.id, nextOrder, delay_hours || 24, channel, content,
      JSON.stringify(conditions || {}), industry_key || '');

    logAudit(req, 'add_nurturing_step', 'sm_nurturing_step', id);
    json(res, { id, step_order: nextOrder, channel }, 201);
  });

  // PUT /api/social/nurturing/steps/:id
  registerRoute('put', '/api/social/nurturing/steps/:id', (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const step = db.prepare(
      'SELECT ns.* FROM sm_nurturing_steps ns JOIN sm_nurturing_sequences s ON s.id = ns.sequence_id WHERE ns.id = ? AND s.page_id = ?'
    ).get(req.params.id, pid);
    if (!step) return errorJson(res, 'Step not found', 404);

    const result = db.prepare(`
      UPDATE sm_nurturing_steps SET
        delay_hours = COALESCE(?, delay_hours),
        channel = COALESCE(?, channel),
        content = COALESCE(?, content),
        conditions = COALESCE(?, conditions)
      WHERE id = ?
    `).run(data.delay_hours, data.channel, data.content, data.conditions, req.params.id);

    json(res, { updated: true });
  });

  // DELETE /api/social/nurturing/steps/:id
  registerRoute('delete', '/api/social/nurturing/steps/:id', (req, res) => {
    const result = db.prepare('DELETE FROM sm_nurturing_steps WHERE id = ?').run(req.params.id);
    if (result.changes === 0) return errorJson(res, 'Step not found', 404);
    json(res, { deleted: true });
  });

  // POST /api/social/nurturing/enroll
  registerRoute('post', '/api/social/nurturing/enroll', (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const { sequence_id, contact_id, customer_handle, platform_id } = data;
    if (!sequence_id || !contact_id) return errorJson(res, 'sequence_id and contact_id are required');

    const id = U();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO sm_nurturing_enrollments
        (id, sequence_id, contact_id, customer_handle, platform_id, status, enrolled_at)
      VALUES (?, ?, ?, ?, ?, 'active', ?)
    `).run(id, sequence_id, contact_id, customer_handle || '', platform_id || '', now);

    db.prepare(
      'UPDATE sm_nurturing_sequences SET total_enrolled = total_enrolled + 1 WHERE id = ?'
    ).run(sequence_id);

    logAudit(req, 'enroll_in_nurturing', 'sm_nurturing_enrollment', id);
    json(res, { id, sequence_id, contact_id, status: 'active' }, 201);
  });

  // GET /api/social/nurturing/enrollments
  registerRoute('get', '/api/social/nurturing/enrollments', (req, res) => {
    const pid = resolvePageId(req);
    const { sequence_id, status, contact_id } = req.query;
    let sql = `
      SELECT e.*, s.name as sequence_name
      FROM sm_nurturing_enrollments e
      JOIN sm_nurturing_sequences s ON s.id = e.sequence_id
      WHERE s.page_id = ?
    `;
    const params = [pid];
    if (sequence_id) { sql += ' AND e.sequence_id = ?'; params.push(sequence_id); }
    if (status) { sql += ' AND e.status = ?'; params.push(status); }
    if (contact_id) { sql += ' AND e.contact_id = ?'; params.push(contact_id); }
    sql += ' ORDER BY e.enrolled_at DESC LIMIT 100';
    json(res, db.prepare(sql).all(...params));
  });

  // PUT /api/social/nurturing/enrollments/:id/status
  registerRoute('put', '/api/social/nurturing/enrollments/:id/status', (req, res) => {
    const data = req.body || {};
    const { status, converted } = data;
    const result = db.prepare(`
      UPDATE sm_nurturing_enrollments SET
        status = COALESCE(?, status),
        converted = COALESCE(?, converted),
        last_action_at = ?
      WHERE id = ?
    `).run(status, converted ? 1 : 0, new Date().toISOString(), req.params.id);

    if (result.changes === 0) return errorJson(res, 'Enrollment not found', 404);

    if (converted) {
      const enrollment = db.prepare('SELECT sequence_id FROM sm_nurturing_enrollments WHERE id = ?').get(req.params.id);
      if (enrollment) {
        db.prepare(
          'UPDATE sm_nurturing_sequences SET total_converted = total_converted + 1 WHERE id = ?'
        ).run(enrollment.sequence_id);
      }
    }

    json(res, { updated: true });
  });

  // GET /api/social/nurturing/sequences/:id/stats
  registerRoute('get', '/api/social/nurturing/sequences/:id/stats', (req, res) => {
    const pid = resolvePageId(req);
    const seq = db.prepare(
      'SELECT * FROM sm_nurturing_sequences WHERE id = ? AND page_id = ?'
    ).get(req.params.id, pid);
    if (!seq) return errorJson(res, 'Sequence not found', 404);

    const enrollments = db.prepare(
      'SELECT status, count(*) as c FROM sm_nurturing_enrollments WHERE sequence_id = ? GROUP BY status'
    ).all(req.params.id);
    const stepStats = db.prepare(`
      SELECT ns.step_order, ns.channel, count(e.id) as enrolled, sum(e.converted) as converted
      FROM sm_nurturing_steps ns
      LEFT JOIN sm_nurturing_enrollments e ON e.sequence_id = ns.sequence_id
        AND e.current_step >= ns.step_order
      WHERE ns.sequence_id = ?
      GROUP BY ns.step_order
    `).all(req.params.id);

    json(res, {
      sequence: { ...seq, steps_count: stepStats.length },
      enrollments,
      step_stats: stepStats
    });
  });

  // PUT /api/social/nurturing/sequences/:id/steps/reorder
  registerRoute('put', '/api/social/nurturing/sequences/:id/steps/reorder', (req, res) => {
    const data = req.body || {};
    const steps = Array.isArray(data.steps) ? data.steps : [];
    const ordered = buildNurturingStepOrder(
      steps.map((s, i) => ({ id: s.id, step_order: i + 1 }))
    );

    for (const step of ordered) {
      db.prepare(
        'UPDATE sm_nurturing_steps SET step_order = ? WHERE id = ?'
      ).run(step.step_order, step.id);
    }

    logAudit(req, 'reorder_nurturing_steps', 'sm_nurturing_sequence', req.params.id);
    json(res, { reordered: true, steps: ordered });
  });

  // ============================================================
  //  WORKFLOWS (12 routes)
  // ============================================================

  // POST /api/social/workflows
  registerRoute('post', '/api/social/workflows', (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const { name, description, trigger_event, trigger_conditions, steps, platforms, industry_key } = data;
    if (!name || !trigger_event) return errorJson(res, 'name and trigger_event are required');

    const id = U();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO sm_workflows
        (id, page_id, name, description, trigger_event, trigger_conditions,
         steps, platforms, industry_key, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, pid, name, description || '', trigger_event,
      JSON.stringify(trigger_conditions || {}),
      JSON.stringify(Array.isArray(steps) ? steps : []),
      JSON.stringify(Array.isArray(platforms) ? platforms : []),
      industry_key || '', now);

    logAudit(req, 'create_workflow', 'sm_workflow', id);
    json(res, { id, name, trigger_event }, 201);
  });

  // GET /api/social/workflows
  registerRoute('get', '/api/social/workflows', (req, res) => {
    const pid = resolvePageId(req);
    json(res, db.prepare(
      'SELECT * FROM sm_workflows WHERE page_id = ? ORDER BY created_at DESC'
    ).all(pid));
  });

  // GET /api/social/workflows/:id
  registerRoute('get', '/api/social/workflows/:id', (req, res) => {
    const pid = resolvePageId(req);
    const row = db.prepare(
      'SELECT * FROM sm_workflows WHERE id = ? AND page_id = ?'
    ).get(req.params.id, pid);
    if (!row) return errorJson(res, 'Workflow not found', 404);

    const logs = db.prepare(
      'SELECT * FROM sm_workflow_logs WHERE workflow_id = ? ORDER BY created_at DESC LIMIT 20'
    ).all(req.params.id);

    json(res, { ...row, steps: JSON.parse(row.steps || '[]'), logs });
  });

  // PUT /api/social/workflows/:id
  registerRoute('put', '/api/social/workflows/:id', (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const result = db.prepare(`
      UPDATE sm_workflows SET
        name = COALESCE(?, name),
        description = COALESCE(?, description),
        trigger_event = COALESCE(?, trigger_event),
        trigger_conditions = COALESCE(?, trigger_conditions),
        steps = COALESCE(?, steps),
        platforms = COALESCE(?, platforms),
        active = COALESCE(?, active),
        industry_key = COALESCE(?, industry_key)
      WHERE id = ? AND page_id = ?
    `).run(
      data.name, data.description, data.trigger_event,
      data.trigger_conditions, data.steps, data.platforms,
      data.active, data.industry_key, req.params.id, pid
    );
    if (result.changes === 0) return errorJson(res, 'Workflow not found', 404);
    json(res, { updated: true });
  });

  // DELETE /api/social/workflows/:id
  registerRoute('delete', '/api/social/workflows/:id', (req, res) => {
    const pid = resolvePageId(req);
    const result = db.prepare(
      'DELETE FROM sm_workflows WHERE id = ? AND page_id = ?'
    ).run(req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Workflow not found', 404);
    logAudit(req, 'delete_workflow', 'sm_workflow', req.params.id);
    json(res, { deleted: true });
  });

  // PUT /api/social/workflows/:id/toggle
  registerRoute('put', '/api/social/workflows/:id/toggle', (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const result = db.prepare(
      'UPDATE sm_workflows SET active = COALESCE(?, active) WHERE id = ? AND page_id = ?'
    ).run(data.active ? 1 : 0, req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Workflow not found', 404);
    json(res, { toggled: true, active: data.active ? 1 : 0 });
  });

  // GET /api/social/workflows/:id/logs
  registerRoute('get', '/api/social/workflows/:id/logs', (req, res) => {
    const pid = resolvePageId(req);
    const workflow = db.prepare(
      'SELECT id FROM sm_workflows WHERE id = ? AND page_id = ?'
    ).get(req.params.id, pid);
    if (!workflow) return errorJson(res, 'Workflow not found', 404);

    const { limit } = req.query;
    const logs = db.prepare(
      'SELECT * FROM sm_workflow_logs WHERE workflow_id = ? ORDER BY created_at DESC LIMIT ?'
    ).all(req.params.id, parseInt(limit) || 50);
    json(res, logs);
  });

  // POST /api/social/workflows/:id/run
  registerRoute('post', '/api/social/workflows/:id/run', (req, res) => {
    const pid = resolvePageId(req);
    const workflow = db.prepare(
      'SELECT * FROM sm_workflows WHERE id = ? AND page_id = ?'
    ).get(req.params.id, pid);
    if (!workflow) return errorJson(res, 'Workflow not found', 404);
    if (!workflow.active) return errorJson(res, 'Workflow is not active', 400);

    const inputData = req.body || {};
    const startTime = Date.now();
    const logId = U();
    const now = new Date().toISOString();
    const steps = JSON.parse(workflow.steps || '[]');

    db.prepare(`
      INSERT INTO sm_workflow_logs (id, workflow_id, triggered_by, input_data, status, created_at)
      VALUES (?, ?, ?, ?, 'running', ?)
    `).run(logId, workflow.id, (req.user && req.user.id) || 'system',
      JSON.stringify(inputData), now);

    db.prepare(
      'UPDATE sm_workflows SET run_count = run_count + 1, last_run_at = ? WHERE id = ?'
    ).run(now, workflow.id);

    json(res, { log_id: logId, workflow_id: workflow.id, status: 'started', steps_executed: [] });
  });

  // POST /api/social/workflows/:id/test
  registerRoute('post', '/api/social/workflows/:id/test', (req, res) => {
    const pid = resolvePageId(req);
    const workflow = db.prepare(
      'SELECT * FROM sm_workflows WHERE id = ? AND page_id = ?'
    ).get(req.params.id, pid);
    if (!workflow) return errorJson(res, 'Workflow not found', 404);

    const steps = JSON.parse(workflow.steps || '[]');
    const inputData = req.body || {};

    const testResults = steps.map((step, idx) => ({
      step_order: idx + 1,
      action: step.action || 'unknown',
      input: step.input || {},
      simulated_output: `[TEST] Would execute: ${step.action || 'unknown action'}`
    }));

    json(res, { workflow_id: workflow.id, test_results: testResults, total_steps: steps.length });
  });

  // GET /api/social/workflows/runs
  registerRoute('get', '/api/social/workflows/runs', (req, res) => {
    const pid = resolvePageId(req);
    const workflows = db.prepare(
      'SELECT id FROM sm_workflows WHERE page_id = ?'
    ).all(pid);
    const wfIds = workflows.map(w => w.id);
    if (wfIds.length === 0) return json(res, []);

    const logs = db.prepare(`
      SELECT wl.*, w.name as workflow_name
      FROM sm_workflow_logs wl
      JOIN sm_workflows w ON w.id = wl.workflow_id
      WHERE wl.workflow_id IN (${wfIds.map(() => '?').join(',')})
      ORDER BY wl.created_at DESC LIMIT 50
    `).all(...wfIds);
    json(res, logs);
  });

  // ============================================================
  //  IMPRESSIONS TRACKING (6 routes)
  // ============================================================

  // POST /api/social/impressions
  registerRoute('post', '/api/social/impressions', (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const { post_id, campaign_id, platform_id, account_id, date, impressions, reach,
            frequency, paid_impressions, organic_impressions, ctr, cpm, cpc, spend, currency } = data;

    if (!platform_id || !date) return errorJson(res, 'platform_id and date are required');

    const id = U();
    db.prepare(`
      INSERT INTO sm_impressions
        (id, post_id, campaign_id, platform_id, account_id, date, impressions, reach,
         frequency, paid_impressions, organic_impressions, ctr, cpm, cpc, spend, currency)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, post_id || null, campaign_id || null, platform_id, account_id || null, date,
      impressions || 0, reach || 0, frequency || 0,
      paid_impressions || 0, organic_impressions || 0,
      ctr || 0, cpm || 0, cpc || 0, spend || 0, currency || 'INR');

    logAudit(req, 'record_impressions', 'sm_impressions', id);
    json(res, { id, platform_id, date, impressions }, 201);
  });

  // GET /api/social/impressions/daily
  registerRoute('get', '/api/social/impressions/daily', (req, res) => {
    const pid = resolvePageId(req);
    const { platform_id, account_id, days } = req.query;
    const limitDays = parseInt(days) || 30;

    const accountRows = platform_id
      ? [{ platform_id, account_id: account_id || '' }]
      : db.prepare(`
          SELECT platform_id, account_id FROM social_accounts WHERE page_id = ? AND is_active = 1
        `).all(pid);

    const platformIds = accountRows.map(a => a.platform_id).filter(Boolean);
    const placeholders = platformIds.map(() => '?').join(',');
    const params = [...platformIds, limitDays];

    const daily = db.prepare(`
      SELECT date, platform_id, sum(impressions) as total_impressions,
             sum(paid_impressions) as total_paid, sum(organic_impressions) as total_organic,
             sum(reach) as total_reach, sum(spend) as total_spend
      FROM sm_impressions
      WHERE platform_id IN (${placeholders})
        AND date >= date('now', '-' || ? || ' days')
      GROUP BY date, platform_id
      ORDER BY date DESC
    `).all(...params);

    json(res, { daily, platform_ids: platformIds });
  });

  // GET /api/social/impressions/weekly
  registerRoute('get', '/api/social/impressions/weekly', (req, res) => {
    const pid = resolvePageId(req);
    const weekly = db.prepare(`
      SELECT strftime('%Y-%W', date) as week, platform_id,
             sum(impressions) as impressions, sum(paid_impressions) as paid,
             sum(organic_impressions) as organic, sum(spend) as spend
      FROM sm_impressions
      WHERE platform_id IN (SELECT platform_id FROM social_accounts WHERE page_id = ? AND is_active = 1)
      GROUP BY week, platform_id
      ORDER BY week DESC LIMIT 12
    `).all(pid);
    json(res, weekly);
  });

  // GET /api/social/impressions/monthly
  registerRoute('get', '/api/social/impressions/monthly', (req, res) => {
    const pid = resolvePageId(req);
    const monthly = db.prepare(`
      SELECT strftime('%Y-%m', date) as month, platform_id,
             sum(impressions) as impressions, sum(paid_impressions) as paid,
             sum(organic_impressions) as organic, sum(spend) as spend, sum(reach) as reach
      FROM sm_impressions
      WHERE platform_id IN (SELECT platform_id FROM social_accounts WHERE page_id = ? AND is_active = 1)
      GROUP BY month, platform_id
      ORDER BY month DESC LIMIT 12
    `).all(pid);
    json(res, monthly);
  });

  // GET /api/social/impressions/campaign/:campaignId
  registerRoute('get', '/api/social/impressions/campaign/:campaignId', (req, res) => {
    const campaign = db.prepare(
      'SELECT * FROM social_campaigns WHERE id = ? AND page_id = ?'
    ).get(req.params.campaignId, pid);
    if (!campaign) return errorJson(res, 'Campaign not found', 404);

    const data = db.prepare(
      'SELECT * FROM sm_impressions WHERE campaign_id = ? ORDER BY date ASC'
    ).all(req.params.campaignId);

    const totals = data.reduce((acc, r) => {
      acc.impressions += r.impressions || 0;
      acc.reach += r.reach || 0;
      acc.spend += r.spend || 0;
      acc.paid += r.paid_impressions || 0;
      acc.organic += r.organic_impressions || 0;
      return acc;
    }, { impressions: 0, reach: 0, spend: 0, paid: 0, organic: 0 });

    json(res, { campaign_id: req.params.campaignId, campaign_name: campaign.campaign_name, data, totals });
  });

  // GET /api/social/impressions/breakdown
  registerRoute('get', '/api/social/impressions/breakdown', (req, res) => {
    const pid = resolvePageId(req);
    const breakdown = db.prepare(`
      SELECT platform_id, platform_name,
             sum(impressions) as total_impressions,
             sum(paid_impressions) as paid,
             sum(organic_impressions) as organic,
             sum(spend) as total_spend,
             avg(ctr) as avg_ctr,
             avg(cpm) as avg_cpm
      FROM sm_impressions
      WHERE platform_id IN (SELECT platform_id FROM social_accounts WHERE page_id = ? AND is_active = 1)
      GROUP BY platform_id
    `).all(pid);
    json(res, breakdown);
  });

  // ============================================================
  //  SENTIMENT ANALYSIS (6 routes)
  // ============================================================

  // POST /api/social/sentiment/analyze
  registerRoute('post', '/api/social/sentiment/analyze', (req, res) => {
    const data = req.body || {};
    const { text } = data;
    if (!text) return errorJson(res, 'text is required');

    const result = analyzeSentiment(text);
    json(res, { text: text.substring(0, 500), ...result });
  });

  // GET /api/social/sentiment/daily
  registerRoute('get', '/api/social/sentiment/daily', (req, res) => {
    const pid = resolvePageId(req);
    const { platform_id, days } = req.query;
    const limitDays = parseInt(days) || 30;

    let sql = 'SELECT * FROM sm_sentiment_tracking WHERE page_id = ?';
    const params = [pid];
    if (platform_id) { sql += ' AND platform_id = ?'; params.push(platform_id); }
    sql += ' AND date >= date("now", "-" || ? || " days") ORDER BY date DESC LIMIT 60';
    params.push(limitDays);

    json(res, db.prepare(sql).all(...params));
  });

  // GET /api/social/sentiment/trends
  registerRoute('get', '/api/social/sentiment/trends', (req, res) => {
    const pid = resolvePageId(req);
    const { platform_id, period } = req.query;
    const groupBy = period === 'weekly' ? "%Y-%W" : "%Y-%m";

    let sql = `
      SELECT strftime('${groupBy}', date) as period, platform_id,
             avg(avg_sentiment) as avg_sentiment,
             sum(total_mentions) as mentions,
             sum(positive_count) as positive,
             sum(neutral_count) as neutral,
             sum(negative_count) as negative
      FROM sm_sentiment_tracking
      WHERE page_id = ?
    `;
    const params = [pid];
    if (platform_id) { sql += ' AND platform_id = ?'; params.push(platform_id); }
    sql += ' GROUP BY period, platform_id ORDER BY period DESC LIMIT 30';
    json(res, db.prepare(sql).all(...params));
  });

  // GET /api/social/sentiment/keywords
  registerRoute('get', '/api/social/sentiment/keywords', (req, res) => {
    const pid = resolvePageId(req);
    const rows = db.prepare(
      'SELECT date, top_positive_keywords, top_negative_keywords FROM sm_sentiment_tracking WHERE page_id = ? ORDER BY date DESC LIMIT 14'
    ).all(pid);

    const allPositive = {};
    const allNegative = {};

    for (const row of rows) {
      const pos = JSON.parse(row.top_positive_keywords || '[]');
      const neg = JSON.parse(row.top_negative_keywords || '[]');
      for (const kw of pos) allPositive[kw] = (allPositive[kw] || 0) + 1;
      for (const kw of neg) allNegative[kw] = (allNegative[kw] || 0) + 1;
    }

    json(res, {
      positive: Object.entries(allPositive).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([word, count]) => ({ word, count })),
      negative: Object.entries(allNegative).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([word, count]) => ({ word, count }))
    });
  });

  // POST /api/social/sentiment/track
  registerRoute('post', '/api/social/sentiment/track', (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const { platform_id, positive_count, neutral_count, negative_count,
            top_positive_keywords, top_negative_keywords, industry_key } = data;

    const total = (positive_count || 0) + (neutral_count || 0) + (negative_count || 0);
    const pp = total > 0 ? +((positive_count || 0) / total * 100).toFixed(1) : 0;
    const np = total > 0 ? +((neutral_count || 0) / total * 100).toFixed(1) : 0;
    const nnp = total > 0 ? +((negative_count || 0) / total * 100).toFixed(1) : 0;
    const avgSent = total > 0 ? +((positive_count || 0) - (negative_count || 0)) / total : 0;

    const id = U();
    const today = new Date().toISOString().split('T')[0];
    db.prepare(`
      INSERT OR REPLACE INTO sm_sentiment_tracking
        (id, page_id, platform_id, date, positive_count, neutral_count, negative_count,
         positive_pct, neutral_pct, negative_pct, avg_sentiment, total_mentions,
         top_positive_keywords, top_negative_keywords, industry_key)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, pid, platform_id || '', today,
      positive_count || 0, neutral_count || 0, negative_count || 0,
      pp, np, nnp, avgSent, total,
      JSON.stringify(Array.isArray(top_positive_keywords) ? top_positive_keywords : []),
      JSON.stringify(Array.isArray(top_negative_keywords) ? top_negative_keywords : []),
      industry_key || '');

    json(res, { id, date: today, avg_sentiment: avgSent, total_mentions: total }, 201);
  });

  // GET /api/social/sentiment/summary
  registerRoute('get', '/api/social/sentiment/summary', (req, res) => {
    const pid = resolvePageId(req);
    const summary = db.prepare(`
      SELECT platform_id, avg(avg_sentiment) as avg_sentiment,
             sum(total_mentions) as total_mentions,
             sum(positive_count) as positive, sum(negative_count) as negative
      FROM sm_sentiment_tracking
      WHERE page_id = ?
      GROUP BY platform_id
    `).all(pid);
    json(res, summary);
  });

  // ============================================================
  //  COMPETITOR BENCHMARKS (10 routes)
  // ============================================================

  // POST /api/social/benchmarks/competitors
  registerRoute('post', '/api/social/benchmarks/competitors', (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const { platform_id, competitor_handle } = data;
    if (!platform_id || !competitor_handle) return errorJson(res, 'platform_id and competitor_handle are required');

    const id = U();
    const now = new Date().toISOString();

    const ourAccounts = db.prepare(
      'SELECT followers_count, engagement_rate, posts_count FROM social_accounts WHERE page_id = ? AND platform_id = ? AND is_active = 1 LIMIT 1'
    ).get(pid, platform_id);
    const ourEngagement = ourAccounts ? (ourAccounts.engagement_rate || 0) : 0;
    const ourFollowers = ourAccounts ? (ourAccounts.followers_count || 0) : 0;
    const ourPosts = ourAccounts ? (ourAccounts.posts_count || 0) : 0;
    const industryAvg = INDUSTRY_AVG_ENGAGEMENT[data.industry_key || 'ecommerce_retail'] || 2.0;

    db.prepare(`
      INSERT INTO sm_competitor_benchmarks
        (id, page_id, platform_id, competitor_handle, date, our_followers, competitor_followers,
         our_engagement, competitor_engagement, our_posts, competitor_posts,
         follower_gap_pct, engagement_gap_pct, industry_avg_engagement)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, pid, platform_id, competitor_handle, now,
      ourFollowers, 0, ourEngagement, 0, ourPosts, 0,
      0, 0, industryAvg);

    logAudit(req, 'add_competitor_benchmark', 'sm_competitor_benchmark', id, { competitor_handle });
    json(res, { id, platform_id, competitor_handle, industry_avg_engagement: industryAvg }, 201);
  });

  // GET /api/social/benchmarks/competitors
  registerRoute('get', '/api/social/benchmarks/competitors', (req, res) => {
    const pid = resolvePageId(req);
    json(res, db.prepare(
      'SELECT * FROM sm_competitor_benchmarks WHERE page_id = ? ORDER BY date DESC'
    ).all(pid));
  });

  // GET /api/social/benchmarks/competitors/:id/comparison
  registerRoute('get', '/api/social/benchmarks/competitors/:id/comparison', (req, res) => {
    const pid = resolvePageId(req);
    const benchmark = db.prepare(
      'SELECT * FROM sm_competitor_benchmarks WHERE id = ? AND page_id = ?'
    ).get(req.params.id, pid);
    if (!benchmark) return errorJson(res, 'Benchmark not found', 404);

    const gap = calculateCompetitorGap(
      { followers: benchmark.our_followers, engagement: benchmark.our_engagement, posts: benchmark.our_posts },
      { followers: benchmark.competitor_followers, engagement: benchmark.competitor_engagement, posts: benchmark.competitor_posts },
      benchmark.industry_avg_engagement
    );

    json(res, { benchmark, gap_analysis: gap });
  });

  // PUT /api/social/benchmarks/competitors/:id
  registerRoute('put', '/api/social/benchmarks/competitors/:id', (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const result = db.prepare(`
      UPDATE sm_competitor_benchmarks SET
        competitor_followers = COALESCE(?, competitor_followers),
        competitor_engagement = COALESCE(?, competitor_engagement),
        competitor_posts = COALESCE(?, competitor_posts),
        follower_gap_pct = COALESCE(?, follower_gap_pct),
        engagement_gap_pct = COALESCE(?, engagement_gap_pct)
      WHERE id = ? AND page_id = ?
    `).run(
      data.competitor_followers, data.competitor_engagement, data.competitor_posts,
      data.follower_gap_pct, data.engagement_gap_pct, req.params.id, pid
    );
    if (result.changes === 0) return errorJson(res, 'Benchmark not found', 404);
    json(res, { updated: true });
  });

  // DELETE /api/social/benchmarks/competitors/:id
  registerRoute('delete', '/api/social/benchmarks/competitors/:id', (req, res) => {
    const pid = resolvePageId(req);
    const result = db.prepare(
      'DELETE FROM sm_competitor_benchmarks WHERE id = ? AND page_id = ?'
    ).run(req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Benchmark not found', 404);
    json(res, { deleted: true });
  });

  // GET /api/social/benchmarks/competitors/:id/daily
  registerRoute('get', '/api/social/benchmarks/competitors/:id/daily', (req, res) => {
    const pid = resolvePageId(req);
    const benchmark = db.prepare(
      'SELECT id FROM sm_competitor_benchmarks WHERE id = ? AND page_id = ?'
    ).get(req.params.id, pid);
    if (!benchmark) return errorJson(res, 'Benchmark not found', 404);

    const daily = db.prepare(
      'SELECT * FROM sm_competitor_benchmarks WHERE id = ? ORDER BY date ASC LIMIT 30'
    ).all(req.params.id);
    json(res, daily);
  });

  // GET /api/social/benchmarks/competitors/:id/posts
  registerRoute('get', '/api/social/benchmarks/competitors/:id/posts', (req, res) => {
    const pid = resolvePageId(req);
    const benchmark = db.prepare(
      'SELECT competitor_handle FROM sm_competitor_benchmarks WHERE id = ? AND page_id = ?'
    ).get(req.params.id, pid);
    if (!benchmark) return errorJson(res, 'Benchmark not found', 404);

    const posts = db.prepare(
      'SELECT * FROM sm_competitor_posts WHERE competitor_handle = ? ORDER BY posted_at DESC LIMIT 20'
    ).all(benchmark.competitor_handle);
    json(res, posts);
  });

  // POST /api/social/benchmarks/competitors/:id/posts/ingest
  registerRoute('post', '/api/social/benchmarks/competitors/:id/posts/ingest', (req, res) => {
    const pid = resolvePageId(req);
    const benchmark = db.prepare(
      'SELECT competitor_handle, platform_id FROM sm_competitor_benchmarks WHERE id = ? AND page_id = ?'
    ).get(req.params.id, pid);
    if (!benchmark) return errorJson(res, 'Benchmark not found', 404);

    const data = req.body || {};
    const { posts } = data;
    if (!Array.isArray(posts)) return errorJson(res, 'posts array is required');

    const results = [];
    for (const post of posts) {
      const id = U();
      const totalEngagement = (post.likes || 0) + (post.comments || 0) + (post.shares || 0);
      const rate = post.views ? +(totalEngagement / post.views * 100).toFixed(2) : 0;
      const sentiment = analyzeSentiment(post.post_text || '').label;

      db.prepare(`
        INSERT INTO sm_competitor_posts
          (id, competitor_handle, platform_id, post_url, post_text, post_type,
           media_url, posted_at, likes, comments, shares, engagement_total,
           engagement_rate, sentiment)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(id, benchmark.competitor_handle, benchmark.platform_id,
        post.post_url || '', post.post_text || '', post.post_type || '',
        post.media_url || '', post.posted_at || null,
        post.likes || 0, post.comments || 0, post.shares || 0,
        totalEngagement, rate, sentiment);

      results.push({ id, engagement_total: totalEngagement, engagement_rate: rate });
    }

    json(res, { ingested: results.length, posts: results }, 201);
  });

  // GET /api/social/benchmarks/gap-analysis
  registerRoute('get', '/api/social/benchmarks/gap-analysis', (req, res) => {
    const pid = resolvePageId(req);
    const benchmarks = db.prepare(
      'SELECT * FROM sm_competitor_benchmarks WHERE page_id = ? ORDER BY date DESC'
    ).all(pid);

    const analysis = benchmarks.map(b => ({
      ...b,
      gap_analysis: calculateCompetitorGap(
        { followers: b.our_followers, engagement: b.our_engagement, posts: b.our_posts },
        { followers: b.competitor_followers, engagement: b.competitor_engagement, posts: b.competitor_posts },
        b.industry_avg_engagement
      )
    }));

    json(res, analysis);
  });

  // GET /api/social/benchmarks/top-posts
  registerRoute('get', '/api/social/benchmarks/top-posts', (req, res) => {
    const pid = resolvePageId(req);
    const handles = db.prepare(
      'SELECT DISTINCT competitor_handle FROM sm_competitor_benchmarks WHERE page_id = ?'
    ).all(pid).map(h => h.competitor_handle);
    if (handles.length === 0) return json(res, []);

    const placeholders = handles.map(() => '?').join(',');
    const topPosts = db.prepare(`
      SELECT * FROM sm_competitor_posts
      WHERE competitor_handle IN (${placeholders})
      ORDER BY engagement_total DESC LIMIT 20
    `).all(...handles);
    json(res, topPosts);
  });

  // DELETE /api/social/benchmarks/competitors/:id/posts
  registerRoute('delete', '/api/social/benchmarks/competitors/:id/posts', (req, res) => {
    const pid = resolvePageId(req);
    const benchmark = db.prepare(
      'SELECT competitor_handle FROM sm_competitor_benchmarks WHERE id = ? AND page_id = ?'
    ).get(req.params.id, pid);
    if (!benchmark) return errorJson(res, 'Benchmark not found', 404);

    db.prepare(
      'DELETE FROM sm_competitor_posts WHERE competitor_handle = ?'
    ).run(benchmark.competitor_handle);
    json(res, { deleted: true });
  });

  // ============================================================
  //  CONTENT AI (8 routes)
  // ============================================================

  // POST /api/social/content/generate
  registerRoute('post', '/api/social/content/generate', (req, res) => {
    const data = req.body || {};
    const { topic, platform, industry_key } = data;
    if (!topic || !platform) return errorJson(res, 'topic and platform are required');

    const suggestions = generateContentSuggestion(topic, platform, industry_key || 'ecommerce_retail');
    const id = U();
    const now = new Date().toISOString();
    const pid = resolvePageId(req);

    db.prepare(`
      INSERT INTO sm_content_suggestions
        (id, page_id, industry_key, topic, caption_text, hashtags, alt_text,
         best_platform, estimated_engagement, sentiment, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, pid, industry_key || '', topic, suggestions.caption_text,
      JSON.stringify(suggestions.hashtags), suggestions.alt_text,
      suggestions.best_platform, suggestions.estimated_engagement,
      suggestions.sentiment, now);

    logAudit(req, 'generate_content', 'sm_content_suggestion', id);
    json(res, { id, ...suggestions }, 201);
  });

  // GET /api/social/content/suggestions
  registerRoute('get', '/api/social/content/suggestions', (req, res) => {
    const pid = resolvePageId(req);
    const { industry_key, selected } = req.query;
    let sql = 'SELECT * FROM sm_content_suggestions WHERE page_id = ?';
    const params = [pid];
    if (industry_key) { sql += ' AND industry_key = ?'; params.push(industry_key); }
    if (selected !== undefined) { sql += ' AND selected = ?'; params.push(selected ? 1 : 0); }
    sql += ' ORDER BY created_at DESC LIMIT 50';
    json(res, db.prepare(sql).all(...params));
  });

  // GET /api/social/content/suggestions/:id
  registerRoute('get', '/api/social/content/suggestions/:id', (req, res) => {
    const pid = resolvePageId(req);
    const row = db.prepare(
      'SELECT * FROM sm_content_suggestions WHERE id = ? AND page_id = ?'
    ).get(req.params.id, pid);
    if (!row) return errorJson(res, 'Suggestion not found', 404);
    json(res, row);
  });

  // PUT /api/social/content/suggestions/:id
  registerRoute('put', '/api/social/content/suggestions/:id', (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const result = db.prepare(`
      UPDATE sm_content_suggestions SET
        caption_text = COALESCE(?, caption_text),
        hashtags = COALESCE(?, hashtags),
        alt_text = COALESCE(?, alt_text),
        best_platform = COALESCE(?, best_platform),
        topic = COALESCE(?, topic)
      WHERE id = ? AND page_id = ?
    `).run(
      data.caption_text, data.hashtags, data.alt_text,
      data.best_platform, data.topic, req.params.id, pid
    );
    if (result.changes === 0) return errorJson(res, 'Suggestion not found', 404);
    json(res, { updated: true });
  });

  // PUT /api/social/content/suggestions/:id/select
  registerRoute('put', '/api/social/content/suggestions/:id/select', (req, res) => {
    const pid = resolvePageId(req);
    const result = db.prepare(
      'UPDATE sm_content_suggestions SET selected = 1 WHERE id = ? AND page_id = ?'
    ).run(req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Suggestion not found', 404);
    json(res, { selected: true });
  });

  // PUT /api/social/content/suggestions/:id/use
  registerRoute('put', '/api/social/content/suggestions/:id/use', (req, res) => {
    const data = req.body || {};
    const result = db.prepare(
      'UPDATE sm_content_suggestions SET selected = 1 WHERE id = ?'
    ).run(req.params.id);
    if (result.changes === 0) return errorJson(res, 'Suggestion not found', 404);
    logAudit(req, 'use_content_suggestion', 'sm_content_suggestion', req.params.id);
    json(res, { used: true, post_data: data });
  });

  // POST /api/social/content/batch-generate
  registerRoute('post', '/api/social/content/batch-generate', (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const { topics, platform, industry_key, count } = data;
    const itemCount = count || (Array.isArray(topics) ? topics.length : 1);
    const items = Array.isArray(topics) ? topics : Array.from({ length: itemCount }, (_, i) => `Content ${i + 1}`);

    const results = [];
    for (const topic of items) {
      const suggestion = generateContentSuggestion(topic, platform || 'instagram', industry_key || 'ecommerce_retail');
      const id = U();
      const now = new Date().toISOString();

      db.prepare(`
        INSERT INTO sm_content_suggestions
          (id, page_id, industry_key, topic, caption_text, hashtags, alt_text,
           best_platform, estimated_engagement, sentiment, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(id, pid, industry_key || '', topic, suggestion.caption_text,
        JSON.stringify(suggestion.hashtags), suggestion.alt_text,
        suggestion.best_platform, suggestion.estimated_engagement,
        suggestion.sentiment, now);

      results.push({ id, topic, ...suggestion });
    }

    json(res, { generated: results.length, suggestions: results }, 201);
  });

  // ============================================================
  //  WEBHOOK EVENTS (receiver + log)
  // ============================================================

  // POST /api/social/webhooks/incoming/:platform_id
  registerRoute('post', '/api/social/webhooks/incoming/:platform_id', (req, res) => {
    const data = req.body || {};
    const processed = processWebhookEvent(data, req.params.platform_id);
    const id = U();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO sm_webhook_events
        (id, platform_id, event_type, event_id, payload, verified, received_at)
      VALUES (?, ?, ?, ?, ?, 1, ?)
    `).run(id, req.params.platform_id, processed.event_type,
      processed.object_id, JSON.stringify(data), now);

    // Auto-process based on event type
    let processingResult = 'logged';
    if (processed.event_type === 'comment' || processed.event_type === 'comment_created') {
      processingResult = 'comment_queued_for_moderation';
    } else if (processed.event_type === 'message' || processed.event_type === 'message_created') {
      processingResult = 'message_queued_for_dm';
    } else if (processed.event_type === 'follow') {
      processingResult = 'follow_logged_nurturing_eligible';
    }

    db.prepare(
      'UPDATE sm_webhook_events SET processed = 1, processing_result = ? WHERE id = ?'
    ).run(processingResult, id);

    logAudit(req, 'receive_webhook', 'sm_webhook_event', id, { event_type: processed.event_type });
    json(res, { id, event_type: processed.event_type, processed: true, result: processingResult }, 201);
  });

  // GET /api/social/webhooks/events
  registerRoute('get', '/api/social/webhooks/events', (req, res) => {
    const pid = resolvePageId(req);
    const { event_type, platform_id, processed, limit } = req.query;
    let sql = `
      SELECT w.*, p.platform_name
      FROM sm_webhook_events w
      JOIN social_platforms p ON p.id = w.platform_id
      WHERE w.platform_id IN (
        SELECT platform_id FROM social_accounts WHERE page_id = ? AND is_active = 1
      )
    `;
    const params = [pid];
    if (event_type) { sql += ' AND w.event_type = ?'; params.push(event_type); }
    if (platform_id) { sql += ' AND w.platform_id = ?'; params.push(platform_id); }
    if (processed !== undefined) { sql += ' AND w.processed = ?'; params.push(processed ? 1 : 0); }
    sql += ' ORDER BY w.received_at DESC LIMIT ?';
    params.push(parseInt(limit) || 100);

    json(res, db.prepare(sql).all(...params));
  });

  // ============================================================
  //  REPORTS & INSIGHTS (8 routes)
  // ============================================================

  // POST /api/social/reports/generate
  registerRoute('post', '/api/social/reports/generate', (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const { report_type, period_start, period_end, industry_key } = data;
    if (!report_type || !period_start || !period_end) return errorJson(res, 'report_type, period_start, and period_end are required');

    const insights = generateInsightsReport(report_type, industry_key || 'ecommerce_retail');

    // Gather actual metrics from database
    const totalImpressions = db.prepare(`
      SELECT sum(impressions) as v FROM sm_impressions
      WHERE platform_id IN (SELECT platform_id FROM social_accounts WHERE page_id = ? AND is_active = 1)
        AND date BETWEEN ? AND ?
    `).get(pid, period_start, period_end).v || 0;

    const totalMentions = db.prepare(`
      SELECT sum(total_mentions) as v FROM sm_sentiment_tracking
      WHERE page_id = ? AND date BETWEEN ? AND ?
    `).get(pid, period_start, period_end).v || 0;

    const topPosts = db.prepare(`
      SELECT id, content, engagement_count, published_at
      FROM social_posts WHERE page_id = ? AND status = 'published'
      ORDER BY engagement_count DESC LIMIT 5
    `).all(pid);

    const id = U();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO sm_reports_insights
        (id, page_id, report_type, period_start, period_end, ai_summary,
         key_insights, top_performing_posts, recommendations, anomalies,
         predicted_next_period, total_metrics, generated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, pid, report_type, period_start, period_end, insights.ai_summary,
      JSON.stringify(insights.key_insights),
      JSON.stringify(topPosts.map(p => ({ id: p.id, engagement: p.engagement_count }))),
      JSON.stringify(insights.recommendations),
      JSON.stringify(insights.anomalies),
      JSON.stringify({ next_period_impressions: Math.floor(totalImpressions * 1.1) }),
      JSON.stringify({ total_impressions: totalImpressions, total_mentions: totalMentions }),
      now);

    logAudit(req, 'generate_report', 'sm_reports_insights', id);
    json(res, { id, report_type, period_start, period_end, insights: { ...insights, total_metrics: { total_impressions: totalImpressions, total_mentions: totalMentions } } }, 201);
  });

  // GET /api/social/reports
  registerRoute('get', '/api/social/reports', (req, res) => {
    const pid = resolvePageId(req);
    json(res, db.prepare(
      'SELECT * FROM sm_reports_insights WHERE page_id = ? ORDER BY generated_at DESC LIMIT 20'
    ).all(pid));
  });

  // GET /api/social/reports/:id
  registerRoute('get', '/api/social/reports/:id', (req, res) => {
    const pid = resolvePageId(req);
    const report = db.prepare(
      'SELECT * FROM sm_reports_insights WHERE id = ? AND page_id = ?'
    ).get(req.params.id, pid);
    if (!report) return errorJson(res, 'Report not found', 404);

    json(res, {
      ...report,
      key_insights: JSON.parse(report.key_insights || '[]'),
      top_performing_posts: JSON.parse(report.top_performing_posts || '[]'),
      recommendations: JSON.parse(report.recommendations || '[]'),
      anomalies: JSON.parse(report.anomalies || '[]'),
      predicted_next_period: JSON.parse(report.predicted_next_period || '{}'),
      total_metrics: JSON.parse(report.total_metrics || '{}')
    });
  });

  // GET /api/social/reports/latest
  registerRoute('get', '/api/social/reports/latest', (req, res) => {
    const pid = resolvePageId(req);
    const { report_type } = req.query;
    let sql = 'SELECT * FROM sm_reports_insights WHERE page_id = ?';
    const params = [pid];
    if (report_type) { sql += ' AND report_type = ?'; params.push(report_type); }
    sql += ' ORDER BY generated_at DESC LIMIT 1';
    json(res, db.prepare(sql).all(...params));
  });

  // DELETE /api/social/reports/:id
  registerRoute('delete', '/api/social/reports/:id', (req, res) => {
    const pid = resolvePageId(req);
    const result = db.prepare(
      'DELETE FROM sm_reports_insights WHERE id = ? AND page_id = ?'
    ).run(req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Report not found', 404);
    json(res, { deleted: true });
  });

  // POST /api/social/reports/:id/send
  registerRoute('post', '/api/social/reports/:id/send', (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const { email } = data;
    if (!email) return errorJson(res, 'email is required');

    const report = db.prepare(
      'SELECT * FROM sm_reports_insights WHERE id = ? AND page_id = ?'
    ).get(req.params.id, pid);
    if (!report) return errorJson(res, 'Report not found', 404);

    logAudit(req, 'send_report', 'sm_reports_insights', req.params.id, { email });
    json(res, { sent: true, email, report_type: report.report_type, sent_at: new Date().toISOString() });
  });

  // GET /api/social/reports/scheduled
  registerRoute('get', '/api/social/reports/scheduled', (req, res) => {
    const pid = resolvePageId(req);
    const recent = db.prepare(`
      SELECT report_type, count(*) as generation_count, max(generated_at) as last_generated
      FROM sm_reports_insights
      WHERE page_id = ?
      GROUP BY report_type
      ORDER BY last_generated DESC
    `).all(pid);
    json(res, recent);
  });

  // ============================================================
  //  EXPOSE HELPERS ON APP.LOCALS
  // ============================================================
  function exposeAdvancedHelpers(app) {
    if (app && app.locals) {
      app.locals.socialMediaAdvanced = {
        analyzeSentiment,
        generateAutoReply,
        moderateComment,
        generateContentSuggestion,
        calculateCompetitorGap,
        generateInsightsReport,
        buildNurturingStepOrder,
        processWebhookEvent,
        matchAutoReply,
        leadScoreFromSocial,
        INDUSTRY_AUTO_REPLIES,
        AI_PERSONAS
      };
    }
  }

  exposeAdvancedHelpers(app);

  console.log('  social-media-advanced: routes registered');
}

// ============================================================
//  EXPORT
// ============================================================
module.exports = {
  schema,
  seed,
  init,
  analyzeSentiment,
  generateAutoReply,
  moderateComment,
  generateContentSuggestion,
  calculateCompetitorGap,
  generateInsightsReport,
  buildNurturingStepOrder,
  processWebhookEvent,
  matchAutoReply,
  leadScoreFromSocial,
  INDUSTRY_AUTO_REPLIES,
  AI_PERSONAS
};
