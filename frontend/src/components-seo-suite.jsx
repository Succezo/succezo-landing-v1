import { useState, useEffect, useCallback, useRef, useMemo } from 'react';

// ──────────────────────────────────────────────
// INDUSTRY SEO PRESETS
// ──────────────────────────────────────────────
function getIndustrySEOPreset(industryKey) {
  const presets = {
    healthcare_pharma: {
      focusKeywords: ['hospital', 'doctor', 'treatment', 'health checkup', 'medical'],
      titlePattern: '{name} - Best {specialty} in {city} | Phone',
      descriptionTemplate: 'Book appointment with {name}, top {specialty} specialist. {experience} years experience. Call {phone} or book online.',
      schemaType: 'MedicalBusiness',
    },
    real_estate: {
      focusKeywords: ['property', 'apartment', 'villa', 'real estate', 'new launch'],
      titlePattern: '{name} - Premium {type} in {location} | RERA',
      descriptionTemplate: 'Explore {name} by {builder}. {type}s starting at {price}. RERA registered. Book site visit today.',
      schemaType: 'RealEstateAgent',
    },
    ecommerce_retail: {
      focusKeywords: ['buy online', 'best price', 'free shipping', 'discount', 'deals'],
      titlePattern: '{name} - Buy {product} Online | Best Price',
      descriptionTemplate: 'Shop {name} online. {product}s with free shipping, COD, easy returns. Best prices guaranteed.',
      schemaType: 'WebStore',
    },
    education_edtech: {
      focusKeywords: ['online course', 'certification', 'learn', 'training', 'placement'],
      titlePattern: '{name} - Best {course} Course Online | Placement',
      descriptionTemplate: 'Learn {course} with {name}. Industry-certified curriculum, expert mentors, 100% placement assistance.',
      schemaType: 'EducationalOrganization',
    },
    hospitality_hotels: {
      focusKeywords: ['hotel', 'resort', 'booking', 'stay', 'rooms'],
      titlePattern: '{name} - Book Your Stay in {city} | Best Rates',
      descriptionTemplate: 'Book {name} in {city}. Luxurious rooms, great amenities, best price guarantee. Free cancellation.',
      schemaType: 'Hotel',
    },
    automotive: {
      focusKeywords: ['car', 'bike', 'vehicle', 'showroom', 'service'],
      titlePattern: '{name} - {vehicle} Showroom in {city}',
      descriptionTemplate: 'Visit {name} for {vehicle}s. Test drive, best EMI rates, genuine service. {brand} authorized dealer.',
      schemaType: 'AutoDealer',
    },
    food_beverage: {
      focusKeywords: ['restaurant', 'food', 'order online', 'delivery', 'menu'],
      titlePattern: '{name} - Best {cuisine} Restaurant in {city}',
      descriptionTemplate: 'Order from {name}. {cuisine} food with free delivery. Best quality ingredients. Open now.',
      schemaType: 'Restaurant',
    },
  };
  return presets[industryKey] || { focusKeywords: [], titlePattern: '{name}', descriptionTemplate: '', schemaType: 'Organization' };
}

// ──────────────────────────────────────────────
// MOCK DATA
// ──────────────────────────────────────────────
const MOCK_PAGES = [
  { url: '/', title: 'BOS AI - BookMe: AI-Powered Booking Platform', seoScore: 87, readabilityScore: 82, focusKeyword: 'booking platform' },
  { url: '/features', title: 'Features | BOS AI BookMe', seoScore: 72, readabilityScore: 78, focusKeyword: 'features' },
  { url: '/pricing', title: 'Pricing Plans - BOS AI BookMe | Starting at $29/mo', seoScore: 91, readabilityScore: 85, focusKeyword: 'pricing' },
  { url: '/about', title: 'About Us | BOS AI - Our Story & Team', seoScore: 65, readabilityScore: 70, focusKeyword: 'about' },
  { url: '/blog/ai-booking-future', title: 'The Future of AI in Booking Systems - BOS AI Blog', seoScore: 79, readabilityScore: 88, focusKeyword: 'AI booking' },
  { url: '/blog/calendar-sync-guide', title: 'Complete Guide to Calendar Sync | BOS AI', seoScore: 81, readabilityScore: 90, focusKeyword: 'calendar sync' },
  { url: '/contact', title: 'Contact Us | BOS AI BookMe Support', seoScore: 58, readabilityScore: 65, focusKeyword: 'contact' },
  { url: '/case-studies/salon', title: 'How Glamour Salon Increased Bookings 300% | BookMe', seoScore: 93, readabilityScore: 91, focusKeyword: 'booking system' },
  { url: '/integrations', title: 'Integrations | BOS AI BookMe - Connect Your Tools', seoScore: 76, readabilityScore: 74, focusKeyword: 'integrations' },
  { url: '/docs/api', title: 'API Documentation | BOS AI BookMe Developer Hub', seoScore: 69, readabilityScore: 60, focusKeyword: 'API documentation' },
];

const MOCK_KEYWORDS = [
  { keyword: 'booking platform', currentRank: 3, previousRank: 5, searchVolume: 22000, difficulty: 68, positionHistory: [5, 5, 4, 4, 3, 3, 3, 3, 2, 3] },
  { keyword: 'appointment scheduling software', currentRank: 7, previousRank: 6, searchVolume: 14800, difficulty: 72, positionHistory: [6, 7, 7, 8, 7, 6, 7, 7, 6, 7] },
  { keyword: 'AI booking system', currentRank: 2, previousRank: 4, searchVolume: 9100, difficulty: 55, positionHistory: [4, 4, 3, 3, 2, 2, 2, 2, 2, 2] },
  { keyword: 'calendar sync tool', currentRank: 12, previousRank: 10, searchVolume: 5400, difficulty: 42, positionHistory: [10, 11, 12, 12, 11, 12, 13, 12, 11, 12] },
  { keyword: 'online booking for small business', currentRank: 5, previousRank: 7, searchVolume: 12100, difficulty: 65, positionHistory: [7, 7, 6, 6, 5, 5, 5, 5, 5, 5] },
  { keyword: 'client management system', currentRank: 15, previousRank: 14, searchVolume: 3300, difficulty: 38, positionHistory: [14, 15, 15, 14, 15, 16, 15, 14, 15, 15] },
  { keyword: 'automated reminders app', currentRank: 8, previousRank: 9, searchVolume: 6800, difficulty: 51, positionHistory: [9, 9, 8, 8, 8, 9, 8, 8, 8, 8] },
  { keyword: 'booking management software', currentRank: 4, previousRank: 6, searchVolume: 18500, difficulty: 74, positionHistory: [6, 6, 5, 5, 4, 4, 4, 4, 4, 4] },
  { keyword: 'waitlist management', currentRank: 18, previousRank: 16, searchVolume: 2200, difficulty: 31, positionHistory: [16, 17, 18, 18, 17, 18, 17, 17, 18, 18] },
  { keyword: 'payment processing for bookings', currentRank: 11, previousRank: 11, searchVolume: 4100, difficulty: 58, positionHistory: [11, 12, 11, 11, 11, 10, 11, 12, 11, 11] },
];

const MOCK_AUDITS = [
  { url: '/', overallScore: 87, metaScore: 92, contentScore: 85, speedScore: 78, mobileScore: 90, linksScore: 88, schemaScore: 95, issues: [
    { severity: 'warning', category: 'Speed', description: 'Reduce unused JavaScript to improve load time', priority: 'Medium' },
    { severity: 'notice', category: 'Content', description: 'Consider adding more internal links to related pages', priority: 'Low' },
  ] },
  { url: '/pricing', overallScore: 91, metaScore: 95, contentScore: 90, speedScore: 88, mobileScore: 93, linksScore: 91, schemaScore: 96, issues: [
    { severity: 'warning', category: 'Speed', description: 'Optimize images with next-gen formats', priority: 'Medium' },
  ] },
  { url: '/about', overallScore: 65, metaScore: 70, contentScore: 60, speedScore: 72, mobileScore: 55, linksScore: 68, schemaScore: 45, issues: [
    { severity: 'critical', category: 'Mobile', description: 'Text too small to read on mobile devices', priority: 'High' },
    { severity: 'critical', category: 'Schema', description: 'No structured data found - add Organization schema', priority: 'High' },
    { severity: 'warning', category: 'Meta', description: 'Meta description is too long (180 characters)', priority: 'Medium' },
    { severity: 'warning', category: 'Content', description: 'Add more headings (H2-H6) for better structure', priority: 'Medium' },
    { severity: 'notice', category: 'Links', description: '5 broken links detected on this page', priority: 'Low' },
  ] },
  { url: '/contact', overallScore: 58, metaScore: 60, contentScore: 55, speedScore: 62, mobileScore: 48, linksScore: 65, schemaScore: 30, issues: [
    { severity: 'critical', category: 'Mobile', description: 'Viewport not configured properly', priority: 'High' },
    { severity: 'critical', category: 'Schema', description: 'Missing schema.org markup', priority: 'High' },
    { severity: 'critical', category: 'Meta', description: 'Missing meta description entirely', priority: 'High' },
    { severity: 'warning', category: 'Speed', description: 'No caching headers detected', priority: 'Medium' },
    { severity: 'warning', category: 'Content', description: 'Thin content - less than 300 words', priority: 'Medium' },
  ] },
  { url: '/blog/ai-booking-future', overallScore: 79, metaScore: 82, contentScore: 88, speedScore: 70, mobileScore: 82, linksScore: 75, schemaScore: 85, issues: [
    { severity: 'warning', category: 'Speed', description: 'First Contentful Paint is 2.4s - target is under 1.8s', priority: 'Medium' },
    { severity: 'notice', category: 'Schema', description: 'Consider adding FAQ schema for common questions', priority: 'Low' },
  ] },
  { url: '/docs/api', overallScore: 69, metaScore: 72, contentScore: 65, speedScore: 75, mobileScore: 60, linksScore: 78, schemaScore: 50, issues: [
    { severity: 'critical', category: 'Mobile', description: 'Code blocks overflow on small screens', priority: 'High' },
    { severity: 'warning', category: 'Meta', description: 'Add Open Graph tags for social sharing', priority: 'Medium' },
    { severity: 'warning', category: 'Schema', description: 'Add SoftwareApplication schema', priority: 'Medium' },
  ] },
];

const MOCK_BACKLINKS = [
  { sourceUrl: 'https://techcrunch.com/2024/best-booking-tools', anchorText: 'BOS AI BookMe', domainAuthority: 92, spamScore: 2 },
  { sourceUrl: 'https://producthunt.com/posts/bookme', anchorText: 'AI-powered booking platform', domainAuthority: 85, spamScore: 1 },
  { sourceUrl: 'https://www.entrepreneur.com/startup-tools-2024', anchorText: 'top booking software', domainAuthority: 88, spamScore: 3 },
  { sourceUrl: 'https://blog.hubspot.com/sales/best-appointment-scheduling-apps', anchorText: 'BookMe by BOS AI', domainAuthority: 91, spamScore: 1 },
  { sourceUrl: 'https://www.forbes.com/advisor/small-business/booking-software/', anchorText: 'scheduling software', domainAuthority: 95, spamScore: 0 },
  { sourceUrl: 'https://zapier.com/blog/appointment-scheduling/', anchorText: 'BookMe scheduling', domainAuthority: 87, spamScore: 2 },
  { sourceUrl: 'https://www.capterra.com/appointment-scheduling/compare', anchorText: 'BOS AI', domainAuthority: 78, spamScore: 5 },
  { sourceUrl: 'https://www.g2.com/categories/appointment-scheduling', anchorText: 'BookMe', domainAuthority: 82, spamScore: 3 },
  { sourceUrl: 'https://medium.com/@techwriter/booking-automation-guide', anchorText: 'BookMe platform', domainAuthority: 65, spamScore: 8 },
  { sourceUrl: 'https://www.reviewtrackers.com/blog/scheduling-tools', anchorText: 'automated booking', domainAuthority: 72, spamScore: 6 },
];

const MOCK_COMPETITORS = [
  { domain: 'calendly.com', keywords: 3420, traffic: 4500000, domainAuthority: 88, yourCommon: 156, yourNotCommon: 78, competitorNotYours: 234 },
  { domain: 'acuityscheduling.com', keywords: 2100, traffic: 2100000, domainAuthority: 79, yourCommon: 98, yourNotCommon: 45, competitorNotYours: 167 },
  { domain: 'setmore.com', keywords: 1800, traffic: 1500000, domainAuthority: 72, yourCommon: 72, yourNotCommon: 34, competitorNotYours: 145 },
  { domain: 'squareup.com/appointments', keywords: 2900, traffic: 3200000, domainAuthority: 91, yourCommon: 134, yourNotCommon: 56, competitorNotYours: 312 },
  { domain: 'booksy.com', keywords: 1600, traffic: 1200000, domainAuthority: 68, yourCommon: 54, yourNotCommon: 23, competitorNotYours: 98 },
];

const MOCK_SEARCH_CONSOLE = [
  { date: '2025-08-01', clicks: 3420, impressions: 45200, ctr: 7.56, position: 8.4 },
  { date: '2025-08-02', clicks: 3180, impressions: 43100, ctr: 7.38, position: 8.7 },
  { date: '2025-08-03', clicks: 2950, impressions: 39800, ctr: 7.41, position: 9.1 },
  { date: '2025-08-04', clicks: 3600, impressions: 47500, ctr: 7.58, position: 8.2 },
  { date: '2025-08-05', clicks: 4100, impressions: 51000, ctr: 8.04, position: 7.8 },
  { date: '2025-08-06', clicks: 4450, impressions: 54800, ctr: 8.12, position: 7.5 },
  { date: '2025-08-07', clicks: 4800, impressions: 58200, ctr: 8.25, position: 7.3 },
  { date: '2025-08-08', clicks: 5100, impressions: 62100, ctr: 8.21, position: 7.0 },
  { date: '2025-08-09', clicks: 4750, impressions: 59600, ctr: 7.97, position: 7.4 },
  { date: '2025-08-10', clicks: 5200, impressions: 64500, ctr: 8.06, position: 6.8 },
  { date: '2025-08-11', clicks: 5600, impressions: 68000, ctr: 8.24, position: 6.5 },
  { date: '2025-08-12', clicks: 6100, impressions: 71200, ctr: 8.56, position: 6.2 },
  { date: '2025-08-13', clicks: 5800, impressions: 69500, ctr: 8.35, position: 6.4 },
  { date: '2025-08-14', clicks: 6400, impressions: 74000, ctr: 8.65, position: 5.9 },
];

const MOCK_QUERIES = [
  { query: 'booking platform', clicks: 1240, impressions: 18500, ctr: 6.7, position: 3.0 },
  { query: 'appointment scheduling software', clicks: 890, impressions: 14200, ctr: 6.27, position: 7.0 },
  { query: 'AI booking system', clicks: 720, impressions: 9800, ctr: 7.35, position: 2.0 },
  { query: 'online booking for small business', clicks: 650, impressions: 12500, ctr: 5.2, position: 5.0 },
  { query: 'booking management software', clicks: 580, impressions: 11200, ctr: 5.18, position: 4.0 },
  { query: 'automated reminders app', clicks: 410, impressions: 6800, ctr: 6.03, position: 8.0 },
  { query: 'calendar sync tool', clicks: 320, impressions: 5400, ctr: 5.93, position: 12.0 },
  { query: 'client management software', clicks: 280, impressions: 3300, ctr: 8.48, position: 15.0 },
  { query: 'best scheduling app', clicks: 245, impressions: 4200, ctr: 5.83, position: 9.0 },
  { query: 'payment processing for appointments', clicks: 190, impressions: 4100, ctr: 4.63, position: 11.0 },
];

const MOCK_SC_PAGES = [
  { page: '/', clicks: 3450, impressions: 48200, ctr: 7.16, position: 3.2 },
  { page: '/pricing', clicks: 2100, impressions: 35100, ctr: 5.98, position: 4.1 },
  { page: '/features', clicks: 1800, impressions: 29800, ctr: 6.04, position: 5.5 },
  { page: '/blog/ai-booking-future', clicks: 1240, impressions: 18500, ctr: 6.7, position: 3.0 },
  { page: '/blog/calendar-sync-guide', clicks: 980, impressions: 14200, ctr: 6.9, position: 6.8 },
  { page: '/case-studies/salon', clicks: 750, impressions: 8900, ctr: 8.43, position: 2.5 },
  { page: '/integrations', clicks: 420, impressions: 6500, ctr: 6.46, position: 9.2 },
  { page: '/about', clicks: 280, impressions: 4200, ctr: 6.67, position: 14.0 },
];

const MOCK_SITEMAP_ENTRIES = [
  { url: '/', priority: 1.0, changefreq: 'daily', included: true },
  { url: '/features', priority: 0.9, changefreq: 'weekly', included: true },
  { url: '/pricing', priority: 0.9, changefreq: 'monthly', included: true },
  { url: '/about', priority: 0.5, changefreq: 'monthly', included: true },
  { url: '/contact', priority: 0.6, changefreq: 'monthly', included: true },
  { url: '/blog/ai-booking-future', priority: 0.8, changefreq: 'weekly', included: true },
  { url: '/blog/calendar-sync-guide', priority: 0.8, changefreq: 'weekly', included: true },
  { url: '/blog/voice-ai-guide', priority: 0.7, changefreq: 'weekly', included: true },
  { url: '/case-studies/salon', priority: 0.7, changefreq: 'monthly', included: true },
  { url: '/case-studies/clinic', priority: 0.7, changefreq: 'monthly', included: true },
  { url: '/case-studies/fitness', priority: 0.7, changefreq: 'monthly', included: true },
  { url: '/integrations', priority: 0.8, changefreq: 'monthly', included: true },
  { url: '/docs/api', priority: 0.7, changefreq: 'weekly', included: true },
  { url: '/docs/getting-started', priority: 0.7, changefreq: 'monthly', included: true },
  { url: '/legal/privacy', priority: 0.3, changefreq: 'yearly', included: true },
  { url: '/legal/terms', priority: 0.3, changefreq: 'yearly', included: true },
];

const SCHEMA_TYPES = [
  'Organization', 'LocalBusiness', 'Product', 'Service', 'Article', 'BlogPosting',
  'Event', 'Recipe', 'FAQ', 'HowTo', 'Course', 'JobPosting', 'Person', 'Review',
  'BreadcrumbList', 'WebSite', 'WebPage', 'MedicalBusiness', 'FinancialProduct',
  'Restaurant', 'Hotel', 'AutoDealer', 'EducationalOrganization', 'SoftwareApplication',
];

const SCHEMA_FIELDS = {
  Organization: ['name', 'url', 'logo', 'description', 'email', 'telephone', 'address'],
  LocalBusiness: ['name', 'url', 'telephone', 'address', 'openingHours', 'priceRange'],
  Product: ['name', 'description', 'image', 'brand', 'offers', 'aggregateRating'],
  Service: ['name', 'description', 'provider', 'areaServed', 'priceRange'],
  Article: ['headline', 'image', 'author', 'datePublished', 'publisher'],
  BlogPosting: ['headline', 'image', 'author', 'datePublished', 'description'],
  Event: ['name', 'startDate', 'endDate', 'location', 'organizer', 'description'],
  Recipe: ['name', 'description', 'image', 'recipeIngredient', 'recipeInstructions', 'prepTime', 'cookTime'],
  FAQ: ['faqItems'],
  HowTo: ['name', 'description', 'step', 'supply', 'tool'],
  Course: ['name', 'description', 'provider', 'coursePrerequisites'],
  JobPosting: ['title', 'description', 'company', 'location', 'employmentType', 'datePosted'],
  Person: ['name', 'jobTitle', 'worksFor', 'sameAs'],
  Review: ['itemReviewed', 'reviewRating', 'author', 'reviewBody'],
  BreadcrumbList: ['itemListElement'],
  WebSite: ['name', 'url', 'description', 'potentialAction'],
  WebPage: ['name', 'description', 'url'],
  MedicalBusiness: ['name', 'address', 'telephone', 'medicalSpecialty', 'openingHours'],
  FinancialProduct: ['name', 'description', 'provider', 'interestRate', 'feesAndCommissionsSpecification'],
  Restaurant: ['name', 'address', 'telephone', 'servesCuisine', 'priceRange', 'openingHours'],
  Hotel: ['name', 'address', 'telephone', 'starRating', 'priceRange', 'amenityFeature'],
  AutoDealer: ['name', 'address', 'telephone', 'makesOffer'],
  EducationalOrganization: ['name', 'address', 'telephone', 'sameAs'],
  SoftwareApplication: ['name', 'description', 'url', 'applicationCategory', 'operatingSystem', 'offers'],
};

// ──────────────────────────────────────────────
// SCORE CIRCLE – animated SVG indicator
// ──────────────────────────────────────────────
function ScoreCircle({ score, size = 100, strokeWidth = 8, label = '' }) {
  const [animatedScore, setAnimatedScore] = useState(0);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (animatedScore / 100) * circumference;
  const color =
    score >= 80 ? '#10b981' : score >= 60 ? '#f59e0b' : score >= 40 ? '#f97316' : '#ef4444';

  useEffect(() => {
    let start = 0;
    const duration = 1000;
    const startTime = performance.now();
    const step = (timestamp) => {
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedScore(Math.round(eased * score));
      if (progress < 1) requestAnimationFrame(step);
    };
    const raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [score]);

  return (
    <div className="flex flex-col items-center gap-1">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#e5e7eb" strokeWidth={strokeWidth} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 0.1s linear' }}
        />
        <text x={size / 2} y={size / 2 + 5} textAnchor="middle" fontSize={size / 4.5} fontWeight="700" fill={color}>
          {animatedScore}
        </text>
      </svg>
      {label && <span className="text-xs font-medium text-gray-500 mt-0.5">{label}</span>}
    </div>
  );
}

// ──────────────────────────────────────────────
// META TAG EDITOR
// ──────────────────────────────────────────────
function MetaTagEditor({ page, onSave }) {
  const [meta, setMeta] = useState({
    title: page ? page.title : '',
    description: '',
    canonical: page ? `https://bosai.bookme.app${page.url}` : '',
    robots: 'index, follow',
    ogTitle: '',
    ogDescription: '',
    ogImage: '',
    ogType: 'website',
    ogUrl: '',
    twitterCard: 'summary_large_image',
    twitterTitle: '',
    twitterDescription: '',
    twitterImage: '',
    fbAppId: '',
  });

  useEffect(() => {
    if (page) {
      setMeta((m) => ({
        ...m,
        title: page.title || '',
        canonical: `https://bosai.bookme.app${page.url}`,
        ogUrl: `https://bosai.bookme.app${page.url}`,
      }));
    }
  }, [page]);

  if (!page) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400 text-lg">
        Select a page to edit its meta tags
      </div>
    );
  }

  const titleLen = meta.title.length;
  const descLen = meta.description.length;
  const titleColor = titleLen === 0 ? '#ef4444' : titleLen < 30 ? '#f59e0b' : titleLen <= 60 ? '#10b981' : '#f97316';
  const descColor = descLen === 0 ? '#ef4444' : descLen < 120 ? '#f59e0b' : descLen <= 160 ? '#10b981' : '#f97316';

  const handleSave = () => {
    if (onSave) onSave(page.url, meta);
  };

  const field = (label, key, placeholder, type = 'text', maxLen, charColor) => (
    <div className="mb-4">
      <label className="block text-sm font-semibold text-gray-700 mb-1">{label}</label>
      <div className="relative">
        <input
          type={type}
          value={meta[key]}
          onChange={(e) => setMeta((m) => ({ ...m, [key]: e.target.value }))}
          placeholder={placeholder}
          maxLength={maxLen}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
        />
        {maxLen && (
          <span className="absolute right-2 top-2 text-xs font-mono" style={{ color: charColor }}>
            {meta[key].length}/{maxLen}
          </span>
        )}
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-4">
          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <span className="w-2 h-6 bg-blue-600 rounded-full"></span>
            Basic Meta Tags
          </h3>
          {field('Page Title', 'title', 'Enter page title...', 'text', 60, titleColor)}
          {field('Meta Description', 'description', 'Enter meta description...', 'text', 160, descColor)}
          {field('Canonical URL', 'canonical', 'https://...', 'url')}
          <div className="mb-4">
            <label className="block text-sm font-semibold text-gray-700 mb-1">Robots Meta</label>
            <select
              value={meta.robots}
              onChange={(e) => setMeta((m) => ({ ...m, robots: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
            >
              <option value="index, follow">Index, Follow</option>
              <option value="noindex, follow">No Index, Follow</option>
              <option value="index, nofollow">Index, No Follow</option>
              <option value="noindex, nofollow">No Index, No Follow</option>
              <option value="max-image-preview:none">Max Image Preview: None</option>
            </select>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <span className="w-2 h-6 bg-green-600 rounded-full"></span>
            Facebook / Open Graph
          </h3>
          {field('OG Title', 'ogTitle', 'Social title...', 'text')}
          {field('OG Description', 'ogDescription', 'Social description...', 'text')}
          {field('OG Image URL', 'ogImage', 'https://...', 'url')}
          <div className="mb-4">
            <label className="block text-sm font-semibold text-gray-700 mb-1">OG Type</label>
            <select
              value={meta.ogType}
              onChange={(e) => setMeta((m) => ({ ...m, ogType: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
            >
              <option value="website">Website</option>
              <option value="article">Article</option>
              <option value="website">Profile</option>
              <option value="video.other">Video</option>
            </select>
          </div>
          {field('FB App ID', 'fbAppId', 'Optional App ID...', 'text')}
        </div>
      </div>

      <div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-4">
          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <span className="w-2 h-6 bg-sky-500 rounded-full"></span>
            Twitter Card
          </h3>
          <div className="mb-4">
            <label className="block text-sm font-semibold text-gray-700 mb-1">Card Type</label>
            <select
              value={meta.twitterCard}
              onChange={(e) => setMeta((m) => ({ ...m, twitterCard: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
            >
              <option value="summary">Summary</option>
              <option value="summary_large_image">Summary with Large Image</option>
              <option value="app">App</option>
              <option value="player">Player</option>
            </select>
          </div>
          {field('Twitter Title', 'twitterTitle', 'Twitter title...', 'text')}
          {field('Twitter Description', 'twitterDescription', 'Twitter description...', 'text')}
          {field('Twitter Image URL', 'twitterImage', 'https://...', 'url')}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-4">
          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <span className="w-2 h-6 bg-purple-600 rounded-full"></span>
            Live Google SERP Preview
          </h3>
          <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
            <div className="text-sm text-blue-700 hover:underline cursor-pointer mb-1 truncate" style={{ fontSize: '18px' }}>
              {meta.title || page.title}
            </div>
            <div className="text-xs text-green-700 mb-1 truncate">https://bosai.bookme.app{page.url}</div>
            <div className="text-sm text-gray-600 line-clamp-2">
              {meta.description || 'Meta description will appear here...'}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
            <span className="w-2 h-6 bg-indigo-600 rounded-full"></span>
            Social Media Preview
          </h3>
          <div className="space-y-3">
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden shadow-sm">
              <div className="bg-gray-100 h-32 flex items-center justify-center">
                <span className="text-gray-400 text-sm">
                  {meta.ogImage || 'OG Image Preview'}
                </span>
              </div>
              <div className="p-3">
                <div className="text-sm font-semibold text-gray-900 truncate">
                  {meta.ogTitle || meta.title || 'OG Title'}
                </div>
                <div className="text-xs text-gray-500 truncate">
                  {meta.ogDescription || meta.description || 'OG Description'}
                </div>
              </div>
            </div>
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden shadow-sm">
              <div className="bg-gray-100 h-24 flex items-center justify-center">
                <span className="text-gray-400 text-sm">
                  {meta.twitterImage || 'Twitter Image Preview'}
                </span>
              </div>
              <div className="p-3">
                <div className="text-sm font-semibold text-gray-900 truncate">
                  {meta.twitterTitle || meta.title || 'Twitter Title'}
                </div>
                <div className="text-xs text-gray-500 truncate">
                  {meta.twitterDescription || meta.description || 'Twitter Description'}
                </div>
              </div>
            </div>
          </div>
        </div>

        <button
          onClick={handleSave}
          className="w-full mt-4 bg-blue-600 text-white font-semibold py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors"
        >
          Save Meta Tags
        </button>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────
// SCHEMA.ORG BUILDER
// ──────────────────────────────────────────────
function SchemaBuilder() {
  const [schemaType, setSchemaType] = useState('Organization');
  const [fields, setFields] = useState({ name: 'BOS AI', url: 'https://bosai.bookme.app', description: 'AI-powered booking platform' });
  const [copied, setCopied] = useState(false);

  const availableFields = SCHEMA_FIELDS[schemaType] || [];

  const buildJsonLd = useCallback(() => {
    const typeMap = {
      FAQ: 'FAQPage', BreadcrumbList: 'BreadcrumbList', HowTo: 'HowTo',
      BlogPosting: 'BlogPosting', Organization: 'Organization',
    };
    const resolvedType = typeMap[schemaType] || schemaType;
    const base = { '@context': 'https://schema.org', '@type': resolvedType };
    if (schemaType === 'FAQ') {
      base.mainEntity = (fields.faqItems || '').split('\n').filter(Boolean).map((item, i) => ({
        '@type': 'Question',
        name: item,
        acceptedAnswer: { '@type': 'Answer', text: `Answer to: ${item}` },
      }));
    } else if (schemaType === 'HowTo') {
      base.step = (fields.step || '').split('\n').filter(Boolean).map((s, i) => ({
        '@type': 'HowToStep',
        position: i + 1,
        name: s,
        text: s,
      }));
    } else if (schemaType === 'BreadcrumbList') {
      base.itemListElement = (fields.itemListElement || 'Home,Products,Product A').split(',').map((item, i) => ({
        '@type': 'ListItem', position: i + 1, item: item.trim(),
      }));
    } else {
      for (const [key, val] of Object.entries(fields)) {
        if (val && !['faqItems', 'step', 'itemListElement'].includes(key)) {
          base[key] = val;
        }
      }
    }
    return base;
  }, [schemaType, fields]);

  const jsonLd = buildJsonLd();
  const jsonString = JSON.stringify(jsonLd, null, 2);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(jsonString).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Schema Configuration</h3>
          <div className="mb-4">
            <label className="block text-sm font-semibold text-gray-700 mb-1">Schema Type</label>
            <select
              value={schemaType}
              onChange={(e) => { setSchemaType(e.target.value); setFields({}); }}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
            >
              {SCHEMA_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <h4 className="text-sm font-semibold text-gray-600 mt-6 mb-3">Properties for {schemaType}</h4>
          <div className="space-y-3">
            {availableFields.map((fieldName) => (
              <div key={fieldName}>
                <label className="block text-xs font-medium text-gray-500 mb-1 capitalize">
                  {fieldName.replace(/([A-Z])/g, ' $1').trim()}
                </label>
                {['faqItems', 'step', 'itemListElement'].includes(fieldName) ? (
                  <textarea
                    value={fields[fieldName] || ''}
                    onChange={(e) => setFields((f) => ({ ...f, [fieldName]: e.target.value }))}
                    placeholder={fieldName === 'faqItems' ? 'One question per line' : fieldName === 'step' ? 'One step per line' : 'Comma-separated items'}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm font-mono"
                  />
                ) : (
                  <input
                    type="text"
                    value={fields[fieldName] || ''}
                    onChange={(e) => setFields((f) => ({ ...f, [fieldName]: e.target.value }))}
                    placeholder={`Enter ${fieldName}...`}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div>
        <div className="bg-gray-900 rounded-xl shadow-sm border border-gray-700 p-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold text-gray-100">JSON-LD Preview</h3>
            <button
              onClick={copyToClipboard}
              className="px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded-lg hover:bg-blue-500 transition-colors"
            >
              {copied ? 'Copied!' : 'Copy to Clipboard'}
            </button>
          </div>
          <pre className="text-sm text-green-400 font-mono whitespace-pre-wrap overflow-auto max-h-96 p-3 bg-gray-800 rounded-lg">
            {jsonString}
          </pre>
        </div>
        <div className="mt-4 flex gap-3">
          <a
            href="https://validator.schema.org/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 text-center bg-green-600 text-white font-medium py-2.5 px-4 rounded-lg hover:bg-green-500 transition-colors text-sm"
          >
            Test with Google Rich Results
          </a>
          <a
            href="https://search.google.com/test/rich-results"
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 text-center bg-purple-600 text-white font-medium py-2.5 px-4 rounded-lg hover:bg-purple-500 transition-colors text-sm"
          >
            Google Rich Results Test
          </a>
        </div>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────
// KEYWORD TABLE
// ──────────────────────────────────────────────
function KeywordTable({ keywords }) {
  const [filter, setFilter] = useState('');
  const [sortKey, setSortKey] = useState('currentRank');
  const [sortDir, setSortDir] = useState('asc');

  const toggleSort = (key) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortKey(key); setSortDir('asc'); }
  };

  const filtered = useMemo(() => {
    let data = [...keywords];
    if (filter) data = data.filter((k) => k.keyword.toLowerCase().includes(filter.toLowerCase()));
    data.sort((a, b) => {
      const av = a[sortKey], bv = b[sortKey];
      if (typeof av === 'string') return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
      return sortDir === 'asc' ? av - bv : bv - av;
    });
    return data;
  }, [keywords, filter, sortKey, sortDir]);

  const Sparkline = ({ history, color = '#3b82f6' }) => {
    const max = Math.max(...history);
    const min = Math.min(...history);
    const range = max - min || 1;
    return (
      <svg width="60" height="24" className="overflow-visible">
        <polyline
          fill="none"
          stroke={color}
          strokeWidth="2"
          points={history.map((v, i) => {
            const x = (i / (history.length - 1)) * 58;
            const y = 22 - ((v - min) / range) * 20;
            return `${x},${y}`;
          }).join(' ')}
        />
      </svg>
    );
  };

  const diffBar = (val, max = 100) => {
    const pct = Math.min(100, Math.max(0, val));
    const barColor = val < 30 ? '#10b981' : val < 60 ? '#f59e0b' : '#ef4444';
    return (
      <div className="flex items-center gap-2">
        <div className="w-20 h-2 bg-gray-200 rounded-full overflow-hidden">
          <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: barColor }} />
        </div>
        <span className="text-xs text-gray-600 w-8">{val}%</span>
      </div>
    );
  };

  const SortIcon = ({ col }) => (
    <span className="ml-1 text-gray-400 text-xs">
      {sortKey === col ? (sortDir === 'asc' ? ' ▲' : ' ▼') : ' ⇅'}
    </span>
  );

  return (
    <div>
      <div className="mb-4">
        <input
          type="text"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Search keywords..."
          className="w-full md:w-80 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
        />
      </div>
      <div className="overflow-x-auto bg-white rounded-xl shadow-sm border border-gray-200">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="px-4 py-3 text-left font-semibold text-gray-700 cursor-pointer" onClick={() => toggleSort('keyword')}>
                Keyword <SortIcon col="keyword" />
              </th>
              <th className="px-4 py-3 text-center font-semibold text-gray-700">Type</th>
              <th className="px-4 py-3 text-center font-semibold text-gray-700 cursor-pointer" onClick={() => toggleSort('currentRank')}>
                Current Rank <SortIcon col="currentRank" />
              </th>
              <th className="px-4 py-3 text-center font-semibold text-gray-700">Trend</th>
              <th className="px-4 py-3 text-right font-semibold text-gray-700 cursor-pointer" onClick={() => toggleSort('searchVolume')}>
                Volume <SortIcon col="searchVolume" />
              </th>
              <th className="px-4 py-3 text-center font-semibold text-gray-700">Difficulty</th>
              <th className="px-4 py-3 text-right font-semibold text-gray-700">CPC</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.map((kw, i) => (
              <tr key={i} className="hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3 font-medium text-gray-900">{kw.keyword}</td>
                <td className="px-4 py-3 text-center">
                  <span className={`inline-block px-2 py-0.5 text-xs font-medium rounded-full ${kw.keyword.includes('booking') || kw.keyword.includes('appointment') || kw.keyword.includes('scheduling') ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'}`}>
                    {kw.keyword.includes('booking') || kw.keyword.includes('appointment') || kw.keyword.includes('scheduling') || kw.keyword.includes('calendar') || kw.keyword.includes('management') ? 'Focus' : 'Secondary'}
                  </span>
                </td>
                <td className="px-4 py-3 text-center">
                  <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold ${kw.currentRank <= 3 ? 'bg-green-100 text-green-700' : kw.currentRank <= 10 ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-600'}`}>
                    {kw.currentRank}
                  </span>
                </td>
                <td className="px-4 py-3 text-center">
                  <Sparkline history={kw.positionHistory} color={kw.positionHistory[kw.positionHistory.length - 1] <= kw.positionHistory[0] ? '#10b981' : '#ef4444'} />
                </td>
                <td className="px-4 py-3 text-right text-gray-700">{kw.searchVolume.toLocaleString()}</td>
                <td className="px-4 py-3">{diffBar(kw.difficulty)}</td>
                <td className="px-4 py-3 text-right text-gray-700">${(Math.random() * 5 + 0.5).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────
// AUDIT REPORT
// ──────────────────────────────────────────────
function AuditReport({ audits }) {
  const [selectedAudit, setSelectedAudit] = useState(audits[0] || null);

  const auditsBySeverity = useMemo(() => {
    if (!selectedAudit) return { critical: [], warning: [], notice: [] };
    return selectedAudit.issues.reduce((acc, issue) => {
      acc[issue.severity].push(issue);
      return acc;
    }, { critical: [], warning: [], notice: [] });
  }, [selectedAudit]);

  const severityConfig = {
    critical: { icon: '✖', bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-800', label: 'Critical' },
    warning: { icon: '⚠', bg: 'bg-yellow-50', border: 'border-yellow-200', text: 'text-yellow-800', label: 'Warning' },
    notice: { icon: 'ℹ', bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-800', label: 'Notice' },
  };

  return (
    <div>
      <div className="flex gap-4 mb-6 overflow-x-auto pb-2">
        {audits.map((audit, i) => (
          <button
            key={i}
            onClick={() => setSelectedAudit(audit)}
            className={`flex-shrink-0 px-4 py-3 rounded-xl border-2 transition-all ${selectedAudit?.url === audit.url ? 'border-blue-500 bg-blue-50' : 'border-gray-200 bg-white hover:border-gray-300'}`}
          >
            <div className="text-xs text-gray-500 mb-1 truncate max-w-40">{audit.url}</div>
            <ScoreCircle score={audit.overallScore} size={48} strokeWidth={5} />
          </button>
        ))}
      </div>
      {selectedAudit && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-4 flex flex-col items-center">
              <ScoreCircle score={selectedAudit.overallScore} size={140} strokeWidth={10} label="Overall Score" />
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 grid grid-cols-3 gap-3">
              <div className="flex flex-col items-center">
                <ScoreCircle score={selectedAudit.metaScore} size={52} strokeWidth={5} />
                <span className="text-xs text-gray-500 mt-1">Meta</span>
              </div>
              <div className="flex flex-col items-center">
                <ScoreCircle score={selectedAudit.contentScore} size={52} strokeWidth={5} />
                <span className="text-xs text-gray-500 mt-1">Content</span>
              </div>
              <div className="flex flex-col items-center">
                <ScoreCircle score={selectedAudit.speedScore} size={52} strokeWidth={5} />
                <span className="text-xs text-gray-500 mt-1">Speed</span>
              </div>
              <div className="flex flex-col items-center">
                <ScoreCircle score={selectedAudit.mobileScore} size={52} strokeWidth={5} />
                <span className="text-xs text-gray-500 mt-1">Mobile</span>
              </div>
              <div className="flex flex-col items-center">
                <ScoreCircle score={selectedAudit.linksScore} size={52} strokeWidth={5} />
                <span className="text-xs text-gray-500 mt-1">Links</span>
              </div>
              <div className="flex flex-col items-center">
                <ScoreCircle score={selectedAudit.schemaScore} size={52} strokeWidth={5} />
                <span className="text-xs text-gray-500 mt-1">Schema</span>
              </div>
            </div>
          </div>
          <div className="lg:col-span-2 space-y-4">
            {(['critical', 'warning', 'notice']).map((severity) => {
              const issues = auditsBySeverity[severity];
              if (!issues.length) return null;
              const cfg = severityConfig[severity];
              return (
                <div key={severity} className={`${cfg.bg} ${cfg.border} border rounded-xl p-4`}>
                  <h4 className={`font-bold ${cfg.text} mb-3 flex items-center gap-2`}>
                    <span>{cfg.icon}</span> {cfg.label} Issues ({issues.length})
                  </h4>
                  <div className="space-y-2">
                    {issues.map((issue, j) => (
                      <div key={j} className="bg-white rounded-lg p-3 border border-gray-100">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">{issue.category}</span>
                          <span className={`text-xs font-medium ${issue.priority === 'High' ? 'text-red-600' : issue.priority === 'Medium' ? 'text-yellow-600' : 'text-blue-600'}`}>{issue.priority}</span>
                        </div>
                        <p className="text-sm text-gray-700 mt-1">{issue.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ──────────────────────────────────────────────
// SITEMAP VISUAL
// ──────────────────────────────────────────────
function SitemapVisual({ entries }) {
  const [sitemapEntries, setSitemapEntries] = useState(entries);
  const [showPreview, setShowPreview] = useState(false);

  const toggleIncluded = (url) => {
    setSitemapEntries((prev) =>
      prev.map((e) => (e.url === url ? { ...e, included: !e.included } : e))
    );
  };

  const includedCount = sitemapEntries.filter((e) => e.included).length;

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries.filter((e) => e.included).map((e) => `  <url>
    <loc>https://bosai.bookme.app${e.url}</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>${e.changefreq}</changefreq>
    <priority>${e.priority}</priority>
  </url>`).join('\n')}
</urlset>`;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 px-6 py-4 text-center">
            <div className="text-3xl font-bold text-blue-600">{includedCount}</div>
            <div className="text-sm text-gray-500">URLs Included</div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 px-6 py-4 text-center">
            <div className="text-3xl font-bold text-gray-400">{sitemapEntries.length - includedCount}</div>
            <div className="text-sm text-gray-500">Excluded</div>
          </div>
        </div>
        <div className="flex gap-3">
          <button className="bg-blue-600 text-white font-medium py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors text-sm">
            Generate Sitemap
          </button>
          <button
            onClick={() => setShowPreview(!showPreview)}
            className="bg-gray-100 text-gray-700 font-medium py-2 px-4 rounded-lg hover:bg-gray-200 transition-colors text-sm"
          >
            {showPreview ? 'Hide' : 'Preview'} XML
          </button>
          <button className="bg-green-600 text-white font-medium py-2 px-4 rounded-lg hover:bg-green-700 transition-colors text-sm">
            Submit to Google
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h3 className="font-semibold text-gray-900">URL List</h3>
        </div>
        <div className="divide-y divide-gray-100">
          {sitemapEntries.map((entry, i) => {
            const depth = entry.url.split('/').filter(Boolean).length;
            return (
              <div key={i} className="flex items-center gap-4 px-6 py-3 hover:bg-gray-50">
                <button
                  onClick={() => toggleIncluded(entry.url)}
                  className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${entry.included ? 'bg-blue-600 border-blue-600' : 'border-gray-300'}`}
                >
                  {entry.included && <span className="text-white text-xs">✓</span>}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-gray-900 font-mono truncate">{entry.url}</div>
                </div>
                <select
                  value={entry.changefreq}
                  onChange={(e) => setSitemapEntries((prev) => prev.map((x, idx) => idx === i ? { ...x, changefreq: e.target.value } : x))}
                  className="text-xs border border-gray-200 rounded px-2 py-1 bg-gray-50"
                >
                  <option value="always">Always</option>
                  <option value="hourly">Hourly</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                  <option value="never">Never</option>
                </select>
                <input
                  type="number"
                  value={entry.priority}
                  min="0"
                  max="1"
                  step="0.1"
                  onChange={(e) => setSitemapEntries((prev) => prev.map((x, idx) => idx === i ? { ...x, priority: parseFloat(e.target.value) } : x))}
                  className="w-14 text-xs border border-gray-200 rounded px-2 py-1 text-center bg-gray-50"
                />
              </div>
            );
          })}
        </div>
      </div>

      {showPreview && (
        <div className="bg-gray-900 rounded-xl shadow-sm border border-gray-700 p-6">
          <h3 className="text-lg font-bold text-gray-100 mb-3">sitemap.xml</h3>
          <pre className="text-sm text-green-400 font-mono whitespace-pre-wrap overflow-auto max-h-80 p-4 bg-gray-800 rounded-lg">
            {sitemapXml}
          </pre>
        </div>
      )}
    </div>
  );
}

// ──────────────────────────────────────────────
// COMPETITOR TABLE
// ──────────────────────────────────────────────
function CompetitorTable({ competitors, yourDomain = 'bosai.bookme.app' }) {
  const [selectedComp, setSelectedComp] = useState(null);

  return (
    <div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="font-bold text-gray-900 mb-4">Your Domain</h3>
            <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
              <div className="text-sm font-medium text-blue-900">{yourDomain}</div>
              <div className="mt-3 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Keywords</span>
                  <span className="font-semibold text-gray-900">1,250</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Monthly Traffic</span>
                  <span className="font-semibold text-gray-900">48,200</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Domain Authority</span>
                  <span className="font-semibold text-gray-900">42</span>
                </div>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mt-4">
            <h3 className="font-bold text-gray-900 mb-3">Competitors</h3>
            <div className="space-y-2">
              {competitors.map((comp, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedComp(selectedComp?.domain === comp.domain ? null : comp)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg border-2 transition-all ${selectedComp?.domain === comp.domain ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`}
                >
                  <div className="text-sm font-medium text-gray-900">{comp.domain}</div>
                  <div className="text-xs text-gray-500">DA: {comp.domainAuthority} | Traffic: {(comp.traffic / 1000).toFixed(0)}K</div>
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="font-bold text-gray-900 mb-4">Comparison Overview</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b-2 border-gray-200">
                    <th className="text-left py-3 px-2 font-semibold text-gray-700">Metric</th>
                    <th className="text-center py-3 px-2 font-semibold text-blue-600">{yourDomain}</th>
                    {competitors.map((comp, i) => (
                      <th key={i} className="text-center py-3 px-2 font-semibold text-gray-700">{comp.domain}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  <tr>
                    <td className="py-3 px-2 text-gray-700">Keywords</td>
                    <td className="py-3 px-2 text-center font-semibold">1,250</td>
                    {competitors.map((comp, i) => (
                      <td key={i} className="py-3 px-2 text-center">{comp.keywords.toLocaleString()}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-2 text-gray-700">Monthly Traffic</td>
                    <td className="py-3 px-2 text-center font-semibold">48,200</td>
                    {competitors.map((comp, i) => (
                      <td key={i} className="py-3 px-2 text-center">{(comp.traffic / 1000).toFixed(0)}K</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-2 text-gray-700">Domain Authority</td>
                    <td className="py-3 px-2 text-center font-semibold">42</td>
                    {competitors.map((comp, i) => (
                      <td key={i} className="py-3 px-2 text-center">{comp.domainAuthority}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-2 text-gray-700">Common Keywords</td>
                    <td className="py-3 px-2 text-center font-semibold">-</td>
                    {competitors.map((comp, i) => (
                      <td key={i} className="py-3 px-2 text-center">{comp.yourCommon}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-2 text-gray-700">Their Exclusive Keywords</td>
                    <td className="py-3 px-2 text-center text-red-600 font-semibold">-</td>
                    {competitors.map((comp, i) => (
                      <td key={i} className="py-3 px-2 text-center">{comp.competitorNotYours}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          {selectedComp && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mt-4">
              <h3 className="font-bold text-gray-900 mb-4">Keyword Gap: {selectedComp.domain}</h3>
              <div className="grid grid-cols-3 gap-4 mb-4">
                <div className="bg-blue-50 rounded-lg p-3 text-center">
                  <div className="text-2xl font-bold text-blue-600">{selectedComp.yourCommon}</div>
                  <div className="text-xs text-gray-500">Shared Keywords</div>
                </div>
                <div className="bg-red-50 rounded-lg p-3 text-center">
                  <div className="text-2xl font-bold text-red-600">{selectedComp.competitorNotYours}</div>
                  <div className="text-xs text-gray-500">They Outrank You</div>
                </div>
                <div className="bg-green-50 rounded-lg p-3 text-center">
                  <div className="text-2xl font-bold text-green-600">{selectedComp.yourNotCommon}</div>
                  <div className="text-xs text-gray-500">You Outrank Them</div>
                </div>
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {Array.from({ length: 8 }, (_, i) => {
                  const sampleKw = ['scheduling app', 'appointment booking', 'calendar management', 'client booking', 'waitlist app', 'booking reminders', 'payment for bookings', 'online scheduler'][i];
                  const isThem = i < Math.min(4, selectedComp.competitorNotYours);
                  return (
                    <div key={i} className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg text-sm">
                      <span className="text-gray-700">{sampleKw}</span>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${isThem ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                        {isThem ? `They rank #${Math.floor(Math.random() * 10) + 1}` : `You rank #${Math.floor(Math.random() * 10) + 1}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────
// BACKLINK TABLE
// ──────────────────────────────────────────────
function BacklinkTable({ backlinks }) {
  const [filter, setFilter] = useState('');
  const [sortBy, setSortBy] = useState('domainAuthority');
  const [sortDir, setSortDir] = useState('desc');

  const toggleSort = (key) => {
    if (sortBy === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortBy(key); setSortDir('desc'); }
  };

  const filtered = useMemo(() => {
    let data = [...backlinks];
    if (filter) data = data.filter((b) => b.sourceUrl.toLowerCase().includes(filter.toLowerCase()) || b.anchorText.toLowerCase().includes(filter.toLowerCase()));
    data.sort((a, b) => {
      const av = a[sortBy], bv = b[sortBy];
      if (typeof av === 'string') return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
      return sortDir === 'asc' ? av - bv : bv - av;
    });
    return data;
  }, [backlinks, filter, sortBy, sortDir]);

  const daColor = (da) => da >= 80 ? 'text-green-600' : da >= 50 ? 'text-yellow-600' : 'text-red-600';
  const spamColor = (s) => s < 5 ? 'text-green-600' : s < 10 ? 'text-yellow-600' : 'text-red-600';

  const SortIcon = ({ col }) => (
    <span className="ml-1 text-gray-400 text-xs">
      {sortBy === col ? (sortDir === 'asc' ? ' ▲' : ' ▼') : ' ⇅'}
    </span>
  );

  const avgDA = useMemo(() => {
    const sum = backlinks.reduce((a, b) => a + b.domainAuthority, 0);
    return Math.round(sum / backlinks.length);
  }, [backlinks]);

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 text-center">
          <div className="text-2xl font-bold text-gray-900">{backlinks.length}</div>
          <div className="text-sm text-gray-500">Total Backlinks</div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 text-center">
          <div className="text-2xl font-bold text-green-600">{avgDA}</div>
          <div className="text-sm text-gray-500">Avg Domain Authority</div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 text-center">
          <div className="text-2xl font-bold text-blue-600">{new Set(backlinks.map((b) => b.sourceUrl.split('/')[2])).size}</div>
          <div className="text-sm text-gray-500">Referring Domains</div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 text-center">
          <div className="text-2xl font-bold text-red-600">{backlinks.filter((b) => b.spamScore > 10).length}</div>
          <div className="text-sm text-gray-500">High Spam Score</div>
        </div>
      </div>
      <div className="mb-4">
        <input
          type="text"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Search backlinks..."
          className="w-full md:w-80 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
        />
      </div>
      <div className="overflow-x-auto bg-white rounded-xl shadow-sm border border-gray-200">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="px-4 py-3 text-left font-semibold text-gray-700">Source URL</th>
              <th className="px-4 py-3 text-left font-semibold text-gray-700 cursor-pointer" onClick={() => toggleSort('anchorText')}>
                Anchor Text <SortIcon col="anchorText" />
              </th>
              <th className="px-4 py-3 text-center font-semibold text-gray-700 cursor-pointer" onClick={() => toggleSort('domainAuthority')}>
                Domain Auth. <SortIcon col="domainAuthority" />
              </th>
              <th className="px-4 py-3 text-center font-semibold text-gray-700 cursor-pointer" onClick={() => toggleSort('spamScore')}>
                Spam Score <SortIcon col="spamScore" />
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.map((link, i) => (
              <tr key={i} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <a href={link.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline truncate block max-w-xs">
                    {link.sourceUrl}
                  </a>
                </td>
                <td className="px-4 py-3 text-gray-700 italic">{link.anchorText}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-16 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${link.domainAuthority >= 80 ? 'bg-green-500' : link.domainAuthority >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`} style={{ width: `${link.domainAuthority}%` }} />
                    </div>
                    <span className={`font-semibold ${daColor(link.domainAuthority)}`}>{link.domainAuthority}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-center">
                  <span className={`font-semibold ${spamColor(link.spamScore)}`}>{link.spamScore}%</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────
// SEARCH CONSOLE VIEW
// ──────────────────────────────────────────────
function SearchConsoleView({ data, queries, pages }) {
  const [dateRange, setDateRange] = useState('7d');
  const totalClicks = data.reduce((a, b) => a + b.clicks, 0);
  const totalImpressions = data.reduce((a, b) => a + b.impressions, 0);
  const avgCtr = totalClicks / totalImpressions * 100;
  const avgPosition = data.reduce((a, b) => a + b.position, 0) / data.length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {['7d', '14d', '30d', '90d'].map((range) => (
            <button
              key={range}
              onClick={() => setDateRange(range)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${dateRange === range ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
            >
              {range === '7d' ? '7 Days' : range === '14d' ? '14 Days' : range === '30d' ? '30 Days' : '90 Days'}
            </button>
          ))}
        </div>
        <button className="bg-blue-600 text-white font-medium py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors text-sm flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
          Sync from Google
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <div className="text-sm text-gray-500 mb-1">Total Clicks</div>
          <div className="text-3xl font-bold text-gray-900">{totalClicks.toLocaleString()}</div>
          <div className="text-sm text-green-600 mt-1">↑ 12.4% vs previous</div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <div className="text-sm text-gray-500 mb-1">Impressions</div>
          <div className="text-3xl font-bold text-gray-900">{(totalImpressions / 1000).toFixed(1)}K</div>
          <div className="text-sm text-green-600 mt-1">↑ 8.7% vs previous</div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <div className="text-sm text-gray-500 mb-1">Avg CTR</div>
          <div className="text-3xl font-bold text-gray-900">{avgCtr.toFixed(2)}%</div>
          <div className="text-sm text-green-600 mt-1">↑ 3.1% vs previous</div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <div className="text-sm text-gray-500 mb-1">Avg Position</div>
          <div className="text-3xl font-bold text-gray-900">{avgPosition.toFixed(1)}</div>
          <div className="text-sm text-green-600 mt-1">↑ 1.2 positions</div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="font-bold text-gray-900 mb-4">Performance Trend</h3>
        <div className="h-48 flex items-end gap-1">
          {data.map((d, i) => {
            const maxClicks = Math.max(...data.map((x) => x.clicks));
            const height = (d.clicks / maxClicks) * 100;
            return (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <div
                  className="w-full bg-blue-500 rounded-t hover:bg-blue-600 transition-colors"
                  style={{ height: `${height}%`, minHeight: '4px' }}
                  title={`${d.date}: ${d.clicks} clicks`}
                />
                <span className="text-xs text-gray-400 rotate-45 origin-left">
                  {new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h3 className="font-bold text-gray-900">Top Queries</h3>
          </div>
          <table className="w-full text-sm">
            <thead><tr className="bg-gray-50 border-b border-gray-200">
              <th className="px-4 py-2 text-left font-semibold text-gray-700">Query</th>
              <th className="px-4 py-2 text-right font-semibold text-gray-700">Clicks</th>
              <th className="px-4 py-2 text-right font-semibold text-gray-700">Impr.</th>
              <th className="px-4 py-2 text-right font-semibold text-gray-700">CTR</th>
              <th className="px-4 py-2 text-right font-semibold text-gray-700">Pos.</th>
            </tr></thead>
            <tbody className="divide-y divide-gray-100">
              {queries.map((q, i) => (
                <tr key={i} className="hover:bg-gray-50">
                  <td className="px-4 py-2 text-gray-900">{q.query}</td>
                  <td className="px-4 py-2 text-right">{q.clicks}</td>
                  <td className="px-4 py-2 text-right">{q.impressions}</td>
                  <td className="px-4 py-2 text-right">{q.ctr}%</td>
                  <td className="px-4 py-2 text-right">{q.position}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h3 className="font-bold text-gray-900">Top Pages</h3>
          </div>
          <table className="w-full text-sm">
            <thead><tr className="bg-gray-50 border-b border-gray-200">
              <th className="px-4 py-2 text-left font-semibold text-gray-700">Page</th>
              <th className="px-4 py-2 text-right font-semibold text-gray-700">Clicks</th>
              <th className="px-4 py-2 text-right font-semibold text-gray-700">Impr.</th>
              <th className="px-4 py-2 text-right font-semibold text-gray-700">CTR</th>
              <th className="px-4 py-2 text-right font-semibold text-gray-700">Pos.</th>
            </tr></thead>
            <tbody className="divide-y divide-gray-100">
              {pages.map((p, i) => (
                <tr key={i} className="hover:bg-gray-50">
                  <td className="px-4 py-2 text-gray-900 font-mono text-xs">{p.page}</td>
                  <td className="px-4 py-2 text-right">{p.clicks}</td>
                  <td className="px-4 py-2 text-right">{p.impressions}</td>
                  <td className="px-4 py-2 text-right">{p.ctr}%</td>
                  <td className="px-4 py-2 text-right">{p.position}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'United States', pct: 42, count: '18.2K' },
          { label: 'United Kingdom', pct: 15, count: '6.5K' },
          { label: 'India', pct: 12, count: '5.2K' },
          { label: 'Canada', pct: 8, count: '3.5K' },
          { label: 'Australia', pct: 6, count: '2.6K' },
          { label: 'Germany', pct: 5, count: '2.2K' },
          { label: 'France', pct: 4, count: '1.7K' },
          { label: 'Other', pct: 8, count: '3.5K' },
        ].map((country, i) => (
          <div key={i} className="bg-white rounded-xl shadow-sm border border-gray-200 p-3">
            <div className="text-sm text-gray-700">{country.label}</div>
            <div className="flex items-center gap-2 mt-1">
              <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                <div className="h-full bg-blue-500 rounded-full" style={{ width: `${country.pct}%` }} />
              </div>
              <span className="text-xs text-gray-500">{country.pct}%</span>
            </div>
            <div className="text-xs text-gray-400 mt-1">{country.count}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────
// KEYWORD TRACKING HISTORY CHART
// ──────────────────────────────────────────────
function KeywordTrackingChart({ keywords }) {
  const allKeywords = keywords.slice(0, 5);
  const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

  const maxHistoryLen = Math.max(...allKeywords.map((k) => k.positionHistory.length));
  const allPositions = allKeywords.flatMap((k) => k.positionHistory);
  const minPos = Math.max(1, Math.min(...allPositions) - 1);
  const maxPos = Math.max(...allPositions) + 1;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="font-bold text-gray-900 mb-4">Rank Tracking History (Last 10 Updates)</h3>
      <div className="relative h-48">
        <svg viewBox="0 0 600 160" className="w-full h-full">
          {[0, 5, 10].map((pct) => {
            const y = 5 + (pct / 10) * 150;
            const val = Math.round(maxPos - (pct / 10) * (maxPos - minPos));
            return (
              <g key={pct}>
                <line x1="40" y1={y} x2="580" y2={y} stroke="#e5e7eb" strokeDasharray="4" />
                <text x="35" y={y + 4} textAnchor="end" className="text-xs fill-gray-400">{val}</text>
              </g>
            );
          })}
          {allKeywords.map((kw, ki) => {
            const points = kw.positionHistory.map((pos, i) => {
              const x = 40 + (i / (maxHistoryLen - 1)) * 540;
              const y = 5 + ((maxPos - pos) / (maxPos - minPos)) * 150;
              return `${x},${y}`;
            }).join(' ');
            return (
              <g key={ki}>
                <polyline fill="none" stroke={colors[ki]} strokeWidth="2" points={points} />
                {kw.positionHistory.map((pos, i) => {
                  const x = 40 + (i / (maxHistoryLen - 1)) * 540;
                  const y = 5 + ((maxPos - pos) / (maxPos - minPos)) * 150;
                  return <circle key={i} cx={x} cy={y} r="3" fill={colors[ki]} />;
                })}
              </g>
            );
          })}
        </svg>
        <div className="flex flex-wrap gap-3 mt-2">
          {allKeywords.map((kw, i) => (
            <div key={i} className="flex items-center gap-1.5 text-xs">
              <div className="w-3 h-1 rounded" style={{ backgroundColor: colors[i] }} />
              <span className="text-gray-600">{kw.keyword.length > 20 ? kw.keyword.slice(0, 20) + '...' : kw.keyword}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────
// SETTINGS VIEW
// ──────────────────────────────────────────────
function SettingsView({ pages, onIndustrySelect }) {
  const [selectedIndustry, setSelectedIndustry] = useState('');
  const [searchConsoleConnected, setSearchConsoleConnected] = useState(false);
  const [analyticsConnected, setAnalyticsConnected] = useState(false);

  const preset = selectedIndustry ? getIndustrySEOPreset(selectedIndustry) : null;

  const applyPreset = () => {
    if (preset && onIndustrySelect) {
      onIndustrySelect(preset);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="font-bold text-gray-900 mb-4">Industry Presets</h3>
        <p className="text-sm text-gray-500 mb-4">Apply an industry preset to auto-configure SEO settings for your business type.</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          {[
            { key: 'healthcare_pharma', label: 'Healthcare', icon: '🏥' },
            { key: 'real_estate', label: 'Real Estate', icon: '🏠' },
            { key: 'ecommerce_retail', label: 'E-Commerce', icon: '🛒' },
            { key: 'education_edtech', label: 'Education', icon: '🎓' },
            { key: 'hospitality_hotels', label: 'Hospitality', icon: '🏨' },
            { key: 'automotive', label: 'Automotive', icon: '🚗' },
            { key: 'food_beverage', label: 'Food & Beverage', icon: '🍔' },
          ].map((ind) => (
            <button
              key={ind.key}
              onClick={() => setSelectedIndustry(ind.key)}
              className={`px-3 py-3 rounded-lg border-2 text-center transition-all ${selectedIndustry === ind.key ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`}
            >
              <div className="text-xl mb-1">{ind.icon}</div>
              <div className="text-sm font-medium text-gray-900">{ind.label}</div>
            </button>
          ))}
        </div>
        {preset && (
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <h4 className="font-semibold text-gray-900 mb-2">Preset Preview: {selectedIndustry.replace(/_/g, ' ')}</h4>
            <div className="space-y-1 text-sm text-gray-600">
              <div><span className="font-medium">Focus Keywords:</span> {preset.focusKeywords.join(', ')}</div>
              <div><span className="font-medium">Title Pattern:</span> {preset.titlePattern}</div>
              <div><span className="font-medium">Schema Type:</span> {preset.schemaType}</div>
            </div>
            <button onClick={applyPreset} className="mt-3 bg-blue-600 text-white font-medium py-2 px-4 rounded-lg hover:bg-blue-700 text-sm">
              Apply Preset
            </button>
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="font-bold text-gray-900 mb-4">Integrations</h3>
        <div className="space-y-4">
          {[
            { name: 'Google Search Console', connected: searchConsoleConnected, setter: setSearchConsoleConnected, desc: 'Monitor search performance and indexing' },
            { name: 'Google Analytics', connected: analyticsConnected, setter: setAnalyticsConnected, desc: 'Track traffic and user behavior' },
          ].map((integration, i) => (
            <div key={i} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
              <div>
                <div className="font-medium text-gray-900">{integration.name}</div>
                <div className="text-sm text-gray-500">{integration.desc}</div>
              </div>
              <button
                onClick={() => integration.setter((v) => !v)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${integration.connected ? 'bg-red-100 text-red-700 hover:bg-red-200' : 'bg-green-100 text-green-700 hover:bg-green-200'}`}
              >
                {integration.connected ? 'Disconnect' : 'Connect'}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="font-bold text-gray-900 mb-4">SEO Preferences</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Default Site URL</label>
            <input type="text" defaultValue="https://bosai.bookme.app" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Organization Name</label>
            <input type="text" defaultValue="BOS AI" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Tracked Country</label>
            <select className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm">
              <option>United States</option>
              <option>United Kingdom</option>
              <option>India</option>
              <option>Canada</option>
              <option>Australia</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Crawl Budget Alert Threshold</label>
            <input type="number" defaultValue={90} className="w-32 px-3 py-2 border border-gray-300 rounded-lg text-sm" />
          </div>
        </div>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────
// MAIN COMPONENT
// ──────────────────────────────────────────────
export default function SEOSuite() {
  const [view, setView] = useState('overview');
  const [pages, setPages] = useState(MOCK_PAGES);
  const [keywords, setKeywords] = useState(MOCK_KEYWORDS);
  const [audits] = useState(MOCK_AUDITS);
  const [backlinks, setBacklinks] = useState(MOCK_BACKLINKS);
  const [competitors] = useState(MOCK_COMPETITORS);
  const [searchConsoleData] = useState(MOCK_SEARCH_CONSOLE);
  const [selectedPage, setSelectedPage] = useState(MOCK_PAGES[0]);
  const [editingMeta, setEditingMeta] = useState(MOCK_PAGES[0]);
  const [sitemapEntries, setSitemapEntries] = useState(MOCK_SITEMAP_ENTRIES);
  const [newKeyword, setNewKeyword] = useState({ keyword: '', targetUrl: '', type: 'focus', country: 'US', device: 'desktop' });
  const [showAddKeyword, setShowAddKeyword] = useState(false);

  // Derived stats
  const indexedPages = pages.length;
  const totalKeywords = keywords.length;
  const avgPosition = keywords.length ? Math.round(keywords.reduce((a, k) => a + k.currentRank, 0) / keywords.length) : 0;
  const organicTraffic = searchConsoleData.reduce((a, d) => a + d.clicks, 0);
  const overallScore = Math.round(pages.reduce((a, p) => a + p.seoScore, 0) / pages.length);

  const navItems = [
    { key: 'overview', label: 'Overview', icon: '📊' },
    { key: 'meta-editor', label: 'Meta Editor', icon: '✏️' },
    { key: 'keywords', label: 'Keywords', icon: '🎯' },
    { key: 'sitemaps', label: 'Sitemaps', icon: '🗺️' },
    { key: 'schema', label: 'Schema', icon: '📋' },
    { key: 'audit', label: 'Audit', icon: '🔍' },
    { key: 'backlinks', label: 'Backlinks', icon: '🔗' },
    { key: 'competitors', label: 'Competitors', icon: '⚔️' },
    { key: 'search-console', label: 'Search Console', icon: '📈' },
    { key: 'settings', label: 'Settings', icon: '⚙️' },
  ];

  const handleMetaSave = useCallback((url, metaData) => {
    setPages((prev) =>
      prev.map((p) => (p.url === url ? { ...p, title: metaData.title } : p))
    );
    setSelectedPage((prev) => (prev && prev.url === url ? { ...prev, title: metaData.title } : prev));
    setEditingMeta((prev) => (prev && prev.url === url ? { ...prev, title: metaData.title } : prev));
    alert('Meta tags saved successfully!');
  }, []);

  const handleAddKeyword = () => {
    if (!newKeyword.keyword) return;
    setKeywords((prev) => [...prev, {
      keyword: newKeyword.keyword,
      currentRank: 99,
      previousRank: 99,
      searchVolume: Math.floor(Math.random() * 10000),
      difficulty: Math.floor(Math.random() * 80) + 10,
      positionHistory: Array.from({ length: 10 }, () => 99),
    }]);
    setNewKeyword({ keyword: '', targetUrl: '', type: 'focus', country: 'US', device: 'desktop' });
    setShowAddKeyword(false);
  };

  const handleIndustrySelect = (preset) => {
    alert(`Applied "${preset.schemaType}" schema preset!`);
  };

  // ──────────────────────────────────────────────
  // RENDER VIEWS
  // ──────────────────────────────────────────────
  const renderOverview = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <ScoreCircle score={overallScore} size={80} strokeWidth={7} />
          <div className="text-center mt-2 text-sm font-semibold text-gray-700">SEO Health</div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <div className="text-3xl font-bold text-blue-600">{indexedPages}</div>
          <div className="text-sm text-gray-500">Pages Indexed</div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <div className="text-3xl font-bold text-green-600">{totalKeywords}</div>
          <div className="text-sm text-gray-500">Total Keywords</div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <div className="text-3xl font-bold text-purple-600">{avgPosition}</div>
          <div className="text-sm text-gray-500">Avg Position</div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <div className="text-3xl font-bold text-orange-600">{(organicTraffic / 1000).toFixed(1)}K</div>
          <div className="text-sm text-gray-500">Organic Traffic</div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="font-bold text-gray-900">Top Performing Pages</h3>
          <button onClick={() => { setEditingMeta(selectedPage); setView('meta-editor'); }} className="text-sm text-blue-600 hover:text-blue-700 font-medium">
            View All →
          </button>
        </div>
        <table className="w-full text-sm">
          <thead><tr className="bg-gray-50 border-b border-gray-200">
            <th className="px-4 py-3 text-left font-semibold text-gray-700">URL</th>
            <th className="px-4 py-3 text-left font-semibold text-gray-700">Title</th>
            <th className="px-4 py-3 text-center font-semibold text-gray-700">Score</th>
            <th className="px-4 py-3 text-left font-semibold text-gray-700">Focus Keyword</th>
            <th className="px-4 py-3 text-center font-semibold text-gray-700">Actions</th>
          </tr></thead>
          <tbody className="divide-y divide-gray-100">
            {pages.sort((a, b) => b.seoScore - a.seoScore).slice(0, 8).map((page, i) => (
              <tr key={i} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-blue-600 font-mono text-xs">{page.url}</td>
                <td className="px-4 py-3 text-gray-900 max-w-xs truncate">{page.title}</td>
                <td className="px-4 py-3 text-center">
                  <span className={`inline-flex items-center justify-center w-10 h-10 rounded-full text-sm font-bold ${page.seoScore >= 80 ? 'bg-green-100 text-green-700' : page.seoScore >= 60 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>
                    {page.seoScore}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-600 italic">{page.focusKeyword}</td>
                <td className="px-4 py-3 text-center">
                  <button onClick={() => { setSelectedPage(page); setEditingMeta(page); setView('meta-editor'); }} className="text-blue-600 hover:text-blue-800 mr-2 text-xs">Edit Meta</button>
                  <button onClick={() => setView('audit')} className="text-gray-600 hover:text-gray-800 text-xs">Audit</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="font-bold text-gray-900 mb-4">Top Keywords Ranking</h3>
          <div className="space-y-3">
            {keywords.sort((a, b) => a.currentRank - b.currentRank).slice(0, 10).map((kw, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold ${kw.currentRank <= 3 ? 'bg-green-100 text-green-700' : kw.currentRank <= 10 ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-600'}`}>
                  {kw.currentRank}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-gray-900 truncate">{kw.keyword}</div>
                </div>
                <div className="flex items-center gap-1 text-sm">
                  {kw.currentRank < kw.previousRank ? (
                    <span className="text-green-600 flex items-center gap-0.5"><span>↑</span>{kw.previousRank - kw.currentRank}</span>
                  ) : kw.currentRank > kw.previousRank ? (
                    <span className="text-red-600 flex items-center gap-0.5"><span>↓</span>{kw.currentRank - kw.previousRank}</span>
                  ) : (
                    <span className="text-gray-400">-</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="font-bold text-gray-900 mb-4">Recent Audits</h3>
          <div className="space-y-3">
            {audits.slice(0, 6).map((audit, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-gray-500">{audit.url}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${audit.overallScore >= 80 ? 'bg-green-100 text-green-700' : audit.overallScore >= 60 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>
                    {audit.overallScore}
                  </span>
                  <span className="text-xs text-gray-500">{audit.issues.length} issues</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const renderMetaEditor = () => (
    <MetaTagEditor page={editingMeta} onSave={handleMetaSave} />
  );

  const renderKeywords = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-gray-900">Keyword Rankings</h3>
          <button
            onClick={() => setShowAddKeyword((v) => !v)}
            className="bg-blue-600 text-white text-sm font-medium py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
          >
            {showAddKeyword ? 'Cancel' : '+ Add Keyword'}
          </button>
        </div>
        {showAddKeyword && (
          <div className="bg-gray-50 rounded-lg p-4 mb-4 border border-gray-200">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              <input type="text" placeholder="Keyword" value={newKeyword.keyword} onChange={(e) => setNewKeyword((n) => ({ ...n, keyword: e.target.value }))} className="px-3 py-2 border border-gray-300 rounded-lg text-sm" />
              <input type="text" placeholder="Target URL" value={newKeyword.targetUrl} onChange={(e) => setNewKeyword((n) => ({ ...n, targetUrl: e.target.value }))} className="px-3 py-2 border border-gray-300 rounded-lg text-sm" />
              <select value={newKeyword.type} onChange={(e) => setNewKeyword((n) => ({ ...n, type: e.target.value }))} className="px-3 py-2 border border-gray-300 rounded-lg text-sm">
                <option value="focus">Focus</option>
                <option value="secondary">Secondary</option>
              </select>
              <select value={newKeyword.country} onChange={(e) => setNewKeyword((n) => ({ ...n, country: e.target.value }))} className="px-3 py-2 border border-gray-300 rounded-lg text-sm">
                <option value="US">US</option>
                <option value="UK">UK</option>
                <option value="IN">India</option>
                <option value="CA">Canada</option>
              </select>
              <select value={newKeyword.device} onChange={(e) => setNewKeyword((n) => ({ ...n, device: e.target.value }))} className="px-3 py-2 border border-gray-300 rounded-lg text-sm">
                <option value="desktop">Desktop</option>
                <option value="mobile">Mobile</option>
                <option value="tablet">Tablet</option>
              </select>
            </div>
            <button onClick={handleAddKeyword} className="mt-3 bg-green-600 text-white text-sm font-medium py-2 px-4 rounded-lg hover:bg-green-700 transition-colors">
              Add Keyword
            </button>
          </div>
        )}
      </div>
      <KeywordTable keywords={keywords} />
      <KeywordTrackingChart keywords={keywords} />
    </div>
  );

  const renderSitemaps = () => (
    <SitemapVisual entries={sitemapEntries} />
  );

  const renderSchema = () => <SchemaBuilder />;

  const renderAudit = () => <AuditReport audits={audits} />;

  const renderBacklinks = () => <BacklinkTable backlinks={backlinks} />;

  const renderCompetitors = () => <CompetitorTable competitors={competitors} />;

  const renderSearchConsole = () => (
    <SearchConsoleView data={searchConsoleData} queries={MOCK_QUERIES} pages={MOCK_SC_PAGES} />
  );

  const renderSettings = () => (
    <SettingsView pages={pages} onIndustrySelect={handleIndustrySelect} />
  );

  const viewContent = useMemo(() => {
    switch (view) {
      case 'overview': return renderOverview();
      case 'meta-editor': return renderMetaEditor();
      case 'keywords': return renderKeywords();
      case 'sitemaps': return renderSitemaps();
      case 'schema': return renderSchema();
      case 'audit': return renderAudit();
      case 'backlinks': return renderBacklinks();
      case 'competitors': return renderCompetitors();
      case 'search-console': return renderSearchConsole();
      case 'settings': return renderSettings();
      default: return null;
    }
  }, [view, editingMeta, searchConsoleData, audits, backlinks, competitors, keywords, pages, sitemapEntries, selectedPage, handleMetaSave, handleIndustrySelect]);

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="flex items-center justify-between px-4 lg:px-8 py-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">B</div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">SEO Suite</h1>
              <p className="text-xs text-gray-500">BOS AI BookMe</p>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-1 bg-gray-100 rounded-lg p-1">
            {navItems.map((item) => (
              <button
                key={item.key}
                onClick={() => setView(item.key)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all whitespace-nowrap ${view === item.key ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
              >
                <span className="mr-1">{item.icon}</span>
                {item.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500 hidden lg:block">Overall: {overallScore}/100</span>
            <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center text-sm">👤</div>
          </div>
        </div>
      </header>

      <div className="flex">
        <nav className="hidden md:flex flex-col w-48 bg-white border-r border-gray-200 min-h-[calc(100vh-57px)] p-3 sticky top-[57px]">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => setView(item.key)}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-all text-left ${view === item.key ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              <span>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex-1 p-4 lg:p-8">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-gray-900 capitalize">{view.replace(/-/g, ' ')}</h2>
            <p className="text-sm text-gray-500 mt-0.5">
              {view === 'overview' && 'Monitor your SEO health at a glance'}
              {view === 'meta-editor' && 'Edit meta tags, Open Graph, and Twitter cards'}
              {view === 'keywords' && 'Track keyword rankings and search volume'}
              {view === 'sitemaps' && 'Manage your XML sitemap and submit to search engines'}
              {view === 'schema' && 'Build structured data markup for rich results'}
              {view === 'audit' && 'Run SEO audits and fix issues'}
              {view === 'backlinks' && 'Monitor your backlink profile'}
              {view === 'competitors' && 'Analyze competitor SEO strategies'}
              {view === 'search-console' && 'Google Search Console integration'}
              {view === 'settings' && 'Configure SEO settings and integrations'}
            </p>
          </div>
          {viewContent}
        </div>
      </div>
    </div>
  );
}
