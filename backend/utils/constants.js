const INDUSTRIES = [
  'healthcare', 'pharma', 'real-estate', 'restaurant', 'retail',
  'education', 'fitness', 'legal', 'finance', 'consulting',
  'salon', 'automotive', 'travel', 'events', 'non-profit',
  'government', 'technology', 'marketing', 'photography', 'catering',
];

const SOCIAL_PLATFORMS = [
  { id: 'facebook', name: 'Facebook', icon: 'facebook' },
  { id: 'instagram', name: 'Instagram', icon: 'instagram' },
  { id: 'twitter', name: 'Twitter / X', icon: 'twitter' },
  { id: 'linkedin', name: 'LinkedIn', icon: 'linkedin' },
  { id: 'youtube', name: 'YouTube', icon: 'youtube' },
  { id: 'tiktok', name: 'TikTok', icon: 'tiktok' },
  { id: 'pinterest', name: 'Pinterest', icon: 'pinterest' },
  { id: 'whatsapp', name: 'WhatsApp', icon: 'whatsapp' },
];

const COUNTRIES = [
  'US', 'IN', 'GB', 'CA', 'AU', 'DE', 'FR', 'BR', 'MX', 'JP',
  'CN', 'KR', 'SG', 'AE', 'ZA', 'NG', 'KE', 'ID', 'TH', 'VN',
];

const TIMEZONES = [
  'UTC', 'America/New_York', 'America/Los_Angeles', 'Europe/London',
  'Europe/Berlin', 'Asia/Kolkata', 'Asia/Shanghai', 'Asia/Tokyo',
  'Australia/Sydney', 'Asia/Dubai',
];

const USER_ROLES = ['user', 'admin', 'manager', 'editor', 'viewer'];
const BOOKING_STATUSES = ['pending', 'confirmed', 'cancelled', 'completed', 'no_show'];
const DEAL_STAGES = ['lead', 'qualified', 'proposal', 'negotiation', 'won', 'lost'];
const TASK_PRIORITIES = ['low', 'medium', 'high', 'urgent'];
const PAYMENT_STATUSES = ['pending', 'processing', 'completed', 'failed', 'refunded', 'cancelled'];
const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'AUD', 'CAD', 'JPY', 'BRL', 'MXN', 'SGD'];
const PAGE_STATUSES = ['draft', 'published', 'archived'];
const PHARMA_SCHEDULES = ['OTC', 'Schedule I', 'Schedule II', 'Schedule III', 'Schedule IV', 'Schedule V'];

const EVENT_TYPES = [
  'page_view', 'form_view', 'form_submit', 'booking_created', 'booking_cancelled',
  'payment_completed', 'lead_created', 'email_opened', 'email_clicked',
  'social_post_created', 'social_post_published',
];

const LANGUAGES = [
  'en', 'es', 'fr', 'de', 'hi', 'ja', 'ko', 'zh', 'pt', 'ar',
];

module.exports = {
  INDUSTRIES, SOCIAL_PLATFORMS, COUNTRIES, TIMEZONES,
  USER_ROLES, BOOKING_STATUSES, DEAL_STAGES, TASK_PRIORITIES,
  PAYMENT_STATUSES, CURRENCIES, PAGE_STATUSES, PHARMA_SCHEDULES,
  EVENT_TYPES, LANGUAGES,
};
