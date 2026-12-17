// ============================================================
//  BOOKME BACKEND — SEO Suite
//  Comprehensive SEO module with Google Search Console API
//  integration, page analysis, schema.org markup, sitemaps,
//  robots.txt, keyword tracking, backlink monitoring, competitor
//  SEO analysis, and page speed audits.
//
//  Loaded by server.js via:
//    const seo = require('./patches/seo-suite.js');
//    db.exec(seo.schema); seo.seed(db);
//    seo.init(app, db, auth, audit, uuidv4);
// ============================================================

'use strict';

const { v4: uuidv4 } = require('uuid');

// ════════════════════════════════════════════════════════════════
//  DATABASE SCHEMA
// ════════════════════════════════════════════════════════════════
const schema = `
CREATE TABLE IF NOT EXISTS seo_meta_tags (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  page_url TEXT NOT NULL,
  title TEXT DEFAULT '',
  meta_description TEXT DEFAULT '',
  meta_keywords TEXT DEFAULT '',
  canonical_url TEXT DEFAULT '',
  robots TEXT DEFAULT 'index,follow',
  og_title TEXT DEFAULT '',
  og_description TEXT DEFAULT '',
  og_image TEXT DEFAULT '',
  og_type TEXT DEFAULT 'website',
  og_url TEXT DEFAULT '',
  twitter_card TEXT DEFAULT 'summary_large_image',
  twitter_title TEXT DEFAULT '',
  twitter_description TEXT DEFAULT '',
  twitter_image TEXT DEFAULT '',
  fb_app_id TEXT DEFAULT '',
  schema_markup TEXT DEFAULT '{}',
  hreflang TEXT DEFAULT '{}',
  focus_keyword TEXT DEFAULT '',
  secondary_keywords TEXT DEFAULT '[]',
  seo_score INTEGER DEFAULT 0,
  readability_score INTEGER DEFAULT 0,
  last_analyzed_at TEXT,
  industry_key TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS seo_sitemaps (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  sitemap_type TEXT DEFAULT 'xml',
  url TEXT NOT NULL,
  last_modified TEXT,
  change_frequency TEXT DEFAULT 'weekly',
  priority REAL DEFAULT 0.5,
  included INTEGER DEFAULT 1,
  sitemap_content TEXT DEFAULT '',
  total_urls INTEGER DEFAULT 0,
  last_generated_at TEXT,
  submitted_at TEXT,
  industry_key TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS seo_keywords (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  industry_key TEXT DEFAULT '',
  keyword TEXT NOT NULL,
  keyword_type TEXT DEFAULT 'focus',
  search_intent TEXT DEFAULT 'informational',
  target_url TEXT DEFAULT '',
  current_rank INTEGER DEFAULT 0,
  previous_rank INTEGER DEFAULT 0,
  best_rank INTEGER DEFAULT 0,
  search_volume INTEGER DEFAULT 0,
  difficulty_score INTEGER DEFAULT 0,
  cpc REAL DEFAULT 0,
  competition_score INTEGER DEFAULT 0,
  serp_features TEXT DEFAULT '[]',
  country TEXT DEFAULT 'IN',
  language TEXT DEFAULT 'en',
  device TEXT DEFAULT 'desktop',
  tracked_since TEXT DEFAULT (datetime('now')),
  last_checked_at TEXT,
  rank_history TEXT DEFAULT '[]',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS seo_search_console (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  property_url TEXT NOT NULL,
  date TEXT NOT NULL,
  clicks INTEGER DEFAULT 0,
  impressions INTEGER DEFAULT 0,
  ctr REAL DEFAULT 0,
  position REAL DEFAULT 0,
  queries TEXT DEFAULT '[]',
  pages TEXT DEFAULT '[]',
  countries TEXT DEFAULT '[]',
  devices TEXT DEFAULT '[]',
  search_appearance TEXT DEFAULT '{}',
  last_synced_at TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS seo_backlinks (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  target_url TEXT NOT NULL,
  source_url TEXT NOT NULL,
  source_domain TEXT DEFAULT '',
  anchor_text TEXT DEFAULT '',
  link_type TEXT DEFAULT 'dofollow',
  domain_authority INTEGER DEFAULT 0,
  page_authority INTEGER DEFAULT 0,
  spam_score INTEGER DEFAULT 0,
  first_seen TEXT,
  last_seen TEXT,
  status TEXT DEFAULT 'active',
  industry_key TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS seo_competitors (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  user_id TEXT,
  competitor_domain TEXT NOT NULL,
  competitor_name TEXT DEFAULT '',
  domain_authority INTEGER DEFAULT 0,
  total_backlinks INTEGER DEFAULT 0,
  total_keywords INTEGER DEFAULT 0,
  estimated_traffic INTEGER DEFAULT 0,
  top_keywords TEXT DEFAULT '[]',
  common_keywords TEXT DEFAULT '[]',
  industry_key TEXT DEFAULT '',
  last_analyzed_at TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS seo_audits (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  audit_url TEXT NOT NULL,
  audit_type TEXT DEFAULT 'full',
  overall_score INTEGER DEFAULT 0,
  meta_score INTEGER DEFAULT 0,
  content_score INTEGER DEFAULT 0,
  speed_score INTEGER DEFAULT 0,
  mobile_score INTEGER DEFAULT 0,
  link_score INTEGER DEFAULT 0,
  image_score INTEGER DEFAULT 0,
  schema_score INTEGER DEFAULT 0,
  issues_critical INTEGER DEFAULT 0,
  issues_warning INTEGER DEFAULT 0,
  issues_notice INTEGER DEFAULT 0,
  audit_data TEXT DEFAULT '{}',
  recommendations TEXT DEFAULT '[]',
  industry_key TEXT DEFAULT '',
  audited_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS seo_redirects (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  source_url TEXT NOT NULL,
  target_url TEXT NOT NULL,
  redirect_type TEXT DEFAULT '301',
  hit_count INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS seo_robots_txt (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  domain TEXT NOT NULL,
  content TEXT DEFAULT '',
  sitemaps TEXT DEFAULT '[]',
  last_generated_at TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_seo_meta_page ON seo_meta_tags(page_id);
CREATE INDEX IF NOT EXISTS idx_seo_meta_industry ON seo_meta_tags(industry_key);
CREATE INDEX IF NOT EXISTS idx_seo_sitemaps_page ON seo_sitemaps(page_id);
CREATE INDEX IF NOT EXISTS idx_seo_keywords_page ON seo_keywords(page_id);
CREATE INDEX IF NOT EXISTS idx_seo_keywords_industry ON seo_keywords(industry_key);
CREATE INDEX IF NOT EXISTS idx_seo_keywords_keyword ON seo_keywords(keyword);
CREATE INDEX IF NOT EXISTS idx_seo_gsc_page ON seo_search_console(page_id);
CREATE INDEX IF NOT EXISTS idx_seo_gsc_date ON seo_search_console(date);
CREATE INDEX IF NOT EXISTS idx_seo_backlinks_page ON seo_backlinks(page_id);
CREATE INDEX IF NOT EXISTS idx_seo_backlinks_domain ON seo_backlinks(source_domain);
CREATE INDEX IF NOT EXISTS idx_seo_competitors_page ON seo_competitors(page_id);
CREATE INDEX IF NOT EXISTS idx_seo_audits_page ON seo_audits(page_id);
CREATE INDEX IF NOT EXISTS idx_seo_redirects_page ON seo_redirects(page_id);
`;

// ════════════════════════════════════════════════════════════════
//  INDUSTRY-SPECIFIC SEO PRESETS
// ════════════════════════════════════════════════════════════════
const SEO_PRESETS = {
  it_services: {
    focusKeywords: ['IT services', 'digital transformation', 'cloud migration', 'cybersecurity', 'software development'],
    titlePattern: '{focus} | {brand} — Digital Transformation Partner',
    descriptionTemplate: '{brand} delivers AI-driven {focus} solutions for enterprises. Accelerate growth with our expert IT services.',
    schemaTypes: ['Organization', 'WebSite', 'Service'],
    targetPages: ['/services', '/about', '/contact', '/case-studies'],
    recommendations: ['Add FAQ schema to service pages', 'Optimize for Core Web Vitals', 'Build topical authority with blog']
  },
  healthcare_pharma: {
    focusKeywords: ['doctor appointment', 'telemedicine', 'health checkup', 'diagnostic center', 'hospital near me'],
    titlePattern: '{focus} | {brand} — Expert Healthcare Services',
    descriptionTemplate: 'Book {focus} with top specialists at {brand}. NABH accredited, 24/7 emergency care.',
    schemaTypes: ['LocalBusiness', 'MedicalBusiness', 'Article'],
    targetPages: ['/doctors', '/appointments', '/departments', '/health-packages'],
    recommendations: ['Add MedicalBusiness schema', 'Include doctor credentials', 'Add appointment availability schema']
  },
  ecommerce_retail: {
    focusKeywords: ['online shopping', 'best deals', 'free delivery', 'product reviews', 'cash on delivery'],
    titlePattern: 'Buy {focus} Online | Best Prices at {brand}',
    descriptionTemplate: 'Shop {focus} at {brand}. Free delivery, easy returns, COD available. Best deals today!',
    schemaTypes: ['Organization', 'Product', 'BreadcrumbList', 'FAQ'],
    targetPages: ['/products', '/categories', '/deals', '/about'],
    recommendations: ['Add Product schema with availability', 'Implement breadcrumbList', 'Optimize product images with alt text']
  },
  education_edtech: {
    focusKeywords: ['online courses', 'certification programs', 'live classes', 'skill development', 'placement assistance'],
    titlePattern: '{focus} — Online Learning | {brand}',
    descriptionTemplate: 'Learn {focus} with {brand}. 50K+ learners, industry certifications, 100% placement support.',
    schemaTypes: ['Course', 'EducationalOrganization', 'Article', 'FAQ'],
    targetPages: ['/courses', '/about', '/placement', '/contact'],
    recommendations: ['Add Course schema for each program', 'Include course duration and instructor', 'Add aggregate rating schema']
  },
  real_estate: {
    focusKeywords: ['properties for sale', 'luxury apartments', 'RERA approved', 'ready to move', 'home loan'],
    titlePattern: '{focus} in {city} | {brand} — RERA Approved',
    descriptionTemplate: 'Explore premium {focus} at {brand}. RERA approved projects, easy home loans, virtual tours.',
    schemaTypes: ['LocalBusiness', 'Product', 'BreadcrumbList', 'FAQ', 'Review'],
    targetPages: ['/projects', '/about', '/gallery', '/contact'],
    recommendations: ['Add RealEstate schema', 'Include property specifications', 'Add virtual tour links']
  },
  hospitality_hotels: {
    focusKeywords: ['hotel booking', 'luxury resort', 'best hotel', 'room rates', 'weekend getaway'],
    titlePattern: '{focus} — Book Now | {brand}',
    descriptionTemplate: 'Book {focus} at {brand}. Best rates guaranteed, free cancellation, premium amenities.',
    schemaTypes: ['Hotel', 'LocalBusiness', 'Review', 'BreadcrumbList'],
    targetPages: ['/rooms', '/amenities', '/gallery', '/booking'],
    recommendations: ['Add Hotel schema with pricing', 'Include availability calendar', 'Add aggregate review rating']
  },
  default: {
    focusKeywords: [],
    titlePattern: '{page} | {brand}',
    descriptionTemplate: 'Learn more about {page} at {brand}.',
    schemaTypes: ['Organization', 'WebSite', 'WebPage'],
    targetPages: ['/'],
    recommendations: ['Add Organization schema', 'Optimize title tags', 'Improve meta descriptions', 'Add alt text to images']
  }
};

// ════════════════════════════════════════════════════════════════
//  HELPER FUNCTIONS
// ════════════════════════════════════════════════════════════════

function generateSitemapXML(urls, settings) {
  const baseUrl = (settings && settings.baseUrl) || '';
  const today = new Date().toISOString().split('T')[0];
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n';
  xml += '        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"\n';
  xml += '        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9\n';
  xml += '        http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">\n';

  const urlList = Array.isArray(urls) ? urls : [];
  urlList.forEach(u => {
    const loc = (u.url && u.url.startsWith('http')) ? u.url : baseUrl + (u.url || '');
    const lastmod = u.last_modified || today;
    const freq = u.change_frequency || 'weekly';
    const priority = u.priority !== undefined ? u.priority : 0.5;
    xml += '  <url>\n';
    xml += `    <loc>${escapeXml(loc)}</loc>\n`;
    xml += `    <lastmod>${lastmod}</lastmod>\n`;
    xml += `    <changefreq>${freq}</changefreq>\n`;
    xml += `    <priority>${priority.toFixed(1)}</priority>\n`;
    xml += '  </url>\n';
  });

  xml += '</urlset>';
  return xml;
}

function generateSitemapIndex(sitemaps, baseUrl) {
  const today = new Date().toISOString().split('T')[0];
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  xml += '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
  (Array.isArray(sitemaps) ? sitemaps : []).forEach(s => {
    const loc = (s.url && s.url.startsWith('http')) ? s.url : baseUrl + (s.url || '');
    xml += '  <sitemap>\n';
    xml += `    <loc>${escapeXml(loc)}</loc>\n`;
    xml += `    <lastmod>${today}</lastmod>\n`;
    xml += '  </sitemap>\n';
  });
  xml += '</sitemapindex>';
  return xml;
}

function generateRobotsTxt(rules, sitemapList) {
  let content = '';
  if (rules && Array.isArray(rules.userAgents)) {
    rules.userAgents.forEach(ua => {
      content += `User-agent: ${ua}\n`;
      const agentRules = rules.rules || {};
      const r = agentRules[ua] || agentRules['*'] || {};
      if (r.allow && Array.isArray(r.allow)) {
        r.allow.forEach(p => { content += `Allow: ${p}\n`; });
      }
      if (r.disallow && Array.isArray(r.disallow)) {
        r.disallow.forEach(p => { content += `Disallow: ${p}\n`; });
      }
      if (r.crawlDelay) content += `Crawl-delay: ${r.crawlDelay}\n`;
    });
  } else {
    content += 'User-agent: *\n';
    content += 'Allow: /\n';
    const disallow = rules && rules.disallow ? rules.disallow : [];
    (Array.isArray(disallow) ? disallow : []).forEach(p => { content += `Disallow: ${p}\n`; });
    if (rules && rules.crawlDelay) content += `Crawl-delay: ${rules.crawlDelay}\n`;
  }
  const sm = Array.isArray(sitemapList) ? sitemapList : [];
  sm.forEach(s => {
    const sitemapUrl = (s.startsWith('http')) ? s : (rules && rules.baseUrl ? rules.baseUrl + s : s);
    content += `\nSitemap: ${sitemapUrl}\n`;
  });
  return content.trim() + '\n';
}

function calculateSEOScore(pageData) {
  if (!pageData) return 0;
  let score = 0;
  const maxScore = 100;

  // Title (15 pts)
  const title = (pageData.title || '').trim();
  if (title.length > 0) { score += 5; }
  if (title.length >= 30 && title.length <= 65) { score += 10; }
  else if (title.length >= 20) { score += 5; }

  // Meta description (15 pts)
  const desc = (pageData.meta_description || '').trim();
  if (desc.length > 0) { score += 5; }
  if (desc.length >= 120 && desc.length <= 160) { score += 10; }
  else if (desc.length >= 80) { score += 5; }

  // Canonical URL (10 pts)
  if (pageData.canonical_url) { score += 10; }

  // Meta keywords (5 pts)
  if (pageData.meta_keywords && pageData.meta_keywords.length > 0) { score += 5; }

  // Open Graph (15 pts)
  let ogScore = 0;
  if (pageData.og_title) ogScore++;
  if (pageData.og_description) ogScore++;
  if (pageData.og_image) ogScore++;
  if (pageData.og_type) ogScore++;
  if (pageData.og_url) ogScore++;
  score += Math.min(ogScore * 3, 15);

  // Twitter Card (10 pts)
  let twScore = 0;
  if (pageData.twitter_card) twScore++;
  if (pageData.twitter_title) twScore++;
  if (pageData.twitter_description) twScore++;
  if (pageData.twitter_image) twScore++;
  score += Math.min(twScore * 2.5, 10);

  // Schema markup (15 pts)
  let schemaScore = 0;
  try {
    const sm = JSON.parse(pageData.schema_markup || '{}');
    if (sm['@type'] || sm['@context']) schemaScore = 15;
    else if (Object.keys(sm).length > 0) schemaScore = 8;
  } catch (e) { schemaScore = 0; }
  score += schemaScore;

  // Hreflang (5 pts)
  try {
    const hl = JSON.parse(pageData.hreflang || '{}');
    if (Object.keys(hl).length > 0) score += 5;
  } catch (e) { /* no hreflang */ }

  // Robots (5 pts)
  if (pageData.robots && pageData.robots.includes('index')) score += 5;

  // Focus keyword (5 pts)
  if (pageData.focus_keyword && pageData.focus_keyword.length > 0) score += 5;

  return Math.min(Math.round(score), maxScore);
}

function generateSchemaMarkup(type, data) {
  const ctx = 'https://schema.org';
  const base = { '@context': ctx, '@type': type };

  const generators = {
    Organization: (d) => ({
      ...base,
      name: d.name || '',
      url: d.url || '',
      logo: d.logo || '',
      description: d.description || '',
      email: d.email || '',
      telephone: d.telephone || '',
      address: d.address ? { '@type': 'PostalAddress', ...d.address } : undefined,
      sameAs: Array.isArray(d.sameAs) ? d.sameAs : []
    }),
    LocalBusiness: (d) => ({
      ...base,
      name: d.name || '',
      image: d.image || '',
      description: d.description || '',
      telephone: d.telephone || '',
      address: d.address ? { '@type': 'PostalAddress', streetAddress: d.address.street || '', addressLocality: d.address.city || '', addressRegion: d.address.state || '', postalCode: d.address.pincode || '', addressCountry: d.address.country || 'IN' } : undefined,
      priceRange: d.priceRange || '₹₹',
      openingHours: Array.isArray(d.openingHours) ? d.openingHours : []
    }),
    Product: (d) => ({
      ...base,
      name: d.name || '',
      description: d.description || '',
      image: Array.isArray(d.image) ? d.image : (d.image ? [d.image] : []),
      brand: d.brand ? { '@type': 'Brand', name: d.brand } : undefined,
      offers: d.offers ? { '@type': 'Offer', price: d.offers.price || '', priceCurrency: d.offers.currency || 'INR', availability: d.offers.availability || 'https://schema.org/InStock' } : undefined,
      aggregateRating: d.aggregateRating ? { '@type': 'AggregateRating', ratingValue: d.aggregateRating.ratingValue || '', reviewCount: d.aggregateRating.reviewCount || '' } : undefined
    }),
    Service: (d) => ({
      ...base,
      name: d.name || '',
      description: d.description || '',
      provider: d.provider ? { '@type': 'Organization', name: d.provider } : undefined,
      areaServed: d.areaServed || 'IN',
      offers: d.offers ? { '@type': 'Offer', price: d.offers.price || '', priceCurrency: d.offers.currency || 'INR' } : undefined
    }),
    Article: (d) => ({
      ...base,
      headline: d.headline || '',
      description: d.description || '',
      image: d.image || '',
      author: d.author ? { '@type': 'Person', name: d.author } : undefined,
      datePublished: d.datePublished || '',
      dateModified: d.dateModified || '',
      publisher: d.publisher ? { '@type': 'Organization', name: d.publisher, logo: d.publisherLogo ? { '@type': 'ImageObject', url: d.publisherLogo } : undefined } : undefined
    }),
    BlogPosting: (d) => ({
      ...base,
      headline: d.headline || '',
      description: d.description || '',
      image: d.image || '',
      datePublished: d.datePublished || '',
      dateModified: d.dateModified || '',
      author: d.author ? { '@type': 'Person', name: d.author } : undefined,
      publisher: d.publisher ? { '@type': 'Organization', name: d.publisher } : undefined
    }),
    Event: (d) => ({
      ...base,
      name: d.name || '',
      description: d.description || '',
      startDate: d.startDate || '',
      endDate: d.endDate || '',
      location: d.location ? { '@type': 'Place', name: d.location.name, address: d.location.address } : undefined,
      organizer: d.organizer ? { '@type': 'Organization', name: d.organizer } : undefined,
      offers: d.offers ? { '@type': 'Offer', price: d.offers.price || '', priceCurrency: d.offers.currency || 'INR' } : undefined
    }),
    Recipe: (d) => ({
      ...base,
      name: d.name || '',
      description: d.description || '',
      image: d.image || '',
      prepTime: d.prepTime || '',
      cookTime: d.cookTime || '',
      totalTime: d.totalTime || '',
      recipeYield: d.recipeYield || '',
      recipeIngredient: Array.isArray(d.recipeIngredient) ? d.recipeIngredient : [],
      recipeInstructions: Array.isArray(d.recipeInstructions) ? d.recipeInstructions : [],
      nutrition: d.nutrition ? { '@type': 'NutritionInformation', ...d.nutrition } : undefined
    }),
    FAQ: (d) => ({
      ...base,
      mainEntity: Array.isArray(d.questions) ? d.questions.map(q => ({
        '@type': 'Question',
        name: q.question || '',
        acceptedAnswer: { '@type': 'Answer', text: q.answer || '' }
      })) : []
    }),
    HowTo: (d) => ({
      ...base,
      name: d.name || '',
      description: d.description || '',
      step: Array.isArray(d.steps) ? d.steps.map((s, i) => ({
        '@type': 'HowToStep',
        position: i + 1,
        name: s.name || `Step ${i + 1}`,
        text: s.text || ''
      })) : [],
      totalTime: d.totalTime || ''
    }),
    Course: (d) => ({
      ...base,
      name: d.name || '',
      description: d.description || '',
      provider: d.provider ? { '@type': 'Organization', name: d.provider } : undefined
    }),
    JobPosting: (d) => ({
      ...base,
      title: d.title || '',
      description: d.description || '',
      datePosted: d.datePosted || '',
      employmentType: d.employmentType || 'FULL_TIME',
      hiringOrganization: d.hiringOrganization ? { '@type': 'Organization', name: d.hiringOrganization } : undefined,
      jobLocation: d.jobLocation ? { '@type': 'Place', address: d.jobLocation } : undefined,
      baseSalary: d.baseSalary ? { '@type': 'MonetaryAmount', currency: 'INR', value: d.baseSalary } : undefined
    }),
    Person: (d) => ({
      ...base,
      name: d.name || '',
      jobTitle: d.jobTitle || '',
      description: d.description || '',
      image: d.image || '',
      sameAs: Array.isArray(d.sameAs) ? d.sameAs : [],
      worksFor: d.worksFor ? { '@type': 'Organization', name: d.worksFor } : undefined
    }),
    Review: (d) => ({
      ...base,
      itemReviewed: d.itemReviewed || '',
      reviewRating: d.rating ? { '@type': 'Rating', ratingValue: d.rating, bestRating: 5, worstRating: 1 } : undefined,
      author: d.author ? { '@type': 'Person', name: d.author } : undefined,
      reviewBody: d.reviewBody || ''
    }),
    BreadcrumbList: (d) => ({
      ...base,
      itemListElement: Array.isArray(d.items) ? d.items.map((item, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: item.name || '',
        item: item.url || ''
      })) : []
    }),
    WebSite: (d) => ({
      ...base,
      name: d.name || '',
      description: d.description || '',
      url: d.url || '',
      potentialAction: d.searchAction ? { '@type': 'SearchAction', target: d.searchAction.target || '', 'query-input': 'required name=search_term_string' } : undefined
    }),
    WebPage: (d) => ({
      ...base,
      name: d.name || '',
      description: d.description || '',
      url: d.url || '',
      isPartOf: d.isPartOf ? { '@type': 'WebSite', name: d.isPartOf } : undefined
    }),
    MedicalBusiness: (d) => ({
      ...base,
      name: d.name || '',
      description: d.description || '',
      telephone: d.telephone || '',
      address: d.address ? { '@type': 'PostalAddress', ...d.address } : undefined,
      medicalSpecialty: d.medicalSpecialty || ''
    }),
    FinancialProduct: (d) => ({
      ...base,
      name: d.name || '',
      description: d.description || '',
      provider: d.provider ? { '@type': 'Organization', name: d.provider } : undefined,
      annualPercentageRate: d.apr || ''
    }),
    Restaurant: (d) => ({
      ...base,
      name: d.name || '',
      description: d.description || '',
      image: d.image || '',
      telephone: d.telephone || '',
      address: d.address ? { '@type': 'PostalAddress', streetAddress: d.address.street || '', addressLocality: d.address.city || '', addressRegion: d.address.state || '', postalCode: d.address.pincode || '', addressCountry: 'IN' } : undefined,
      servesCuisine: Array.isArray(d.servesCuisine) ? d.servesCuisine : [],
      priceRange: d.priceRange || '₹₹',
      openingHoursSpecification: Array.isArray(d.openingHours) ? d.openingHours.map(h => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: h.day, opens: h.opens, closes: h.closes })) : []
    }),
    Hotel: (d) => ({
      ...base,
      name: d.name || '',
      description: d.description || '',
      image: d.image || '',
      telephone: d.telephone || '',
      address: d.address ? { '@type': 'PostalAddress', streetAddress: d.address.street || '', addressLocality: d.address.city || '', addressRegion: d.address.state || '', postalCode: d.address.pincode || '', addressCountry: 'IN' } : undefined,
      starRating: d.starRating ? { '@type': 'Rating', ratingValue: d.starRating } : undefined,
      priceRange: d.priceRange || '₹₹'
    }),
    VacationRental: (d) => ({
      ...base,
      name: d.name || '',
      description: d.description || '',
      image: Array.isArray(d.image) ? d.image : [],
      address: d.address ? { '@type': 'PostalAddress', ...d.address } : undefined,
      offers: d.offers ? { '@type': 'Offer', price: d.offers.price || '', priceCurrency: d.offers.currency || 'INR' } : undefined
    }),
    AutoDealer: (d) => ({
      ...base,
      name: d.name || '',
      description: d.description || '',
      telephone: d.telephone || '',
      address: d.address ? { '@type': 'PostalAddress', ...d.address } : undefined,
      hasOfferCatalog: d.hasOfferCatalog ? { '@type': 'OfferCatalog', name: d.hasOfferCatalog } : undefined
    }),
    EducationalOrganization: (d) => ({
      ...base,
      name: d.name || '',
      description: d.description || '',
      telephone: d.telephone || '',
      address: d.address ? { '@type': 'PostalAddress', ...d.address } : undefined
    })
  };

  const generator = generators[type];
  const result = generator ? generator(data || {}) : base;
  return JSON.stringify(result);
}

function extractFocusKeyword(content) {
  if (!content || typeof content !== 'string') return '';
  const words = content.toLowerCase().replace(/[^\w\s]/g, '').split(/\s+/).filter(w => w.length > 3);
  const stopWords = new Set(['this', 'that', 'with', 'from', 'have', 'been', 'their', 'about', 'would', 'could', 'which', 'there', 'other', 'more', 'some', 'like', 'into', 'when', 'make', 'than', 'them', 'each', 'also', 'just', 'over', 'such', 'after', 'before', 'between', 'your', 'only', 'very', 'most', 'because', 'should', 'does', 'doing', 'during', 'both', 'where']);
  const filtered = words.filter(w => !stopWords.has(w));
  const freq = {};
  filtered.forEach(w => { freq[w] = (freq[w] || 0) + 1; });
  const sorted = Object.entries(freq).sort((a, b) => b[1] - a[1]);
  return sorted.length > 0 ? sorted[0][0] : '';
}

function analyzeReadability(content) {
  if (!content || typeof content !== 'string') return 0;
  const text = content.trim();
  if (text.length === 0) return 0;

  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const words = text.split(/\s+/).filter(w => w.length > 0);
  const syllables = words.reduce((sum, word) => sum + countSyllables(word), 0);

  if (sentences.length === 0 || words.length === 0) return 0;

  const avgSentenceLength = words.length / sentences.length;
  const avgSyllablesPerWord = syllables / words.length;

  // Simplified Flesch-Kincaid approximation
  let score = 100 - (avgSentenceLength * 1.5) - (avgSyllablesPerWord * 30);
  score = Math.max(0, Math.min(100, Math.round(score)));
  return score;
}

function countSyllables(word) {
  word = word.toLowerCase().replace(/[^a-z]/g, '');
  if (word.length <= 2) return 1;
  word = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
  word = word.replace(/^y/, '');
  const matches = word.match(/[aeiouy]{1,2}/g);
  return matches ? matches.length : 1;
}

function generateMetaTags(pageData) {
  const tags = {};
  const fields = ['title', 'meta_description', 'meta_keywords', 'canonical_url', 'robots',
    'og_title', 'og_description', 'og_image', 'og_type', 'og_url',
    'twitter_card', 'twitter_title', 'twitter_description', 'twitter_image', 'fb_app_id'];
  fields.forEach(f => {
    if (pageData[f]) tags[f] = pageData[f];
  });
  if (!tags.og_type) tags.og_type = 'website';
  if (!tags.twitter_card) tags.twitter_card = 'summary_large_image';
  if (!tags.og_url) tags.og_url = tags.canonical_url || '';
  return tags;
}

function calculateKeywordDifficulty(keyword) {
  if (!keyword || typeof keyword !== 'string') return 0;
  const words = keyword.split(/\s+/).length;
  const len = keyword.length;
  let difficulty = 0;

  // Longer keywords are easier (long-tail)
  difficulty += Math.max(0, 50 - (words * 10));

  // Very short keywords are harder
  if (words <= 2) difficulty += 30;

  // Very long keywords might be too specific
  if (words > 6) difficulty -= 10;

  // Length factor
  if (len < 10) difficulty += 10;

  return Math.max(0, Math.min(100, Math.round(difficulty)));
}

function generateSEOReport(pageId, dateRange) {
  const days = (dateRange && dateRange.days) ? dateRange.days : 30;
  const meta = db.prepare('SELECT * FROM seo_meta_tags WHERE page_id = ?').get(pageId);
  const keywords = db.prepare('SELECT * FROM seo_keywords WHERE page_id = ?').all(pageId);
  const backlinks = db.prepare('SELECT * FROM seo_backlinks WHERE page_id = ?').all(pageId);
  const audits = db.prepare('SELECT * FROM seo_audits WHERE page_id = ? ORDER BY audited_at DESC LIMIT 5').all(pageId);
  const consoleData = db.prepare('SELECT * FROM seo_search_console WHERE page_id = ? AND date >= date("now", ?)').all(pageId, `-${days} days`);

  const totalClicks = consoleData.reduce((sum, r) => sum + (r.clicks || 0), 0);
  const totalImpressions = consoleData.reduce((sum, r) => sum + (r.impressions || 0), 0);
  const avgCtr = totalImpressions > 0 ? ((totalClicks / totalImpressions) * 100).toFixed(2) : 0;
  const avgPosition = consoleData.length > 0 ? (consoleData.reduce((s, r) => s + (r.position || 0), 0) / consoleData.length).toFixed(1) : 0;

  const dofollowCount = backlinks.filter(b => b.link_type === 'dofollow').length;
  const avgDA = backlinks.length > 0 ? Math.round(backlinks.reduce((s, b) => s + (b.domain_authority || 0), 0) / backlinks.length) : 0;

  const topKeywords = keywords
    .filter(k => k.current_rank > 0)
    .sort((a, b) => a.current_rank - b.current_rank)
    .slice(0, 10);

  return {
    pageId,
    dateRange: { days },
    seoScore: meta ? meta.seo_score : 0,
    readabilityScore: meta ? meta.readability_score : 0,
    focusKeyword: meta ? meta.focus_keyword : '',
    gsc: { totalClicks, totalImpressions, avgCtr, avgPosition },
    keywords: { total: keywords.length, topKeywords },
    backlinks: { total: backlinks.length, dofollowCount, avgDA },
    audits: audits.map(a => ({ score: a.overall_score, date: a.audited_at, issues: a.issues_critical + a.issues_warning + a.issues_notice })),
    generatedAt: new Date().toISOString()
  };
}

// ════════════════════════════════════════════════════════════════
//  XML/JSON UTILITY
// ════════════════════════════════════════════════════════════════
function escapeXml(str) {
  return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function jsonResponse(res, data, statusCode) {
  res.status(statusCode || 200).json(data);
}

function errorResponse(res, message, statusCode) {
  res.status(statusCode || 400).json({ error: message });
}

function requirePageId(req) {
  const pid = req.params.pageId || req.params.id || req.body.page_id;
  if (!pid) return null;
  return pid;
}

function parseOptionalJson(value, fallback) {
  try {
    const parsed = JSON.parse(value || '{}');
    return parsed;
  } catch (e) {
    return fallback || {};
  }
}

// ════════════════════════════════════════════════════════════════
//  SEED
// ════════════════════════════════════════════════════════════════
function seed(db) {
  const presetKeys = Object.keys(SEO_PRESETS);
  if (presetKeys.length === 0) return;

  // Seed default sitemap config if none exists
  const sitemapCount = db.prepare('SELECT count(*) as c FROM seo_sitemaps').get().c;
  if (sitemapCount === 0) {
    const ins = db.prepare('INSERT INTO seo_sitemaps (id, page_id, sitemap_type, url, change_frequency, priority, total_urls, included) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    presetKeys.forEach(key => {
      if (key === 'default') return;
      const preset = SEO_PRESETS[key];
      if (preset && preset.targetPages) {
        preset.targetPages.forEach((url, i) => {
          ins.run(uuidv4(), 'default', 'xml', url, 'weekly', i === 0 ? 1.0 : 0.8, 0, 1);
        });
      }
    });
  }

  // Seed default robots.txt if none exists
  const robotsCount = db.prepare('SELECT count(*) as c FROM seo_robots_txt').get().c;
  if (robotsCount === 0) {
    const ins = db.prepare('INSERT INTO seo_robots_txt (id, page_id, domain, content, sitemaps) VALUES (?, ?, ?, ?, ?)');
    ins.run(uuidv4(), 'default', '', 'User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin/\nCrawl-delay: 1\n', '[]');
  }

  // Seed default meta tags entry if none exists
  const metaCount = db.prepare('SELECT count(*) as c FROM seo_meta_tags').get().c;
  if (metaCount === 0) {
    const ins = db.prepare('INSERT INTO seo_meta_tags (id, page_id, page_url, title, meta_description, focus_keyword, robots, seo_score, industry_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
    presetKeys.forEach(key => {
      if (key === 'default') return;
      const preset = SEO_PRESETS[key];
      if (preset && preset.targetPages && preset.targetPages.length > 0) {
        const kw = preset.focusKeywords && preset.focusKeywords.length > 0 ? preset.focusKeywords[0] : '';
        const title = preset.titlePattern.replace('{focus}', kw).replace('{brand}', '');
        const desc = preset.descriptionTemplate.replace('{focus}', kw).replace('{brand}', '');
        ins.run(uuidv4(), 'default', preset.targetPages[0], title, desc, kw, 'index,follow', 50, key);
      }
    });
  }
}

// ════════════════════════════════════════════════════════════════
//  GSC API HELPER
// ════════════════════════════════════════════════════════════════
function syncSearchConsoleData(db, pageId, propertyUrl, data) {
  if (!data || !Array.isArray(data.rows)) return;
  const today = new Date().toISOString().split('T')[0];
  const ins = db.prepare(`INSERT OR REPLACE INTO seo_search_console
    (id, page_id, property_url, date, clicks, impressions, ctr, position, queries, pages, countries, devices, search_appearance, last_synced_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);

  data.rows.forEach(row => {
    const id = uuidv4();
    const date = row.keys && row.keys[0] ? row.keys[0] : today;
    const queries = row.queries || (row.keys ? row.keys : []);
    const pages = row.pages || [];
    const countries = row.countries || [];
    const devices = row.devices || [];
    const searchAppearance = row.searchAppearance || {};
    ins.run(id, pageId, propertyUrl, date,
      row.clicks || 0, row.impressions || 0,
      parseFloat((row.ctr || 0).toFixed(4)),
      parseFloat((row.position || 0).toFixed(2)),
      JSON.stringify(queries), JSON.stringify(pages),
      JSON.stringify(countries), JSON.stringify(devices),
      JSON.stringify(searchAppearance), new Date().toISOString()
    );
  });
}

// ════════════════════════════════════════════════════════════════
//  AUDIT ENGINE
// ════════════════════════════════════════════════════════════════
function runSEOAudit(db, pageId, auditUrl, industryKey) {
  const meta = db.prepare('SELECT * FROM seo_meta_tags WHERE page_id = ?').get(pageId);
  const now = new Date().toISOString();

  if (!meta) {
    return { error: 'No meta tags found for this page. Configure meta tags first.' };
  }

  let metaScore = 0, contentScore = 0, speedScore = 0, mobileScore = 0;
  let linkScore = 0, imageScore = 0, schemaScore = 0;
  const issues = { critical: [], warning: [], notice: [] };
  const recommendations = [];

  // Meta analysis (max 100)
  if (meta.title) {
    metaScore += 25;
    if (meta.title.length < 30) { issues.warning.push('Title too short (< 30 chars)'); recommendations.push('Increase title length to 30-65 characters'); }
    else if (meta.title.length > 65) { issues.warning.push('Title too long (> 65 chars)'); recommendations.push('Shorten title to 30-65 characters'); }
  } else { issues.critical.push('Missing page title'); recommendations.push('Add a descriptive page title'); }
  if (meta.title && meta.title.length >= 30 && meta.title.length <= 65) metaScore += 25;

  if (meta.meta_description) {
    metaScore += 25;
    if (meta.meta_description.length < 120) { issues.warning.push('Meta description too short'); recommendations.push('Expand meta description to 120-160 characters'); }
    else if (meta.meta_description.length > 160) { issues.warning.push('Meta description too long'); recommendations.push('Trim meta description to 120-160 characters'); }
    else metaScore += 25;
  } else { issues.critical.push('Missing meta description'); recommendations.push('Add a compelling meta description'); }

  if (meta.canonical_url) metaScore += 25;
  else { issues.warning.push('Missing canonical URL'); recommendations.push('Set canonical URL to avoid duplicate content'); }

  if (meta.focus_keyword) {
    metaScore += 15;
    if (meta.title && !meta.title.toLowerCase().includes(meta.focus_keyword.toLowerCase())) {
      issues.notice.push('Focus keyword not in title');
      recommendations.push('Include focus keyword in the page title');
    }
    if (meta.meta_description && !meta.meta_description.toLowerCase().includes(meta.focus_keyword.toLowerCase())) {
      issues.notice.push('Focus keyword not in meta description');
      recommendations.push('Include focus keyword in meta description');
    }
  } else { issues.notice.push('No focus keyword set'); }
  metaScore = Math.min(metaScore, 100);

  // Schema analysis (max 100)
  try {
    const sm = JSON.parse(meta.schema_markup || '{}');
    if (Object.keys(sm).length > 0) {
      schemaScore = 80;
      if (sm['@type']) schemaScore += 20;
      else { issues.warning.push('Schema missing @type'); recommendations.push('Add @type to schema markup'); }
    } else { issues.warning.push('No schema markup found'); recommendations.push('Add structured data (schema.org) markup'); }
  } catch (e) {
    schemaScore = 0;
    issues.critical.push('Invalid schema markup JSON');
  }

  // Content score (based on readability, keywords)
  const readability = meta.readability_score || 0;
  if (readability >= 60) { contentScore = 90; }
  else if (readability >= 40) { contentScore = 70; }
  else if (readability > 0) { contentScore = 50; }
  else { contentScore = 20; issues.warning.push('Content not analyzed yet'); }

  if (meta.secondary_keywords && meta.secondary_keywords !== '[]') {
    const secKws = JSON.parse(meta.secondary_keywords || '[]');
    if (secKws.length > 0) contentScore += 10;
  } else { issues.notice.push('No secondary keywords'); }
  contentScore = Math.min(contentScore, 100);

  // Speed score (placeholder — would integrate with actual PageSpeed API)
  speedScore = 65;
  issues.warning.push('Page speed analysis requires PageSpeed Insights API integration');
  recommendations.push('Optimize images and enable compression for better speed');

  // Mobile score (placeholder)
  mobileScore = 70;
  issues.warning.push('Mobile analysis requires responsive testing');

  // Link score
  const backlinks = db.prepare('SELECT * FROM seo_backlinks WHERE page_id = ?').all(pageId);
  const dofollow = backlinks.filter(b => b.link_type === 'dofollow').length;
  if (dofollow > 0) {
    linkScore = Math.min(50 + dofollow * 2, 100);
  } else {
    linkScore = 20;
    issues.warning.push('No backlinks found');
    recommendations.push('Build quality backlinks from authoritative sites');
  }

  // Image score
  imageScore = 60;
  if (!meta.og_image) { issues.warning.push('Missing Open Graph image'); recommendations.push('Add an OG image for social sharing'); }
  if (!meta.twitter_image) { issues.warning.push('Missing Twitter Card image'); }
  if (meta.og_image) imageScore += 20;
  if (meta.twitter_image) imageScore += 20;
  imageScore = Math.min(imageScore, 100);

  // Overall score
  const overallScore = Math.round(
    (metaScore * 0.25) + (contentScore * 0.2) + (speedScore * 0.15) +
    (mobileScore * 0.1) + (linkScore * 0.15) + (imageScore * 0.075) + (schemaScore * 0.075)
  );

  // Save audit
  const auditId = uuidv4();
  db.prepare(`INSERT INTO seo_audits
    (id, page_id, audit_url, audit_type, overall_score, meta_score, content_score, speed_score, mobile_score, link_score, image_score, schema_score,
     issues_critical, issues_warning, issues_notice, audit_data, recommendations, industry_key, audited_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    auditId, pageId, auditUrl, 'full', overallScore, metaScore, contentScore,
    speedScore, mobileScore, linkScore, imageScore, schemaScore,
    issues.critical.length, issues.warning.length, issues.notice.length,
    JSON.stringify({ issues, rawScores: { metaScore, contentScore, speedScore, mobileScore, linkScore, imageScore, schemaScore } }),
    JSON.stringify(recommendations), industryKey || '', now
  );

  return {
    auditId,
    overallScore,
    scores: { meta: metaScore, content: contentScore, speed: speedScore, mobile: mobileScore, link: linkScore, image: imageScore, schema: schemaScore },
    issues: { critical: issues.critical.length, warning: issues.warning.length, notice: issues.notice.length },
    issueDetails: issues,
    recommendations,
    auditedAt: now
  };
}

// ════════════════════════════════════════════════════════════════
//  INIT
// ════════════════════════════════════════════════════════════════
function init(application, db, auth, audit, _uuidv4) {
  const app = application;
  const U = _uuidv4 || uuidv4;

  if (!app || !db) {
    console.warn('  seo-suite: host app/db not found, skipping route registration.');
    return;
  }

  // ════════════════════════════════════════════════════════════════
  //  META TAGS — 8 routes
  // ════════════════════════════════════════════════════════════════

  // GET /api/seo/meta/:pageId
  app.get('/api/seo/meta/:pageId', (req, res) => {
    const row = db.prepare('SELECT * FROM seo_meta_tags WHERE page_id = ?').get(req.params.pageId);
    if (!row) return jsonResponse(res, { found: false });
    const result = { ...row, schema_markup: parseOptionalJson(row.schema_markup, {}), hreflang: parseOptionalJson(row.hreflang, {}), secondary_keywords: JSON.parse(row.secondary_keywords || '[]') };
    jsonResponse(res, { found: true, data: result });
  });

  // PUT /api/seo/meta/:pageId
  app.put('/api/seo/meta/:pageId', (req, res) => {
    const pageId = req.params.pageId;
    const body = req.body || {};
    const existing = db.prepare('SELECT * FROM seo_meta_tags WHERE page_id = ?').get(pageId);
    const now = new Date().toISOString();

    if (existing) {
      const updates = [];
      const params = [];
      const fields = ['page_url', 'title', 'meta_description', 'meta_keywords', 'canonical_url', 'robots',
        'og_title', 'og_description', 'og_image', 'og_type', 'og_url',
        'twitter_card', 'twitter_title', 'twitter_description', 'twitter_image', 'fb_app_id',
        'focus_keyword', 'industry_key'];
      fields.forEach(f => {
        if (body[f] !== undefined) { updates.push(`${f} = ?`); params.push(body[f]); }
      });

      if (body.schema_markup !== undefined) {
        const smStr = typeof body.schema_markup === 'string' ? body.schema_markup : JSON.stringify(body.schema_markup);
        updates.push('schema_markup = ?'); params.push(smStr);
      }
      if (body.hreflang !== undefined) {
        const hlStr = typeof body.hreflang === 'string' ? body.hreflang : JSON.stringify(body.hreflang);
        updates.push('hreflang = ?'); params.push(hlStr);
      }
      if (body.secondary_keywords !== undefined) {
        const skStr = typeof body.secondary_keywords === 'string' ? body.secondary_keywords : JSON.stringify(body.secondary_keywords);
        updates.push('secondary_keywords = ?'); params.push(skStr);
      }

      updates.push('updated_at = ?'); params.push(now);

      const seoScore = calculateSEOScore(body);
      updates.push('seo_score = ?'); params.push(seoScore);

      if (body.page_url) {
        const readability = analyzeReadability(body.meta_description || '') + analyzeReadability(body.title || '');
        const rScore = Math.min(100, Math.round(readability / 2));
        updates.push('readability_score = ?'); params.push(rScore);
      }

      updates.push('last_analyzed_at = ?'); params.push(now);
      params.push(pageId);

      db.prepare(`UPDATE seo_meta_tags SET ${updates.join(', ')} WHERE page_id = ?`).run(...params);
      jsonResponse(res, { updated: true, seoScore, pageId });
    } else {
      const id = U();
      const schemaMarkup = typeof body.schema_markup === 'string' ? body.schema_markup : JSON.stringify(body.schema_markup || {});
      const hreflang = typeof body.hreflang === 'string' ? body.hreflang : JSON.stringify(body.hreflang || {});
      const secondaryKeywords = typeof body.secondary_keywords === 'string' ? body.secondary_keywords : JSON.stringify(body.secondary_keywords || []);
      const seoScore = calculateSEOScore(body);
      const readability = body.page_url ? Math.min(100, Math.round((analyzeReadability(body.meta_description || '') + analyzeReadability(body.title || '')) / 2)) : 0;

      db.prepare(`INSERT INTO seo_meta_tags (id, page_id, page_url, title, meta_description, meta_keywords, canonical_url, robots,
        og_title, og_description, og_image, og_type, og_url,
        twitter_card, twitter_title, twitter_description, twitter_image, fb_app_id,
        schema_markup, hreflang, focus_keyword, secondary_keywords, seo_score, readability_score, last_analyzed_at, industry_key)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
        id, pageId, body.page_url || '', body.title || '', body.meta_description || '', body.meta_keywords || '',
        body.canonical_url || '', body.robots || 'index,follow',
        body.og_title || '', body.og_description || '', body.og_image || '', body.og_type || 'website', body.og_url || '',
        body.twitter_card || 'summary_large_image', body.twitter_title || '', body.twitter_description || '', body.twitter_image || '', body.fb_app_id || '',
        schemaMarkup, hreflang, body.focus_keyword || '', secondaryKeywords, seoScore, readability, now, body.industry_key || ''
      );
      jsonResponse(res, { created: true, id, seoScore, pageId }, 201);
    }
  });

  // DELETE /api/seo/meta/:pageId
  app.delete('/api/seo/meta/:pageId', (req, res) => {
    const result = db.prepare('DELETE FROM seo_meta_tags WHERE page_id = ?').run(req.params.pageId);
    if (result.changes > 0) jsonResponse(res, { deleted: true });
    else jsonResponse(res, { deleted: false, message: 'Not found' });
  });

  // ════════════════════════════════════════════════════════════════
  //  SITEMAPS — 6 routes
  // ════════════════════════════════════════════════════════════════

  // POST /api/seo/sitemap/generate
  app.post('/api/seo/sitemap/generate', (req, res) => {
    const { page_id, urls, base_url, sitemap_type } = req.body || {};
    if (!urls || !Array.isArray(urls)) return errorResponse(res, 'urls array is required');

    const sitemapContent = sitemap_type === 'index'
      ? generateSitemapIndex(urls, base_url)
      : generateSitemapXML(urls, { baseUrl: base_url });

    const id = U();
    const now = new Date().toISOString();
    db.prepare(`INSERT INTO seo_sitemaps (id, page_id, sitemap_type, url, sitemap_content, total_urls, last_generated_at, included)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)`).run(
      id, page_id || 'default', sitemap_type || 'xml', urls[0].url || base_url, sitemapContent, urls.length, now
    );

    res.setHeader('Content-Type', 'application/xml');
    res.status(200).send(sitemapContent);
  });

  // GET /api/seo/sitemap/:pageId
  app.get('/api/seo/sitemap/:pageId', (req, res) => {
    const rows = db.prepare('SELECT * FROM seo_sitemaps WHERE page_id = ? AND included = 1').all(req.params.pageId);
    jsonResponse(res, { pageId: req.params.pageId, sitemaps: rows, total: rows.length });
  });

  // GET /api/seo/sitemap/xml/:pageId
  app.get('/api/seo/sitemap/xml/:pageId', (req, res) => {
    const rows = db.prepare('SELECT * FROM seo_sitemaps WHERE page_id = ? AND included = 1').all(req.params.pageId);
    const urls = rows.map(r => ({ url: r.url, last_modified: r.last_modified, change_frequency: r.change_frequency, priority: r.priority }));
    const baseUrl = (req.query.base_url || '').toString();
    const xml = generateSitemapXML(urls, { baseUrl });
    res.setHeader('Content-Type', 'application/xml');
    res.status(200).send(xml);
  });

  // POST /api/seo/sitemap/submit/:id
  app.post('/api/seo/sitemap/submit/:id', async (req, res) => {
    const row = db.prepare('SELECT * FROM seo_sitemaps WHERE id = ?').get(req.params.id);
    if (!row) return errorResponse(res, 'Sitemap not found');

    const gscProperty = req.body.property_url;
    if (!gscProperty) return errorResponse(res, 'property_url is required for GSC submission');

    const now = new Date().toISOString();
    db.prepare('UPDATE seo_sitemaps SET submitted_at = ? WHERE id = ?').run(now, row.id);

    // Simulate submission (real integration would call Google Search Console API)
    jsonResponse(res, { submitted: true, sitemapId: row.id, propertyUrl: gscProperty, submittedAt: now });
  });

  // POST /api/seo/sitemap/exclude/:id
  app.post('/api/seo/sitemap/exclude/:id', (req, res) => {
    const result = db.prepare('UPDATE seo_sitemaps SET included = 0 WHERE id = ?').run(req.params.id);
    if (result.changes > 0) jsonResponse(res, { excluded: true });
    else errorResponse(res, 'Sitemap not found');
  });

  // GET /api/seo/sitemap/:pageId
  app.get('/api/seo/sitemap/list/:pageId', (req, res) => {
    const rows = db.prepare('SELECT * FROM seo_sitemaps WHERE page_id = ?').all(req.params.pageId);
    jsonResponse(res, { pageId: req.params.pageId, sitemaps: rows, total: rows.length });
  });

  // ════════════════════════════════════════════════════════════════
  //  KEYWORDS — 10 routes
  // ════════════════════════════════════════════════════════════════

  // GET /api/seo/keywords/:pageId
  app.get('/api/seo/keywords/:pageId', (req, res) => {
    const { keyword_type, keyword, limit } = req.query;
    let sql = 'SELECT * FROM seo_keywords WHERE page_id = ?';
    const params = [req.params.pageId];
    if (keyword_type) { sql += ' AND keyword_type = ?'; params.push(keyword_type); }
    if (keyword) { sql += ' AND keyword LIKE ?'; params.push(`%${keyword}%`); }
    sql += ' ORDER BY current_rank ASC, search_volume DESC';
    if (limit) sql += ` LIMIT ${parseInt(limit)}`;
    jsonResponse(res, { keywords: db.prepare(sql).all(...params) });
  });

  // POST /api/seo/keywords/:pageId
  app.post('/api/seo/keywords/:pageId', (req, res) => {
    const body = req.body || {};
    if (!body.keyword) return errorResponse(res, 'keyword is required');

    const id = U();
    const now = new Date().toISOString();
    const difficulty = body.difficulty_score || calculateKeywordDifficulty(body.keyword);

    db.prepare(`INSERT INTO seo_keywords
      (id, page_id, industry_key, keyword, keyword_type, search_intent, target_url,
       search_volume, difficulty_score, cpc, competition_score, serp_features, country, language, device, tracked_since)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      id, req.params.pageId, body.industry_key || '', body.keyword,
      body.keyword_type || 'focus', body.search_intent || 'informational', body.target_url || '',
      body.search_volume || 0, difficulty, body.cpc || 0, body.competition_score || 0,
      JSON.stringify(body.serp_features || []), body.country || 'IN', body.language || 'en', body.device || 'desktop', now
    );

    jsonResponse(res, { id, keyword: body.keyword, difficulty_score: difficulty }, 201);
  });

  // PUT /api/seo/keywords/:pageId/:keywordId
  app.put('/api/seo/keywords/:pageId/:keywordId', (req, res) => {
    const body = req.body || {};
    const existing = db.prepare('SELECT * FROM seo_keywords WHERE id = ? AND page_id = ?').get(req.params.keywordId, req.params.pageId);
    if (!existing) return errorResponse(res, 'Keyword not found');

    const updates = [];
    const params = [];
    const fields = ['keyword', 'keyword_type', 'search_intent', 'target_url', 'search_volume',
      'difficulty_score', 'cpc', 'competition_score', 'country', 'language', 'device'];
    fields.forEach(f => {
      if (body[f] !== undefined) { updates.push(`${f} = ?`); params.push(body[f]); }
    });

    if (body.serp_features !== undefined) {
      updates.push('serp_features = ?');
      params.push(typeof body.serp_features === 'string' ? body.serp_features : JSON.stringify(body.serp_features));
    }

    if (body.current_rank !== undefined) {
      const prevRank = existing.current_rank;
      updates.push('previous_rank = ?'); params.push(prevRank);
      updates.push('current_rank = ?'); params.push(body.current_rank);
      if (body.current_rank > 0 && (existing.best_rank === 0 || body.current_rank < existing.best_rank)) {
        updates.push('best_rank = ?'); params.push(body.current_rank);
      }
      const history = JSON.parse(existing.rank_history || '[]');
      history.push({ rank: body.current_rank, date: new Date().toISOString() });
      updates.push('rank_history = ?'); params.push(JSON.stringify(history));
    }

    updates.push('last_checked_at = ?'); params.push(new Date().toISOString());
    params.push(req.params.keywordId);

    db.prepare(`UPDATE seo_keywords SET ${updates.join(', ')} WHERE id = ?`).run(...params);
    jsonResponse(res, { updated: true, keywordId: req.params.keywordId });
  });

  // DELETE /api/seo/keywords/:pageId/:keywordId
  app.delete('/api/seo/keywords/:pageId/:keywordId', (req, res) => {
    const result = db.prepare('DELETE FROM seo_keywords WHERE id = ? AND page_id = ?').run(req.params.keywordId, req.params.pageId);
    if (result.changes > 0) jsonResponse(res, { deleted: true });
    else errorResponse(res, 'Keyword not found');
  });

  // GET /api/seo/keywords/:pageId/:keywordId/history
  app.get('/api/seo/keywords/:pageId/:keywordId/history', (req, res) => {
    const kw = db.prepare('SELECT * FROM seo_keywords WHERE id = ? AND page_id = ?').get(req.params.keywordId, req.params.pageId);
    if (!kw) return errorResponse(res, 'Keyword not found');
    const history = JSON.parse(kw.rank_history || '[]');
    jsonResponse(res, { keyword: kw.keyword, history });
  });

  // GET /api/seo/keywords/:pageId/rank-check
  app.get('/api/seo/keywords/:pageId/rank-check', (req, res) => {
    const keywords = db.prepare('SELECT id, keyword, current_rank, previous_rank, best_rank, search_volume FROM seo_keywords WHERE page_id = ? AND current_rank > 0').all(req.params.pageId);
    const ranking = keywords.map(k => ({
      id: k.id,
      keyword: k.keyword,
      currentRank: k.current_rank,
      previousRank: k.previous_rank,
      bestRank: k.best_rank,
      change: k.previous_rank > 0 ? k.previous_rank - k.current_rank : 0,
      searchVolume: k.search_volume
    }));
    jsonResponse(res, { pageId: req.params.pageId, rankings: ranking, total: ranking.length });
  });

  // GET /api/seo/keywords/:pageId/top
  app.get('/api/seo/keywords/:pageId/top', (req, res) => {
    const limit = parseInt(req.query.limit) || 10;
    const keywords = db.prepare('SELECT * FROM seo_keywords WHERE page_id = ? ORDER BY search_volume DESC LIMIT ?').all(req.params.pageId, limit);
    jsonResponse(res, { keywords, total: keywords.length });
  });

  // POST /api/seo/keywords/:pageId/bulk
  app.post('/api/seo/keywords/:pageId/bulk', (req, res) => {
    const { keywords: kwList, industry_key } = req.body || {};
    if (!Array.isArray(kwList) || kwList.length === 0) return errorResponse(res, 'keywords array is required');

    const ins = db.prepare(`INSERT INTO seo_keywords (id, page_id, industry_key, keyword, keyword_type, search_intent, target_url, search_volume, difficulty_score, cpc, competition_score, serp_features, country, language, device, tracked_since)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    const now = new Date().toISOString();
    const results = [];

    kwList.forEach(kw => {
      if (!kw.keyword) return;
      const id = U();
      const difficulty = calculateKeywordDifficulty(kw.keyword);
      ins.run(id, req.params.pageId, industry_key || '', kw.keyword, kw.keyword_type || 'focus',
        kw.search_intent || 'informational', kw.target_url || '', kw.search_volume || 0,
        difficulty, kw.cpc || 0, kw.competition_score || 0,
        JSON.stringify(kw.serp_features || []), kw.country || 'IN', kw.language || 'en', kw.device || 'desktop', now);
      results.push({ id, keyword: kw.keyword, difficulty_score: difficulty });
    });

    jsonResponse(res, { added: results.length, keywords: results }, 201);
  });

  // ════════════════════════════════════════════════════════════════
  //  SEARCH CONSOLE — 8 routes
  // ════════════════════════════════════════════════════════════════

  // POST /api/seo/search-console/sync
  app.post('/api/seo/search-console/sync', (req, res) => {
    const { page_id, property_url, data } = req.body || {};
    if (!property_url) return errorResponse(res, 'property_url is required');
    if (!data) return errorResponse(res, 'GSC data is required');

    syncSearchConsoleData(db, page_id || 'default', property_url, data);
    jsonResponse(res, { synced: true, pageId: page_id || 'default', propertyUrl: property_url });
  });

  // GET /api/seo/search-console/:pageId
  app.get('/api/seo/search-console/:pageId', (req, res) => {
    const { days, start_date, end_date } = req.query;
    let sql = 'SELECT * FROM seo_search_console WHERE page_id = ?';
    const params = [req.params.pageId];

    if (start_date && end_date) {
      sql += ' AND date >= ? AND date <= ?';
      params.push(start_date, end_date);
    } else if (days) {
      sql += ' AND date >= date("now", ?)';
      params.push(`-${parseInt(days)} days`);
    }

    sql += ' ORDER BY date DESC';
    if (req.query.limit) sql += ` LIMIT ${parseInt(req.query.limit)}`;

    const rows = db.prepare(sql).all(...params);
    jsonResponse(res, { pageId: req.params.pageId, data: rows, total: rows.length });
  });

  // GET /api/seo/search-console/:pageId/queries
  app.get('/api/seo/search-console/:pageId/queries', (req, res) => {
    const { days, limit } = req.query;
    let sql = 'SELECT queries, date, clicks, impressions FROM seo_search_console WHERE page_id = ?';
    const params = [req.params.pageId];
    if (days) { sql += ' AND date >= date("now", ?)'; params.push(`-${parseInt(days)} days`); }
    sql += ' ORDER BY date DESC';
    if (limit) sql += ` LIMIT ${parseInt(limit)}`;

    const rows = db.prepare(sql).all(...params);
    const allQueries = {};
    rows.forEach(r => {
      try {
        const queries = JSON.parse(r.queries || '[]');
        queries.forEach(q => {
          if (!allQueries[q]) allQueries[q] = { query: q, clicks: 0, impressions: 0, appearances: 0 };
          allQueries[q].clicks += r.clicks;
          allQueries[q].impressions += r.impressions;
          allQueries[q].appearances++;
        });
      } catch (e) { /* skip */ }
    });

    const sorted = Object.values(allQueries).sort((a, b) => b.clicks - a.clicks);
    jsonResponse(res, { pageId: req.params.pageId, queries: sorted.slice(0, 50) });
  });

  // GET /api/seo/search-console/:pageId/pages
  app.get('/api/seo/search-console/:pageId/pages', (req, res) => {
    const { days } = req.query;
    let sql = 'SELECT pages, date, clicks, impressions FROM seo_search_console WHERE page_id = ?';
    const params = [req.params.pageId];
    if (days) { sql += ' AND date >= date("now", ?)'; params.push(`-${parseInt(days)} days`); }

    const rows = db.prepare(sql).all(...params);
    const allPages = {};
    rows.forEach(r => {
      try {
        const pages = JSON.parse(r.pages || '[]');
        pages.forEach(p => {
          if (!allPages[p]) allPages[p] = { page: p, clicks: 0, impressions: 0 };
          allPages[p].clicks += r.clicks;
          allPages[p].impressions += r.impressions;
        });
      } catch (e) { /* skip */ }
    });
    jsonResponse(res, { pages: Object.values(allPages).sort((a, b) => b.clicks - a.clicks) });
  });

  // GET /api/seo/search-console/:pageId/devices
  app.get('/api/seo/search-console/:pageId/devices', (req, res) => {
    const { days } = req.query;
    let sql = 'SELECT devices, clicks, impressions FROM seo_search_console WHERE page_id = ?';
    const params = [req.params.pageId];
    if (days) { sql += ' AND date >= date("now", ?)'; params.push(`-${parseInt(days)} days`); }

    const rows = db.prepare(sql).all(...params);
    const deviceStats = {};
    rows.forEach(r => {
      try {
        const devices = JSON.parse(r.devices || '[]');
        devices.forEach(d => {
          if (!deviceStats[d]) deviceStats[d] = { device: d, clicks: 0, impressions: 0 };
          deviceStats[d].clicks += r.clicks;
          deviceStats[d].impressions += r.impressions;
        });
      } catch (e) { /* skip */ }
    });
    jsonResponse(res, { devices: Object.values(deviceStats) });
  });

  // GET /api/seo/search-console/:pageId/countries
  app.get('/api/seo/search-console/:pageId/countries', (req, res) => {
    const { days } = req.query;
    let sql = 'SELECT countries, clicks, impressions FROM seo_search_console WHERE page_id = ?';
    const params = [req.params.pageId];
    if (days) { sql += ' AND date >= date("now", ?)'; params.push(`-${parseInt(days)} days`); }

    const rows = db.prepare(sql).all(...params);
    const countryStats = {};
    rows.forEach(r => {
      try {
        const countries = JSON.parse(r.countries || '[]');
        countries.forEach(c => {
          if (!countryStats[c]) countryStats[c] = { country: c, clicks: 0, impressions: 0 };
          countryStats[c].clicks += r.clicks;
          countryStats[c].impressions += r.impressions;
        });
      } catch (e) { /* skip */ }
    });
    jsonResponse(res, { countries: Object.values(countryStats) });
  });

  // GET /api/seo/search-console/:pageId/summary
  app.get('/api/seo/search-console/:pageId/summary', (req, res) => {
    const { days } = req.query;
    const d = days ? `-${parseInt(days)} days` : '-30 days';
    const rows = db.prepare('SELECT * FROM seo_search_console WHERE page_id = ? AND date >= date("now", ?)').all(req.params.pageId, d);

    const totalClicks = rows.reduce((s, r) => s + r.clicks, 0);
    const totalImpressions = rows.reduce((s, r) => s + r.impressions, 0);
    const avgCtr = totalImpressions > 0 ? parseFloat((totalClicks / totalImpressions * 100).toFixed(2)) : 0;
    const avgPosition = rows.length > 0 ? parseFloat((rows.reduce((s, r) => s + r.position, 0) / rows.length).toFixed(1)) : 0;

    jsonResponse(res, {
      pageId: req.params.pageId, days: days || 30,
      totalClicks, totalImpressions, avgCtr, avgPosition,
      dataPoints: rows.length
    });
  });

  // ════════════════════════════════════════════════════════════════
  //  BACKLINKS — 6 routes
  // ════════════════════════════════════════════════════════════════

  // GET /api/seo/backlinks/:pageId
  app.get('/api/seo/backlinks/:pageId', (req, res) => {
    const { status, link_type, domain } = req.query;
    let sql = 'SELECT * FROM seo_backlinks WHERE page_id = ?';
    const params = [req.params.pageId];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    if (link_type) { sql += ' AND link_type = ?'; params.push(link_type); }
    if (domain) { sql += ' AND source_domain = ?'; params.push(domain); }
    sql += ' ORDER BY domain_authority DESC';

    const rows = db.prepare(sql).all(...params);
    jsonResponse(res, { pageId: req.params.pageId, backlinks: rows, total: rows.length });
  });

  // POST /api/seo/backlinks/:pageId
  app.post('/api/seo/backlinks/:pageId', (req, res) => {
    const body = req.body || {};
    if (!body.source_url || !body.target_url) return errorResponse(res, 'source_url and target_url are required');

    const id = U();
    const now = new Date().toISOString();
    const sourceDomain = body.source_domain || extractDomain(body.source_url);

    db.prepare(`INSERT INTO seo_backlinks
      (id, page_id, target_url, source_url, source_domain, anchor_text, link_type,
       domain_authority, page_authority, spam_score, first_seen, last_seen, status, industry_key)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      id, req.params.pageId, body.target_url, body.source_url, sourceDomain,
      body.anchor_text || '', body.link_type || 'dofollow',
      body.domain_authority || 0, body.page_authority || 0, body.spam_score || 0,
      now, now, 'active', body.industry_key || ''
    );

    jsonResponse(res, { id, source_url: body.source_url, domain: sourceDomain }, 201);
  });

  // DELETE /api/seo/backlinks/:pageId/:backlinkId
  app.delete('/api/seo/backlinks/:pageId/:backlinkId', (req, res) => {
    const result = db.prepare('DELETE FROM seo_backlinks WHERE id = ? AND page_id = ?').run(req.params.backlinkId, req.params.pageId);
    if (result.changes > 0) jsonResponse(res, { deleted: true });
    else errorResponse(res, 'Backlink not found');
  });

  // GET /api/seo/backlinks/:pageId/analysis
  app.get('/api/seo/backlinks/:pageId/analysis', (req, res) => {
    const backlinks = db.prepare('SELECT * FROM seo_backlinks WHERE page_id = ?').all(req.params.pageId);
    const total = backlinks.length;
    const dofollow = backlinks.filter(b => b.link_type === 'dofollow').length;
    const nofollow = backlinks.filter(b => b.link_type === 'nofollow').length;
    const avgDA = total > 0 ? Math.round(backlinks.reduce((s, b) => s + (b.domain_authority || 0), 0) / total) : 0;
    const avgPA = total > 0 ? Math.round(backlinks.reduce((s, b) => s + (b.page_authority || 0), 0) / total) : 0;
    const avgSpam = total > 0 ? Math.round(backlinks.reduce((s, b) => s + (b.spam_score || 0), 0) / total) : 0;
    const highRisk = backlinks.filter(b => (b.spam_score || 0) > 30).length;
    const domains = [...new Set(backlinks.map(b => b.source_domain).filter(Boolean))];

    jsonResponse(res, {
      pageId: req.params.pageId,
      totalBacklinks: total,
      dofollow,
      nofollow,
      uniqueDomains: domains.length,
      avgDomainAuthority: avgDA,
      avgPageAuthority: avgPA,
      avgSpamScore: avgSpam,
      highRiskCount: highRisk,
      domains: domains.slice(0, 20)
    });
  });

  // GET /api/seo/backlinks/:pageId/domains
  app.get('/api/seo/backlinks/:pageId/domains', (req, res) => {
    const backlinks = db.prepare('SELECT source_domain, COUNT(*) as count, AVG(domain_authority) as avg_da, MAX(domain_authority) as max_da FROM seo_backlinks WHERE page_id = ? GROUP BY source_domain ORDER BY count DESC').all(req.params.pageId);
    jsonResponse(res, { domains: backlinks });
  });

  // POST /api/seo/backlinks/:pageId/bulk
  app.post('/api/seo/backlinks/:pageId/bulk', (req, res) => {
    const { backlinks: blList, industry_key } = req.body || {};
    if (!Array.isArray(blList) || blList.length === 0) return errorResponse(res, 'backlinks array is required');

    const ins = db.prepare(`INSERT INTO seo_backlinks (id, page_id, target_url, source_url, source_domain, anchor_text, link_type, domain_authority, page_authority, spam_score, first_seen, last_seen, industry_key)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    const now = new Date().toISOString();
    const results = [];

    blList.forEach(bl => {
      if (!bl.source_url) return;
      const id = U();
      const domain = bl.source_domain || extractDomain(bl.source_url);
      ins.run(id, req.params.pageId, bl.target_url || '', bl.source_url, domain,
        bl.anchor_text || '', bl.link_type || 'dofollow',
        bl.domain_authority || 0, bl.page_authority || 0, bl.spam_score || 0, now, now, industry_key || '');
      results.push({ id, source_domain: domain });
    });

    jsonResponse(res, { added: results.length, backlinks: results }, 201);
  });

  // ════════════════════════════════════════════════════════════════
  //  COMPETITORS — 6 routes
  // ════════════════════════════════════════════════════════════════

  // GET /api/seo/competitors/:pageId
  app.get('/api/seo/competitors/:pageId', (req, res) => {
    const rows = db.prepare('SELECT * FROM seo_competitors WHERE page_id = ?').all(req.params.pageId);
    jsonResponse(res, { pageId: req.params.pageId, competitors: rows, total: rows.length });
  });

  // POST /api/seo/competitors/:pageId
  app.post('/api/seo/competitors/:pageId', (req, res) => {
    const body = req.body || {};
    if (!body.competitor_domain) return errorResponse(res, 'competitor_domain is required');

    const id = U();
    const now = new Date().toISOString();
    db.prepare(`INSERT INTO seo_competitors
      (id, page_id, user_id, competitor_domain, competitor_name, domain_authority,
       total_backlinks, total_keywords, estimated_traffic, top_keywords, common_keywords, industry_key)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      id, req.params.pageId, body.user_id || '',
      body.competitor_domain, body.competitor_name || '',
      body.domain_authority || 0, body.total_backlinks || 0, body.total_keywords || 0,
      body.estimated_traffic || 0,
      JSON.stringify(body.top_keywords || []), JSON.stringify(body.common_keywords || []),
      body.industry_key || ''
    );

    jsonResponse(res, { id, competitor_domain: body.competitor_domain }, 201);
  });

  // DELETE /api/seo/competitors/:pageId/:competitorId
  app.delete('/api/seo/competitors/:pageId/:competitorId', (req, res) => {
    const result = db.prepare('DELETE FROM seo_competitors WHERE id = ? AND page_id = ?').run(req.params.competitorId, req.params.pageId);
    if (result.changes > 0) jsonResponse(res, { deleted: true });
    else errorResponse(res, 'Competitor not found');
  });

  // GET /api/seo/competitors/:pageId/analysis
  app.get('/api/seo/competitors/:pageId/analysis', (req, res) => {
    const competitors = db.prepare('SELECT * FROM seo_competitors WHERE page_id = ?').all(req.params.pageId);
    const userKeywords = db.prepare('SELECT keyword FROM seo_keywords WHERE page_id = ?').all(req.params.pageId);
    const userKwList = userKeywords.map(k => k.keyword.toLowerCase());

    const analysis = competitors.map(c => {
      const topKws = JSON.parse(c.top_keywords || '[]');
      const commonKws = topKws.filter(k => userKwList.includes(k.toLowerCase()));
      return {
        id: c.id,
        domain: c.competitor_domain,
        name: c.competitor_name,
        domainAuthority: c.domain_authority,
        totalBacklinks: c.total_backlinks,
        totalKeywords: c.total_keywords,
        estimatedTraffic: c.estimated_traffic,
        topKeywords: topKws.slice(0, 10),
        commonKeywords: commonKws,
        keywordOverlap: commonKws.length,
        analyzedAt: c.last_analyzed_at || c.created_at
      };
    });

    jsonResponse(res, { pageId: req.params.pageId, analysis });
  });

  // POST /api/seo/competitors/:pageId/compare
  app.post('/api/seo/competitors/:pageId/compare', (req, res) => {
    const { competitor_ids } = req.body || {};
    const userKeywords = db.prepare('SELECT keyword, current_rank, search_volume FROM seo_keywords WHERE page_id = ?').all(req.params.pageId);
    let sql = 'SELECT * FROM seo_competitors WHERE page_id = ?';
    const params = [req.params.pageId];
    if (Array.isArray(competitor_ids) && competitor_ids.length > 0) {
      sql += ` AND id IN (${competitor_ids.map(() => '?').join(',')})`;
      params.push(...competitor_ids);
    }
    const competitors = db.prepare(sql).all(...params);

    const comparison = {
      yourKeywords: { total: userKeywords.length, avgRank: userKeywords.length > 0 ? Math.round(userKeywords.reduce((s, k) => s + (k.current_rank || 0), 0) / userKeywords.length) : 0 },
      competitors: competitors.map(c => ({
        domain: c.competitor_domain,
        totalKeywords: c.total_keywords,
        domainAuthority: c.domain_authority,
        estimatedTraffic: c.estimated_traffic
      }))
    };

    jsonResponse(res, comparison);
  });

  // GET /api/seo/competitors/:pageId/gaps
  app.get('/api/seo/competitors/:pageId/gaps', (req, res) => {
    const competitors = db.prepare('SELECT * FROM seo_competitors WHERE page_id = ?').all(req.params.pageId);
    const userKeywords = db.prepare('SELECT keyword FROM seo_keywords WHERE page_id = ?').all(req.params.pageId);
    const userKwSet = new Set(userKeywords.map(k => k.keyword.toLowerCase()));

    const gapKeywords = [];
    competitors.forEach(c => {
      const topKws = JSON.parse(c.top_keywords || '[]');
      topKws.forEach(kw => {
        if (!userKwSet.has(kw.toLowerCase())) {
          gapKeywords.push({ keyword: kw, competitor: c.competitor_domain });
        }
      });
    });

    const uniqueGaps = [...new Map(gapKeywords.map(g => [g.keyword.toLowerCase(), g])).values()];
    jsonResponse(res, { gaps: uniqueGaps.slice(0, 50), total: uniqueGaps.length });
  });

  // ════════════════════════════════════════════════════════════════
  //  AUDITS — 6 routes
  // ════════════════════════════════════════════════════════════════

  // POST /api/seo/audit/:pageId/run
  app.post('/api/seo/audit/:pageId/run', (req, res) => {
    const { audit_url, audit_type, industry_key } = req.body || {};
    const pageId = req.params.pageId;
    const url = audit_url || '';

    const result = runSEOAudit(db, pageId, url, industry_key);
    jsonResponse(res, result, 201);
  });

  // GET /api/seo/audit/:pageId/history
  app.get('/api/seo/audit/:pageId/history', (req, res) => {
    const { limit } = req.query;
    const limitVal = limit ? parseInt(limit) : 20;
    const rows = db.prepare('SELECT * FROM seo_audits WHERE page_id = ? ORDER BY audited_at DESC LIMIT ?').all(req.params.pageId, limitVal);
    jsonResponse(res, { pageId: req.params.pageId, audits: rows, total: rows.length });
  });

  // GET /api/seo/audit/:pageId/:auditId
  app.get('/api/seo/audit/:pageId/:auditId', (req, res) => {
    const row = db.prepare('SELECT * FROM seo_audits WHERE id = ? AND page_id = ?').get(req.params.auditId, req.params.pageId);
    if (!row) return errorResponse(res, 'Audit not found');
    const result = {
      ...row,
      audit_data: parseOptionalJson(row.audit_data, {}),
      recommendations: JSON.parse(row.recommendations || '[]')
    };
    jsonResponse(res, { audit: result });
  });

  // GET /api/seo/audit/:pageId/recommendations
  app.get('/api/seo/audit/:pageId/recommendations', (req, res) => {
    const latestAudit = db.prepare('SELECT * FROM seo_audits WHERE page_id = ? ORDER BY audited_at DESC LIMIT 1').get(req.params.pageId);
    if (!latestAudit) return errorResponse(res, 'No audits found. Run an audit first.');
    const recommendations = JSON.parse(latestAudit.recommendations || '[]');
    jsonResponse(res, { pageId: req.params.pageId, recommendations, lastAudit: latestAudit.audited_at });
  });

  // ════════════════════════════════════════════════════════════════
  //  REDIRECTS — 4 routes
  // ════════════════════════════════════════════════════════════════

  // GET /api/seo/redirects/:pageId
  app.get('/api/seo/redirects/:pageId', (req, res) => {
    const rows = db.prepare('SELECT * FROM seo_redirects WHERE page_id = ?').all(req.params.pageId);
    jsonResponse(res, { pageId: req.params.pageId, redirects: rows, total: rows.length });
  });

  // POST /api/seo/redirects/:pageId
  app.post('/api/seo/redirects/:pageId', (req, res) => {
    const body = req.body || {};
    if (!body.source_url || !body.target_url) return errorResponse(res, 'source_url and target_url are required');

    const id = U();
    db.prepare('INSERT INTO seo_redirects (id, page_id, source_url, target_url, redirect_type, hit_count, is_active) VALUES (?, ?, ?, ?, ?, 0, 1)').run(
      id, req.params.pageId, body.source_url, body.target_url, body.redirect_type || '301'
    );
    jsonResponse(res, { id, source_url: body.source_url, target_url: body.target_url }, 201);
  });

  // PUT /api/seo/redirects/:pageId/:redirectId
  app.put('/api/seo/redirects/:pageId/:redirectId', (req, res) => {
    const body = req.body || {};
    const existing = db.prepare('SELECT * FROM seo_redirects WHERE id = ? AND page_id = ?').get(req.params.redirectId, req.params.pageId);
    if (!existing) return errorResponse(res, 'Redirect not found');

    const updates = [];
    const params = [];
    ['target_url', 'redirect_type', 'is_active'].forEach(f => {
      if (body[f] !== undefined) { updates.push(`${f} = ?`); params.push(body[f]); }
    });
    if (body.hit_count !== undefined) { updates.push('hit_count = ?'); params.push(body.hit_count); }
    params.push(req.params.redirectId);
    db.prepare(`UPDATE seo_redirects SET ${updates.join(', ')} WHERE id = ?`).run(...params);
    jsonResponse(res, { updated: true });
  });

  // DELETE /api/seo/redirects/:pageId/:redirectId
  app.delete('/api/seo/redirects/:pageId/:redirectId', (req, res) => {
    const result = db.prepare('DELETE FROM seo_redirects WHERE id = ? AND page_id = ?').run(req.params.redirectId, req.params.pageId);
    if (result.changes > 0) jsonResponse(res, { deleted: true });
    else errorResponse(res, 'Redirect not found');
  });

  // ════════════════════════════════════════════════════════════════
  //  ROBOTS.TXT — 4 routes
  // ════════════════════════════════════════════════════════════════

  // GET /api/seo/robots/:pageId
  app.get('/api/seo/robots/:pageId', (req, res) => {
    const row = db.prepare('SELECT * FROM seo_robots_txt WHERE page_id = ?').get(req.params.pageId);
    if (!row) return jsonResponse(res, { found: false, content: '', sitemaps: [] });
    const result = {
      ...row,
      sitemaps: JSON.parse(row.sitemaps || '[]')
    };
    jsonResponse(res, { found: true, data: result });
  });

  // PUT /api/seo/robots/:pageId
  app.put('/api/seo/robots/:pageId', (req, res) => {
    const body = req.body || {};
    const now = new Date().toISOString();
    const existing = db.prepare('SELECT * FROM seo_robots_txt WHERE page_id = ?').get(req.params.pageId);

    let content = body.content || '';
    const sitemapUrls = body.sitemaps || [];

    if (existing) {
      db.prepare('UPDATE seo_robots_txt SET content = ?, sitemaps = ?, last_generated_at = ? WHERE page_id = ?').run(
        content, JSON.stringify(sitemapUrls), now, req.params.pageId
      );
      jsonResponse(res, { updated: true });
    } else {
      const id = U();
      db.prepare('INSERT INTO seo_robots_txt (id, page_id, domain, content, sitemaps, last_generated_at) VALUES (?, ?, ?, ?, ?, ?)').run(
        id, req.params.pageId, body.domain || '', content, JSON.stringify(sitemapUrls), now
      );
      jsonResponse(res, { created: true, id }, 201);
    }
  });

  // POST /api/seo/robots/:pageId/generate
  app.post('/api/seo/robots/:pageId/generate', (req, res) => {
    const body = req.body || {};
    const sitemapUrls = Array.isArray(body.sitemaps) ? body.sitemaps : [];
    const disallowRules = Array.isArray(body.disallow) ? body.disallow : ['/api/', '/admin/'];
    const userAgent = body.user_agent || '*';
    const crawlDelay = body.crawl_delay || 1;
    const baseUrl = body.base_url || '';

    const robots = generateRobotsTxt({
      userAgents: [userAgent],
      rules: {
        [userAgent]: { allow: ['/'], disallow: disallowRules, crawlDelay },
        '*': { allow: ['/'], disallow: disallowRules, crawlDelay }
      }
    }, sitemapUrls);

    const now = new Date().toISOString();
    const existing = db.prepare('SELECT * FROM seo_robots_txt WHERE page_id = ?').get(req.params.pageId);
    if (existing) {
      db.prepare('UPDATE seo_robots_txt SET content = ?, sitemaps = ?, last_generated_at = ? WHERE page_id = ?').run(
        robots, JSON.stringify(sitemapUrls), now, req.params.pageId
      );
    } else {
      const id = U();
      db.prepare('INSERT INTO seo_robots_txt (id, page_id, domain, content, sitemaps, last_generated_at) VALUES (?, ?, ?, ?, ?, ?)').run(
        id, req.params.pageId, '', robots, JSON.stringify(sitemapUrls), now
      );
    }

    res.setHeader('Content-Type', 'text/plain');
    res.status(200).send(robots);
  });

  // POST /api/seo/robots/:pageId/validate
  app.post('/api/seo/robots/:pageId/validate', (req, res) => {
    const body = req.body || {};
    const content = body.content || '';
    const errors = [];
    const warnings = [];

    if (!content.includes('User-agent:')) {
      errors.push('Missing User-agent directive');
    }
    if (!content.includes('Sitemap:')) {
      warnings.push('No sitemap reference found');
    }
    const lines = content.split('\n');
    const directives = lines.filter(l => l.trim().length > 0 && !l.startsWith('#'));
    if (directives.length === 0) {
      errors.push('No directives found (file may be empty or fully commented)');
    }
    const hasDisallowAll = content.includes('Disallow: /');
    if (hasDisallowAll && !content.includes('Allow: /')) {
      warnings.push('All URLs are disallowed — search engines cannot crawl any pages');
    }

    const sitemaps = [];
    lines.forEach(l => {
      const match = l.match(/^Sitemap:\s*(.+)$/i);
      if (match) sitemaps.push(match[1].trim());
    });

    jsonResponse(res, {
      valid: errors.length === 0,
      errors,
      warnings,
      sitemapsFound: sitemaps.length,
      sitemaps
    });
  });

  // ════════════════════════════════════════════════════════════════
  //  UTILITY / EXPOSED ROUTES
  // ════════════════════════════════════════════════════════════════

  // GET /api/seo/presets/:industryKey
  app.get('/api/seo/presets/:industryKey', (req, res) => {
    const preset = SEO_PRESETS[req.params.industryKey] || SEO_PRESETS['default'];
    jsonResponse(res, { industryKey: req.params.industryKey, preset });
  });

  // POST /api/seo/generate-schema
  app.post('/api/seo/generate-schema', (req, res) => {
    const { type, data } = req.body || {};
    if (!type) return errorResponse(res, 'schema type is required');
    const markup = generateSchemaMarkup(type, data || {});
    jsonResponse(res, { type, schema: JSON.parse(markup) });
  });

  // GET /api/seo/report/:pageId
  app.get('/api/seo/report/:pageId', (req, res) => {
    const { days } = req.query;
    const report = generateSEOReport(req.params.pageId, { days: days ? parseInt(days) : 30 });
    jsonResponse(res, { report });
  });

  // GET /api/seo/presets
  app.get('/api/seo/presets', (req, res) => {
    jsonResponse(res, { presets: Object.keys(SEO_PRESETS).filter(k => k !== 'default') });
  });

  // ════════════════════════════════════════════════════════════════
  //  EXPOSE HELPERS
  // ════════════════════════════════════════════════════════════════
  if (app.locals) {
    app.locals.seoSuite = {
      generateSitemapXML,
      generateSitemapIndex,
      generateRobotsTxt,
      calculateSEOScore,
      generateSchemaMarkup,
      extractFocusKeyword,
      analyzeReadability,
      generateMetaTags,
      calculateKeywordDifficulty,
      generateSEOReport,
      syncSearchConsoleData,
      runSEOAudit,
      SEO_PRESETS
    };
  }
}

// ════════════════════════════════════════════════════════════════
//  MODULE EXPORTS
// ════════════════════════════════════════════════════════════════
function extractDomain(url) {
  try {
    const u = new URL(url);
    return u.hostname;
  } catch (e) {
    const match = String(url).match(/^https?:\/\/([^\/]+)/);
    return match ? match[1] : '';
  }
}

module.exports = {
  schema,
  seed,
  init,
  generateSitemapXML,
  generateSitemapIndex,
  generateRobotsTxt,
  calculateSEOScore,
  generateSchemaMarkup,
  extractFocusKeyword,
  analyzeReadability,
  generateMetaTags,
  calculateKeywordDifficulty,
  generateSEOReport,
  syncSearchConsoleData,
  runSEOAudit,
  SEO_PRESETS,
  extractDomain
};
