// ============================================================
//  BOOKME BACKEND — MASTER Industry Template Engine
// ============================================================
//  Provides 25+ complete industry configurations with landing
//  page sections, form fields, color schemes, compliance, and
//  India-specific features (multi-language, UPI, GST, WhatsApp).
//
//  Loaded by server.js via:
//    const tmpl = require('./patches/industry-templates.js');
//    db.exec(tmpl.schema); tmpl.seed(db);
//    tmpl.init(app, db, auth, audit, uuidv4);
// ============================================================

'use strict';

const { v4: uuidv4 } = require('uuid');

// ════════════════════════════════════════════════════════════════
//  DATABASE SCHEMA
// ════════════════════════════════════════════════════════════════
const schema = `
CREATE TABLE IF NOT EXISTS industry_templates (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  industry_key TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  color_scheme TEXT DEFAULT '{}',
  sections TEXT DEFAULT '[]',
  form_fields TEXT DEFAULT '[]',
  features TEXT DEFAULT '[]',
  compliance TEXT DEFAULT '[]',
  india_specific TEXT DEFAULT '{}',
  landing_content TEXT DEFAULT '{}',
  active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS landing_page_sections (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  industry_key TEXT,
  section_key TEXT NOT NULL,
  section_type TEXT NOT NULL,
  title TEXT DEFAULT '',
  subtitle TEXT DEFAULT '',
  content TEXT DEFAULT '{}',
  media_urls TEXT DEFAULT '[]',
  cta_buttons TEXT DEFAULT '[]',
  form_fields TEXT DEFAULT '[]',
  order_index INTEGER DEFAULT 0,
  visible INTEGER DEFAULT 1,
  styling TEXT DEFAULT '{}',
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS landing_page_forms (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  industry_key TEXT,
  form_key TEXT NOT NULL,
  form_name TEXT NOT NULL,
  form_type TEXT DEFAULT 'lead_capture',
  fields TEXT DEFAULT '[]',
  validation_rules TEXT DEFAULT '{}',
  auto_response TEXT DEFAULT '',
  notify_admin INTEGER DEFAULT 1,
  notification_channel TEXT DEFAULT 'email',
  webhook_url TEXT,
  active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS landing_page_ctas (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  industry_key TEXT,
  cta_key TEXT NOT NULL,
  cta_text TEXT NOT NULL,
  cta_action TEXT DEFAULT 'form_submit',
  cta_url TEXT,
  style TEXT DEFAULT 'primary',
  position TEXT DEFAULT 'hero',
  conditions TEXT DEFAULT '{}',
  analytics_label TEXT,
  active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS language_localizations (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  language_code TEXT NOT NULL,
  language_name TEXT NOT NULL,
  is_default INTEGER DEFAULT 0,
  translations TEXT DEFAULT '{}',
  active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS landing_page_analytics (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  industry_key TEXT,
  section_id TEXT,
  event_type TEXT NOT NULL,
  visitor_data TEXT DEFAULT '{}',
  ip_address TEXT,
  user_agent TEXT,
  referrer TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS landing_page_leads (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  industry_key TEXT,
  form_id TEXT,
  first_name TEXT,
  last_name TEXT,
  email TEXT,
  phone TEXT,
  company TEXT,
  designation TEXT,
  requirements TEXT DEFAULT '',
  source TEXT DEFAULT 'landing_page',
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  converted INTEGER DEFAULT 0,
  converted_at TEXT,
  notes TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_industry_templates_key ON industry_templates(industry_key);
CREATE INDEX IF NOT EXISTS idx_industry_templates_page ON industry_templates(page_id);
CREATE INDEX IF NOT EXISTS idx_lp_sections_page ON landing_page_sections(page_id);
CREATE INDEX IF NOT EXISTS idx_lp_sections_industry ON landing_page_sections(industry_key);
CREATE INDEX IF NOT EXISTS idx_lp_forms_page ON landing_page_forms(page_id);
CREATE INDEX IF NOT EXISTS idx_lp_ctas_page ON landing_page_ctas(page_id);
CREATE INDEX IF NOT EXISTS idx_lp_ctas_industry ON landing_page_ctas(industry_key);
CREATE INDEX IF NOT EXISTS idx_lang_page ON language_localizations(page_id);
CREATE INDEX IF NOT EXISTS idx_lp_analytics_page ON landing_page_analytics(page_id);
CREATE INDEX IF NOT EXISTS idx_lp_leads_page ON landing_page_leads(page_id);
CREATE INDEX IF NOT EXISTS idx_lp_leads_industry ON landing_page_leads(industry_key);
`;

// ════════════════════════════════════════════════════════════════
//  UNIVERSAL INDIA FEATURES
// ════════════════════════════════════════════════════════════════
const UNIVERSAL_INDIA = {
  multi_language: { en: true, hi: true, regional: [] },
  whatsapp_integration: true,
  upi_payment: true,
  gst_compliance: true,
  google_maps: true,
  mobile_first: true,
  speed_optimization: true,
  helpline_display: true,
  social_media_links: ['instagram', 'youtube', 'linkedin', 'x'],
  dark_mode: true
};

// ════════════════════════════════════════════════════════════════
//  HELPER: Build industry template record
// ════════════════════════════════════════════════════════════════
function t(key, name, description, colorScheme, sections, formFields, features, compliance, indiaOverrides, landingContent) {
  return {
    industry_key: key, name, description,
    color_scheme: JSON.stringify(colorScheme),
    sections: JSON.stringify(sections),
    form_fields: JSON.stringify(formFields),
    features: JSON.stringify(features),
    compliance: JSON.stringify(compliance),
    india_specific: JSON.stringify({ ...UNIVERSAL_INDIA, ...(indiaOverrides || {}) }),
    landing_content: JSON.stringify(landingContent || {}),
    active: 1
  };
}

// ════════════════════════════════════════════════════════════════
//  40 INDUSTRY CONFIGURATIONS
// ════════════════════════════════════════════════════════════════
const INDUSTRY_CONFIGS = [
  // 1. IT SERVICES
  t('it_services', 'IT Services & Digital Transformation', 'AI-driven digital transformation and technology solutions.',
    { primary:'#2563EB', secondary:'#1E40AF', accent:'#3B82F6', background:'#F8FAFC', text:'#1E293B', neutral:'#64748B' },
    [
      { section_key:'hero', section_type:'hero', title:'AI-Driven Digital Transformation', subtitle:'Accelerate growth with cutting-edge solutions', order_index:0, content:{ headline:'AI-Driven Digital Transformation', subheadline:'Accelerate growth', cta_text:'Get Started', cta_link:'#contact' }},
      { section_key:'services_grid', section_type:'features', title:'Our Services', subtitle:'End-to-end technology solutions', order_index:1, content:{ items:[
        {icon:'🤖',title:'AI & ML',description:'Custom ML models'},{icon:'☁️',title:'Cloud Migration',description:'AWS, Azure, GCP'},{icon:'🔒',title:'Cybersecurity',description:'Zero-trust security'},{icon:'📱',title:'App Development',description:'Web & mobile apps'}
      ]}},
      { section_key:'client_logos', section_type:'logo_carousel', title:'Trusted By', subtitle:'Leading enterprises worldwide', order_index:2, content:{}},
      { section_key:'case_studies', section_type:'case_studies', title:'Success Stories', order_index:3, content:{}},
      { section_key:'white_papers', section_type:'downloads', title:'Resources', order_index:4, content:{}},
      { section_key:'global_delivery', section_type:'content', title:'Global Delivery Model', subtitle:'24/7 support across time zones', order_index:5, content:{}},
      { section_key:'careers', section_type:'content', title:'Join Our Team', order_index:6, content:{ cta_text:'View Openings', cta_link:'#careers' }},
      { section_key:'footer', section_type:'footer', title:'', order_index:7, content:{}}
    ],
    ['first_name','last_name','email','company','service_interest','budget_range','message'],
    ['chat_widget','case_study_download','career_portal','client_logo_carousel'],
    ['SOC2','ISO27001','GDPR'], {}
  ),

  // 2. BANKING FINTECH
  t('banking_fintech', 'Banking & Fintech Solutions', 'Trust-first digital banking with secure financial services.',
    { primary:'#059669', secondary:'#047857', accent:'#34D399', background:'#F0FDF4', text:'#064E3B', neutral:'#6B7280' },
    [
      { section_key:'hero', section_type:'hero', title:'Secure Banking, Reimagined', subtitle:'Digital-first financial services you can trust', order_index:0, content:{ headline:'Secure Banking, Reimagined', subheadline:'Trust and transparency', cta_text:'Open Account', cta_link:'#account-opening' }},
      { section_key:'trust_badges', section_type:'badges', title:'Trusted & Regulated', order_index:1, content:{ badges:['RBI Approved','256-bit SSL','Encrypted']}},
      { section_key:'rate_comparison', section_type:'table', title:'Interest Rates', order_index:2, content:{}},
      { section_key:'emi_calculator', section_type:'calculator', title:'EMI Calculator', order_index:3, content:{}},
      { section_key:'account_opening', section_type:'form', title:'Open an Account', order_index:4, content:{}},
      { section_key:'testimonials', section_type:'testimonials', title:'Customer Stories', order_index:5, content:{}},
      { section_key:'live_chat', section_type:'chat', title:'Need Help?', order_index:6, content:{}},
      { section_key:'faq_accordion', section_type:'faq', title:'FAQ', order_index:7, content:{ items:[
        {question:'How do I open an account?',answer:'Click Open Account and complete KYC online.'},
        {question:'Is my money safe?',answer:'Yes, all deposits are insured up to INR 5 lakhs.'}
      ]}},
      { section_key:'app_download', section_type:'download_buttons', title:'Get the App', order_index:8, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:9, content:{}}
    ],
    ['first_name','last_name','phone','email','account_type','income_range','pan_number'],
    ['kyc_form','security_badges','emi_calculator','rate_tables','app_download_buttons','live_chat'],
    ['RBI Guidelines','KYC/AML','PCI-DSS','Data Protection'], { pan_required:true, aadhaar_required:true }
  ),

  // 3. HEALTHCARE PHARMA
  t('healthcare_pharma', 'Healthcare & Pharmaceuticals', 'Complete healthcare with doctor directory, appointments, and telemedicine.',
    { primary:'#0D9488', secondary:'#0F766E', accent:'#5EEAD4', background:'#F0FDFA', text:'#134E4A', neutral:'#6B7280' },
    [
      { section_key:'hero', section_type:'hero', title:'Your Health, Our Priority', subtitle:'Connect with top doctors and specialists', order_index:0, content:{ headline:'Your Health, Our Priority', subheadline:'Expert care near you', cta_text:'Book Appointment', cta_link:'#appointment' }},
      { section_key:'doctor_directory', section_type:'directory', title:'Find a Doctor', order_index:1, content:{}},
      { section_key:'appointment_booking', section_type:'booking', title:'Book Appointment', order_index:2, content:{}},
      { section_key:'emergency_contact', section_type:'banner', title:'Emergency?', order_index:3, content:{ text:'Call 108 or 102 for Emergency', cta_text:'Call Now', cta_link:'tel:108' }},
      { section_key:'trust_signals', section_type:'badges', title:'Accreditations', order_index:4, content:{ badges:['NABH Accredited','JCI Certified','ISO 9001']}},
      { section_key:'telemedicine', section_type:'content', title:'Online Consultations', order_index:5, content:{}},
      { section_key:'health_packages', section_type:'pricing', title:'Health Packages', order_index:6, content:{ plans:[
        {name:'Basic Checkup',price:999,currency:'INR',features:['CBC','Sugar','Thyroid'],highlighted:false},
        {name:'Comprehensive',price:2999,currency:'INR',features:['All Basic + CT Scan','Cardiac','Vitamin D'],highlighted:true},
        {name:'Executive',price:5999,currency:'INR',features:['Full Body MRI','Cancer Screening'],highlighted:false}
      ]}},
      { section_key:'testimonials', section_type:'testimonials', title:'Patient Reviews', order_index:7, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:8, content:{}}
    ],
    ['first_name','last_name','phone','email','specialty','preferred_date','symptoms','insurance_provider'],
    ['doctor_finder','booking_widget','emergency_banner','nabh_badges','telemedicine_link','health_packages','multilingual'],
    ['NABH','JCI','ISO 9001','CDSCO','HIPAA'], { doctor_directory:true, emergency_number:'108', telemedicine:true }
  ),

  // 4. MANUFACTURING
  t('manufacturing', 'Manufacturing & Industrial', 'Precision manufacturing with RFQ capabilities.',
    { primary:'#475569', secondary:'#334155', accent:'#F97316', background:'#F8FAFC', text:'#1E293B', neutral:'#94A3B8' },
    [
      { section_key:'hero', section_type:'hero', title:'Precision Manufacturing', subtitle:'ISO-certified quality since 1995', order_index:0, content:{ headline:'Precision Manufacturing', subheadline:'Quality parts for every industry', cta_text:'Request Quote', cta_link:'#rfq' }},
      { section_key:'product_catalog', section_type:'catalog', title:'Product Catalog', order_index:1, content:{}},
      { section_key:'spec_sheets', section_type:'downloads', title:'Technical Specifications', order_index:2, content:{}},
      { section_key:'b2b_inquiry', section_type:'form', title:'RFQ Form', order_index:3, content:{}},
      { section_key:'client_logos', section_type:'logo_carousel', title:'Our Clients', order_index:4, content:{}},
      { section_key:'sustainability', section_type:'content', title:'Sustainability', order_index:5, content:{}},
      { section_key:'factory_map', section_type:'map', title:'Our Facilities', order_index:6, content:{}},
      { section_key:'certifications', section_type:'badges', title:'Certifications', order_index:7, content:{ badges:['ISO 9001:2015','ISO 14001','CE Marked']}},
      { section_key:'footer', section_type:'footer', title:'', order_index:8, content:{}}
    ],
    ['first_name','last_name','email','phone','company','product_interest','rfq_details','quantity','delivery_timeline'],
    ['rfq_form','spec_downloads','sustainability_section','certification_badges','factory_map','career_portal'],
    ['ISO 9001','ISO 14001','OSHA','CE Marking','GST'], { rfq_form:true }
  ),

  // 5. RENEWABLE ENERGY
  t('renewable_energy', 'Renewable Energy Solutions', 'Solar, wind, and green energy with ROI calculator.',
    { primary:'#16A34A', secondary:'#15803D', accent:'#FACC15', background:'#F0FDF4', text:'#14532D', neutral:'#6B7280' },
    [
      { section_key:'hero', section_type:'hero', title:'Power Your Future with Clean Energy', subtitle:'Reduce bills by up to 90% with solar', order_index:0, content:{ headline:'Power Your Future with Clean Energy', subheadline:'Solar, wind & hybrid solutions', cta_text:'Get Free Assessment', cta_link:'#assessment' }},
      { section_key:'roi_calculator', section_type:'calculator', title:'ROI Calculator', order_index:1, content:{}},
      { section_key:'project_gallery', section_type:'gallery', title:'Our Projects', order_index:2, content:{}},
      { section_key:'subsidy_info', section_type:'content', title:'Government Subsidies', order_index:3, content:{}},
      { section_key:'impact_metrics', section_type:'counters', title:'Our Impact', order_index:4, content:{ items:[
        {label:'CO2 Saved',value:'50,000',suffix:' tons'},{label:'Homes Powered',value:'12,000',suffix:'+'},{label:'MW Installed',value:'85',suffix:' MW'}
      ]}},
      { section_key:'product_tiers', section_type:'pricing', title:'Solar Solutions', order_index:5, content:{ plans:[
        {name:'1kW Home',price:75000,currency:'INR',features:['1kW Panel','Inverter','Installation'],highlighted:false},
        {name:'3kW Family',price:195000,currency:'INR',features:['3kW System','Net Metering','Battery Ready'],highlighted:true},
        {name:'5kW Premium',price:295000,currency:'INR',features:['5kW System','Battery','Smart Monitor'],highlighted:false}
      ]}},
      { section_key:'site_assessment_form', section_type:'form', title:'Free Site Assessment', order_index:6, content:{}},
      { section_key:'certifications', section_type:'badges', title:'Certifications', order_index:7, content:{ badges:['MNRE Approved','BIS Certified','IREDA Member']}},
      { section_key:'footer', section_type:'footer', title:'', order_index:8, content:{}}
    ],
    ['first_name','last_name','phone','email','location','property_type','roof_area','monthly_bill'],
    ['roi_calculator','subsidy_database','co2_tracker','product_comparison','site_assessment_form','mnre_badges'],
    ['MNRE Guidelines','BIS Standards','CE Marking'], { subsidy_info:true, mnre_badges:true }
  ),

  // 6. ECOMMERCE RETAIL
  t('ecommerce_retail', 'E-Commerce & Retail', 'Modern e-commerce with deals, products, and express delivery.',
    { primary:'#EA580C', secondary:'#C2410C', accent:'#FB923C', background:'#FFF7ED', text:'#431407', neutral:'#78716C' },
    [
      { section_key:'flash_sale_countdown', section_type:'countdown', title:'Flash Sale', order_index:0, content:{}},
      { section_key:'mega_menu', section_type:'navigation', title:'Categories', order_index:1, content:{}},
      { section_key:'search_bar', section_type:'search', title:'Search Products', order_index:2, content:{}},
      { section_key:'deals_banner', section_type:'banner', title:"Today's Deals", order_index:3, content:{}},
      { section_key:'product_grid', section_type:'product_grid', title:'Featured Products', order_index:4, content:{}},
      { section_key:'newsletter', section_type:'form', title:'Stay Updated', order_index:5, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:6, content:{}}
    ],
    ['email','first_name','phone'],
    ['countdown_timer','category_filter','search_autocomplete','rating_stars','express_delivery_badges','wishlist_cart','personalized_recommendations','upi_payment'],
    ['Consumer Protection','GST Compliance','PCI-DSS'], { flash_sales:true, upi_payment:true }
  ),

  // 7. REAL ESTATE
  t('real_estate', 'Real Estate & Property', 'Premium real estate with virtual tours, RERA, and EMI calculator.',
    { primary:'#1E3A5F', secondary:'#172554', accent:'#D4A843', background:'#F8FAFC', text:'#0F172A', neutral:'#64748B' },
    [
      { section_key:'photo_gallery', section_type:'gallery', title:'Property Gallery', order_index:0, content:{}},
      { section_key:'virtual_tour', section_type:'video', title:'Virtual Tour', order_index:1, content:{}},
      { section_key:'location_map', section_type:'map', title:'Location', order_index:2, content:{}},
      { section_key:'price_list', section_type:'pricing', title:'Price List', order_index:3, content:{ plans:[
        {name:'1BHK',price:4500000,currency:'INR',features:['600 sq.ft','1 Bath','Parking'],highlighted:false},
        {name:'2BHK',price:7500000,currency:'INR',features:['950 sq.ft','2 Bath','Parking + Storeroom'],highlighted:true},
        {name:'3BHK',price:12000000,currency:'INR',features:['1400 sq.ft','3 Bath','Terrace'],highlighted:false}
      ]}},
      { section_key:'floor_plans', section_type:'content', title:'Floor Plans', order_index:4, content:{}},
      { section_key:'project_tracker', section_type:'content', title:'Construction Progress', order_index:5, content:{}},
      { section_key:'rera_display', section_type:'badges', title:'RERA Compliance', order_index:6, content:{ badges:['RERA Approved','Builder License']}},
      { section_key:'site_visit_form', section_type:'form', title:'Schedule Site Visit', order_index:7, content:{}},
      { section_key:'testimonials', section_type:'testimonials', title:'Homeowner Stories', order_index:8, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:9, content:{}}
    ],
    ['first_name','last_name','phone','email','project_interest','budget','preferred_location','property_type'],
    ['virtual_tour','interactive_map','emi_calculator','project_status_tracker','rera_display','brochure_download','site_visit_booking','possession_testimonials'],
    ['RERA','GST','Income Tax Act','Consumer Protection'], { rera_display:true, emi_calculator:true }
  ),

  // 8. EDUCATION EDTECH
  t('education_edtech', 'Education & EdTech', 'Online courses and certifications with live classes.',
    { primary:'#7C3AED', secondary:'#6D28D9', accent:'#A78BFA', background:'#FAF5FF', text:'#3B0764', neutral:'#6B7280' },
    [
      { section_key:'hero', section_type:'hero', title:'Learn Without Limits', subtitle:'Join 50,000+ learners worldwide', order_index:0, content:{ headline:'Learn Without Limits', subheadline:'Expert-led courses', cta_text:'Explore Courses', cta_link:'#courses' }},
      { section_key:'course_catalog', section_type:'catalog', title:'Course Catalog', order_index:1, content:{}},
      { section_key:'demo_cta', section_type:'banner', title:'Free Trial Class', order_index:2, content:{ text:'Try a free live class', cta_text:'Book Free Demo', cta_link:'#demo' }},
      { section_key:'instructor_profiles', section_type:'team', title:'Our Instructors', order_index:3, content:{}},
      { section_key:'success_stories', section_type:'testimonials', title:'Success Stories', order_index:4, content:{}},
      { section_key:'fee_structure', section_type:'pricing', title:'Fee Structure', order_index:5, content:{ plans:[
        {name:'Self Paced',price:1999,currency:'INR',features:['Course Videos','Quizzes','Certificate'],highlighted:false},
        {name:'Live Class',price:4999,currency:'INR',features:['Live Sessions','Doubt Clearing','Projects'],highlighted:true},
        {name:'Mentorship',price:9999,currency:'INR',features:['1-on-1 Mentoring','Job Prep','Internship'],highlighted:false}
      ]}},
      { section_key:'live_chat', section_type:'chat', title:'Talk to a Counselor', order_index:6, content:{}},
      { section_key:'certifications', section_type:'badges', title:'Accreditations', order_index:7, content:{ badges:['UGC Recognized','ISO 9001','NAAC A+']}},
      { section_key:'footer', section_type:'footer', title:'', order_index:8, content:{}}
    ],
    ['first_name','last_name','email','phone','course_interest','qualification','experience','referral_source'],
    ['course_filter','free_trial','instructor_profiles','placement_stats','scholarship_info','live_counseling_chat','accreditation_logos'],
    ['UGC','AICTE','NAAC','ISO 9001'], { course_filter:true, free_trial:true }
  ),

  // 9. PHARMA LIFE SCIENCES
  t('pharma_life_sciences', 'Pharma & Life Sciences', 'Pharmaceutical products with regulatory compliance.',
    { primary:'#0891B2', secondary:'#0E7490', accent:'#67E8F9', background:'#ECFEFF', text:'#164E63', neutral:'#6B7280' },
    [
      { section_key:'hero', section_type:'hero', title:'Advancing Healthcare Worldwide', subtitle:'Quality pharmaceuticals backed by R&D', order_index:0, content:{ headline:'Advancing Healthcare Worldwide', subheadline:'WHO-GMP and FDA-approved', cta_text:'Explore Products', cta_link:'#products' }},
      { section_key:'product_portfolio', section_type:'catalog', title:'Product Portfolio', order_index:1, content:{}},
      { section_key:'sds_download', section_type:'downloads', title:'SDS & Documents', order_index:2, content:{}},
      { section_key:'compliance_badges', section_type:'badges', title:'Regulatory Compliance', order_index:3, content:{ badges:['FDA','WHO-GMP','CDSCO','EU-GMP']}},
      { section_key:'investor_relations', section_type:'content', title:'Investor Relations', order_index:4, content:{}},
      { section_key:'distribution_map', section_type:'map', title:'Global Distribution', order_index:5, content:{}},
      { section_key:'careers_research', section_type:'content', title:'Careers in R&D', order_index:6, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:7, content:{}}
    ],
    ['first_name','last_name','email','company','country','product_interest','regulatory_region'],
    ['therapeutic_categories','sds_library','fda_who_gmp_cdsco_badges','financial_reports','global_map','research_careers','investor_portal'],
    ['FDA','WHO-GMP','CDSCO','EU-GMP','ISO 13485'], { sds_download:true }
  ),

  // 10. AGRICULTURE AGRITECH
  t('agriculture_agritech', 'Agriculture & Agritech', 'Smart farming with market prices and weather forecasts.',
    { primary:'#65A30D', secondary:'#4D7C0F', accent:'#A3E635', background:'#F7FEE7', text:'#1A2E05', neutral:'#6B7280' },
    [
      { section_key:'hero', section_type:'hero', title:'Smart Farming for Better Yields', subtitle:'Technology-powered agriculture', order_index:0, content:{ headline:'Smart Farming for Better Yields', subheadline:'Connect with agri-experts', cta_text:'Get Advisory', cta_link:'#advisory' }},
      { section_key:'crop_advisory', section_type:'content', title:'Crop Advisory', order_index:1, content:{}},
      { section_key:'market_prices', section_type:'table', title:'Mandi Prices Today', order_index:2, content:{}},
      { section_key:'weather_forecast', section_type:'content', title:'Weather Forecast', order_index:3, content:{}},
      { section_key:'equipment_listings', section_type:'catalog', title:'Farm Equipment', order_index:4, content:{}},
      { section_key:'farmer_stories', section_type:'testimonials', title:'Farmer Success Stories', order_index:5, content:{}},
      { section_key:'govt_schemes', section_type:'content', title:'Government Schemes', order_index:6, content:{}},
      { section_key:'helpline', section_type:'banner', title:'Kisan Helpline', order_index:7, content:{ text:'Call 1800-180-1551 for free agri advice', cta_text:'Call Now', cta_link:'tel:18001801551' }},
      { section_key:'footer', section_type:'footer', title:'', order_index:8, content:{}}
    ],
    ['first_name','last_name','phone','email','location','crop_type','farm_size','primary_language'],
    ['crop_calendar','mandi_prices','weather_api','equipment_rental_buy','multilingual_stories','scheme_database','helpline_prominent'],
    ['Agricultural Regulations','Pesticide Board','GST'], { mandi_prices:true, helpline:'1800-180-1551' }
  ),

  // 11. LOGISTICS SUPPLY
  t('logistics_supply', 'Logistics & Supply Chain', 'End-to-end logistics with live tracking and rate calculator.',
    { primary:'#2563EB', secondary:'#1D4ED8', accent:'#EF4444', background:'#EFF6FF', text:'#1E3A8A', neutral:'#64748B' },
    [
      { section_key:'hero', section_type:'hero', title:'Logistics Made Simple', subtitle:'Pan-India delivery with real-time tracking', order_index:0, content:{ headline:'Logistics Made Simple', subheadline:'Fast, reliable, affordable', cta_text:'Book Shipment', cta_link:'#book' }},
      { section_key:'tracking_widget', section_type:'tracking', title:'Track Shipment', order_index:1, content:{}},
      { section_key:'coverage_map', section_type:'map', title:'Our Network', order_index:2, content:{}},
      { section_key:'pricing_calculator', section_type:'calculator', title:'Rate Calculator', order_index:3, content:{}},
      { section_key:'integration_buttons', section_type:'content', title:'Integrations', order_index:4, content:{}},
      { section_key:'sla_guarantee', section_type:'content', title:'SLA Guarantee', order_index:5, content:{}},
      { section_key:'b2b_onboarding', section_type:'form', title:'B2B Registration', order_index:6, content:{}},
      { section_key:'client_logos', section_type:'logo_carousel', title:'Trusted By', order_index:7, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:8, content:{}}
    ],
    ['first_name','last_name','company','email','phone','pickup_city','delivery_city','weight','service_type'],
    ['live_tracking','pincode_checker','rate_calculator','api_integrations','sla_display','b2b_registration','client_logos'],
    ['GST','ISO 28000','DPIIT'], { live_tracking:true, pincode_checker:true }
  ),

  // 12. HOSPITALITY HOTELS
  t('hospitality_hotels', 'Hospitality & Hotels', 'Luxury hotel booking with immersive experiences.',
    { primary:'#B8860B', secondary:'#92702A', accent:'#F5E6CA', background:'#FFFBEB', text:'#451A03', neutral:'#78716C' },
    [
      { section_key:'photo_gallery', section_type:'gallery', title:'Gallery', order_index:0, content:{}},
      { section_key:'room_comparison', section_type:'pricing', title:'Rooms & Suites', order_index:1, content:{ plans:[
        {name:'Deluxe Room',price:4500,currency:'INR',features:['King Bed','City View','Free WiFi'],highlighted:false},
        {name:'Premium Suite',price:8500,currency:'INR',features:['Living Area','Pool Access','Breakfast'],highlighted:true},
        {name:'Presidential',price:25000,currency:'INR',features:['Private Terrace','Butler','All Meals'],highlighted:false}
      ]}},
      { section_key:'availability_calendar', section_type:'calendar', title:'Check Availability', order_index:2, content:{}},
      { section_key:'booking_engine', section_type:'booking', title:'Book Now', order_index:3, content:{}},
      { section_key:'virtual_tour', section_type:'video', title:'Virtual Tour', order_index:4, content:{}},
      { section_key:'reviews', section_type:'testimonials', title:'Guest Reviews', order_index:5, content:{}},
      { section_key:'location_map', section_type:'map', title:'Location', order_index:6, content:{}},
      { section_key:'special_offers', section_type:'banner', title:'Special Offers', order_index:7, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:8, content:{}}
    ],
    ['first_name','last_name','email','phone','check_in','check_out','guests','room_type','special_requests'],
    ['immersive_hero','room_table','real_time_booking','360_tour','review_carousel','special_packages','multi_currency'],
    ['GST','Fire Safety','Tourism License'], { availability_calendar:true, booking_engine:true }
  ),

  // 13. TOURISM TRAVEL
  t('tourism_travel', 'Tourism & Travel', 'Travel packages and booking engine.',
    { primary:'#0369A1', secondary:'#075985', accent:'#F97316', background:'#F0F9FF', text:'#082F49', neutral:'#6B7280' },
    [
      { section_key:'destination_carousel', section_type:'carousel', title:'Popular Destinations', order_index:0, content:{}},
      { section_key:'itinerary_planner', section_type:'content', title:'Plan Your Trip', order_index:1, content:{}},
      { section_key:'package_comparison', section_type:'pricing', title:'Travel Packages', order_index:2, content:{ plans:[
        {name:'Budget',price:9999,currency:'INR',features:['3 Nights','Budget Hotel','Breakfast'],highlighted:false},
        {name:'Standard',price:24999,currency:'INR',features:['5 Nights','3-Star','All Meals'],highlighted:true},
        {name:'Luxury',price:59999,currency:'INR',features:['7 Nights','5-Star','Private Guide'],highlighted:false}
      ]}},
      { section_key:'bundle_deals', section_type:'banner', title:'Bundle Deals', order_index:3, content:{}},
      { section_key:'travel_stories', section_type:'testimonials', title:'Travel Stories', order_index:4, content:{}},
      { section_key:'visa_advisory', section_type:'content', title:'Visa Assistance', order_index:5, content:{}},
      { section_key:'travel_insurance', section_type:'content', title:'Travel Insurance', order_index:6, content:{}},
      { section_key:'seasonal_pages', section_type:'content', title:'Seasonal Specials', order_index:7, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:8, content:{}}
    ],
    ['first_name','last_name','email','phone','destination','travel_dates','travelers','budget','passport_number'],
    ['destination_carousel','trip_builder','package_compare','flight_hotel_cab','travel_stories','visa_info','insurance_cta','festival_pages'],
    ['Tourism License','GST','IATA (if applicable)'], { visa_advisory:true }
  ),

  // 14. MEDIA ENTERTAINMENT
  t('media_entertainment', 'Media & Entertainment', 'Streaming platform with content previews and subscription tiers.',
    { primary:'#18181B', secondary:'#27272A', accent:'#A855F7', background:'#09090B', text:'#FAFAFA', neutral:'#A1A1AA' },
    [
      { section_key:'cinematic_hero', section_type:'hero', title:'Unlimited Entertainment', subtitle:'Movies, shows, and live TV', order_index:0, content:{ headline:'Unlimited Entertainment', subheadline:'Stream thousands of titles', cta_text:'Start Free Trial', cta_link:'#subscribe' }},
      { section_key:'content_preview', section_type:'content_grid', title:'Trending Now', order_index:1, content:{}},
      { section_key:'subscription_tiers', section_type:'pricing', title:'Choose Your Plan', order_index:2, content:{ plans:[
        {name:'Mobile',price:149,currency:'INR',period:'/mo',features:['Mobile Only','720p','1 Device'],highlighted:false},
        {name:'Premium',price:499,currency:'INR',period:'/mo',features:['All Devices','4K+HDR','4 Screens'],highlighted:true},
        {name:'Annual',price:4999,currency:'INR',period:'/yr',features:['Everything','No Ads','Download'],highlighted:false}
      ]}},
      { section_key:'watchlist_cta', section_type:'banner', title:'Continue Watching', order_index:3, content:{}},
      { section_key:'live_tv_grid', section_type:'content_grid', title:'Live TV Channels', order_index:4, content:{}},
      { section_key:'social_share', section_type:'content', title:'Share & Connect', order_index:5, content:{}},
      { section_key:'device_compat', section_type:'content', title:'Watch Anywhere', order_index:6, content:{}},
      { section_key:'regional_content', section_type:'content', title:'Regional Content', order_index:7, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:8, content:{}}
    ],
    ['first_name','last_name','email','phone','content_preference'],
    ['video_autoplay','content_grid','tier_comparison','continue_watching','live_schedule','share_buttons','device_list','regional_language'],
    ['Content Regulations','GST','Copyright Law'], { regional_language:true, dark_mode:true }
  ),

  // 15. D2C BRANDS
  t('d2c_brands', 'D2C Brands', 'Direct-to-consumer with lifestyle imagery and subscriptions.',
    { primary:'#EC4899', secondary:'#DB2777', accent:'#F472B6', background:'#FDF2F8', text:'#831843', neutral:'#6B7280' },
    [
      { section_key:'product_hero', section_type:'hero', title:'Beauty, Reimagined', subtitle:'Clean ingredients. Conscious choices.', order_index:0, content:{ headline:'Beauty, Reimagined', subheadline:'Clean ingredients', cta_text:'Shop Now', cta_link:'#shop' }},
      { section_key:'founder_story', section_type:'content', title:'Our Story', order_index:1, content:{}},
      { section_key:'ingredient_panel', section_type:'content', title:'Ingredients', order_index:2, content:{}},
      { section_key:'review_snippets', section_type:'testimonials', title:'Verified Reviews', order_index:3, content:{}},
      { section_key:'bundle_offers', section_type:'pricing', title:'Bundle & Save', order_index:4, content:{ plans:[
        {name:'Starter',price:899,currency:'INR',features:['Cleanser','Moisturizer'],highlighted:false},
        {name:'Complete Set',price:2499,currency:'INR',features:['Full Routine','Free Shipping','15% Off'],highlighted:true}
      ]}},
      { section_key:'ugc_gallery', section_type:'gallery', title:'Community', order_index:5, content:{}},
      { section_key:'subscription_cta', section_type:'banner', title:'Subscribe & Save 20%', order_index:6, content:{ cta_text:'Subscribe Now', cta_link:'#subscribe' }},
      { section_key:'return_policy', section_type:'content', title:'Easy Returns', order_index:7, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:8, content:{}}
    ],
    ['first_name','last_name','email','phone','product_interest','size_preference','skin_type'],
    ['lifestyle_imagery','transparency_panel','verified_reviews','bundle_deals','vegan_cruelty_free_badges','instagram_ugc','subscription','easy_returns'],
    ['FSSAI','BIS','GST'], { upi_payment:true, cod_returns:true }
  ),

  // 16. SAAS CLOUD
  t('saas_cloud', 'SaaS & Cloud Platforms', 'Cloud SaaS with demos, INR pricing, and integrations.',
    { primary:'#7C3AED', secondary:'#6D28D9', accent:'#818CF8', background:'#FAF5FF', text:'#2E1065', neutral:'#6B7280' },
    [
      { section_key:'product_demo', section_type:'video', title:'See It In Action', order_index:0, content:{}},
      { section_key:'interactive_tour', section_type:'content', title:'Interactive Tour', order_index:1, content:{}},
      { section_key:'pricing_inr', section_type:'pricing', title:'Simple Pricing', order_index:2, content:{ plans:[
        {name:'Starter',price:999,currency:'INR',period:'/mo',features:['5 Users','10GB Storage','Email Support'],highlighted:false},
        {name:'Business',price:2999,currency:'INR',period:'/mo',features:['25 Users','100GB','Priority Support','API'],highlighted:true},
        {name:'Enterprise',price:9999,currency:'INR',period:'/mo',features:['Unlimited','1TB','24/7 Support','SLA'],highlighted:false}
      ]}},
      { section_key:'integration_marketplace', section_type:'content', title:'Integrations', order_index:3, content:{}},
      { section_key:'success_metrics', section_type:'counters', title:'Trusted Numbers', order_index:4, content:{ items:[
        {label:'Customers',value:'10,000',suffix:'+'},{label:'Uptime',value:'99.9',suffix:'%'},{label:'Support',value:'24/7',suffix:''}
      ]}},
      { section_key:'developer_docs', section_type:'content', title:'Developer API', order_index:5, content:{}},
      { section_key:'security_badges', section_type:'badges', title:'Security & Compliance', order_index:6, content:{ badges:['SOC 2','ISO 27001','GDPR']}},
      { section_key:'data_center_map', section_type:'map', title:'Data Centers', order_index:7, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:8, content:{}}
    ],
    ['first_name','last_name','email','work_email','company','team_size','use_case','phone'],
    ['demo_video','free_trial','inr_pricing','integrations','roi_metrics','dev_docs','soc2_iso_badges','mumbai_dc'],
    ['SOC2','ISO 27001','GDPR','GST'], { inr_pricing:true, free_trial:true }
  ),

  // 17. CYBERSECURITY
  t('cybersecurity', 'Cybersecurity Solutions', 'Enterprise security with threat monitoring.',
    { primary:'#991B1B', secondary:'#7F1D1D', accent:'#F87171', background:'#0F0F0F', text:'#FAFAFA', neutral:'#A1A1AA' },
    [
      { section_key:'threat_dashboard', section_type:'content', title:'Live Threat Dashboard', order_index:0, content:{}},
      { section_key:'security_audit_cta', section_type:'form', title:'Free Security Audit', order_index:1, content:{}},
      { section_key:'compliance_badges', section_type:'badges', title:'Compliance', order_index:2, content:{ badges:['ISO 27001','SOC 2','CERT-In','DPDP']}},
      { section_key:'product_matrix', section_type:'content', title:'Security Products', order_index:3, content:{}},
      { section_key:'breach_prevention_cases', section_type:'case_studies', title:'Case Studies', order_index:4, content:{}},
      { section_key:'webinar_download', section_type:'form', title:'Webinar: Security in 2025', order_index:5, content:{}},
      { section_key:'incident_hotline', section_type:'banner', title:'Security Incident Hotline', order_index:6, content:{ cta_text:'Report Incident', cta_link:'tel:18001234567' }},
      { section_key:'partner_ecosystem', section_type:'logo_carousel', title:'Partner Ecosystem', order_index:7, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:8, content:{}}
    ],
    ['first_name','last_name','email','company','industry','security_concern','current_solution','team_size'],
    ['threat_map','free_scan','cert_in_iso_badges','product_compare','case_studies','webinar_signup','hotline','mssp_partners'],
    ['ISO 27001','SOC 2','CERT-In','DPDP Act','PCI-DSS'], { incident_hotline:true, dark_mode:true }
  ),

  // 18. AUTOMOTIVE
  t('automotive', 'Automotive & EVs', 'Vehicle showroom with configurator and test drive booking.',
    { primary:'#DC2626', secondary:'#991B1B', accent:'#1A1A1A', background:'#FAFAFA', text:'#171717', neutral:'#737373' },
    [
      { section_key:'vehicle_configurator', section_type:'content', title:'Configure Your Vehicle', order_index:0, content:{}},
      { section_key:'emi_calculator', section_type:'calculator', title:'EMI Calculator', order_index:1, content:{}},
      { section_key:'virtual_showroom', section_type:'video', title:'Virtual Showroom', order_index:2, content:{}},
      { section_key:'dealership_finder', section_type:'map', title:'Find a Dealership', order_index:3, content:{}},
      { section_key:'test_drive_booking', section_type:'booking', title:'Book Test Drive', order_index:4, content:{}},
      { section_key:'safety_ratings', section_type:'content', title:'Safety Ratings', order_index:5, content:{}},
      { section_key:'ev_features', section_type:'content', title:'EV Features', order_index:6, content:{}},
      { section_key:'owner_reviews', section_type:'testimonials', title:'Owner Reviews', order_index:7, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:8, content:{}}
    ],
    ['first_name','last_name','phone','email','vehicle_interest','city','preferred_date'],
    ['3d_configurator','finance_calc','360_showroom','dealer_locator','test_drive_home_delivery','bharat_ncap','charging_locator','reviews'],
    ['Bharat NCAP','GST','ARAI Certification'], { emi_calculator:true, test_drive_booking:true }
  ),

  // 19. TEXTILES FASHION
  t('textiles_fashion', 'Textiles & Fashion', 'Fashion brand with lookbook and virtual try-on.',
    { primary:'#059669', secondary:'#047857', accent:'#D97706', background:'#FDFBF7', text:'#1C1917', neutral:'#78716C' },
    [
      { section_key:'lookbook_gallery', section_type:'gallery', title:'Lookbook', order_index:0, content:{}},
      { section_key:'size_guide', section_type:'content', title:'Size Guide', order_index:1, content:{}},
      { section_key:'virtual_tryon', section_type:'video', title:'Virtual Try-On', order_index:2, content:{}},
      { section_key:'fabric_tags', section_type:'content', title:'Fabric & Care', order_index:3, content:{}},
      { section_key:'store_locator', section_type:'map', title:'Store Locator', order_index:4, content:{}},
      { section_key:'customization', section_type:'content', title:'Customization', order_index:5, content:{}},
      { section_key:'festive_collections', section_type:'carousel', title:'Festive Collections', order_index:6, content:{}},
      { section_key:'exchange_info', section_type:'content', title:'Exchange & Returns', order_index:7, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:8, content:{}}
    ],
    ['first_name','last_name','email','phone','product_interest','size','city','occasion'],
    ['lookbook','size_guide','ar_mirror','sustainability_tags','store_finder','monogram_embroidery','festival_pages','cod_returns'],
    ['GST','BIS Textile Standards','Consumer Protection'], { festive_collections:true, cod_returns:true }
  ),

  // 20. GEMS JEWELRY
  t('gems_jewelry', 'Gems & Jewelry', 'Premium jewelry with hallmark certification.',
    { primary:'#B8860B', secondary:'#92400E', accent:'#FDE68A', background:'#FFFBEB', text:'#451A03', neutral:'#78716C' },
    [
      { section_key:'product_gallery', section_type:'gallery', title:'Collection', order_index:0, content:{}},
      { section_key:'hallmark_display', section_type:'badges', title:'BIS Hallmark Certified', order_index:1, content:{ badges:['BIS Hallmark','IGI Certified','GIA Certified']}},
      { section_key:'gold_ticker', section_type:'ticker', title:"Today's Gold Rate", order_index:2, content:{ price:6250, unit:'INR/gram' }},
      { section_key:'ring_guide', section_type:'content', title:'Ring Size Guide', order_index:3, content:{}},
      { section_key:'store_finder', section_type:'map', title:'Find a Store', order_index:4, content:{}},
      { section_key:'certification_display', section_type:'content', title:'Certifications', order_index:5, content:{}},
      { section_key:'festive_launches', section_type:'carousel', title:'Festive Launches', order_index:6, content:{}},
      { section_key:'emi_calculator', section_type:'calculator', title:'Jewelry EMI', order_index:7, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:8, content:{}}
    ],
    ['first_name','last_name','email','phone','product_interest','occasion','budget','preferred_metal'],
    ['360_zoom','bis_hallmark','live_gold_rate','ring_size_guide','appointment_booking','igi_gia_certs','countdown_launches','emi'],
    ['BIS Hallmark','IGI','GIA','GST'], { hallmark_display:true, live_gold_rate:true }
  ),

  // 21. FOOD BEVERAGE
  t('food_beverage', 'Food & Beverage', 'Restaurant chains with ordering, franchise, and nutrition.',
    { primary:'#DC2626', secondary:'#B91C1C', accent:'#FBBF24', background:'#FFFBEB', text:'#1C1917', neutral:'#78716C' },
    [
      { section_key:'menu_nutrition', section_type:'menu', title:'Menu & Nutrition', order_index:0, content:{}},
      { section_key:'store_locator', section_type:'map', title:'Find a Store', order_index:1, content:{}},
      { section_key:'online_ordering', section_type:'content', title:'Order Online', order_index:2, content:{}},
      { section_key:'franchise_form', section_type:'form', title:'Franchise Enquiry', order_index:3, content:{}},
      { section_key:'bulk_catalog', section_type:'catalog', title:'Bulk Orders', order_index:4, content:{}},
      { section_key:'sustainability', section_type:'content', title:'Sustainability', order_index:5, content:{}},
      { section_key:'recipe_hub', section_type:'content', title:'Recipes', order_index:6, content:{}},
      { section_key:'csr_initiatives', section_type:'content', title:'CSR Initiatives', order_index:7, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:8, content:{}}
    ],
    ['first_name','last_name','email','phone','city','franchise_interest','product_interest','investment_range'],
    ['nutrition_info','restaurant_finder','swiggy_zomato','franchise_enquiry','retail_bulk','sourcing_story','recipes','csr'],
    ['FSSAI','GST','HACCP'], { online_ordering:true, franchise_form:true }
  ),

  // 22. CONSULTING PROFESSIONAL
  t('consulting_professional', 'Consulting & Professional Services', 'Management consulting with thought leadership.',
    { primary:'#1E3A5F', secondary:'#172554', accent:'#3B82F6', background:'#F8FAFC', text:'#0F172A', neutral:'#64748B' },
    [
      { section_key:'thought_leadership', section_type:'content', title:'Insights & Research', order_index:0, content:{}},
      { section_key:'practice_areas', section_type:'features', title:'Practice Areas', order_index:1, content:{ items:[
        {icon:'📊',title:'Strategy',description:'Data-driven planning'},{icon:'🚀',title:'Growth',description:'Accelerate revenue'},{icon:'🔄',title:'Operations',description:'Optimize processes'},{icon:'💡',title:'Innovation',description:'Digital transformation'}
      ]}},
      { section_key:'team_profiles', section_type:'team', title:'Our Team', order_index:2, content:{}},
      { section_key:'case_studies', section_type:'case_studies', title:'Case Studies', order_index:3, content:{}},
      { section_key:'event_forms', section_type:'form', title:'Register for Webinar', order_index:4, content:{}},
      { section_key:'job_portal', section_type:'content', title:'Careers', order_index:5, content:{}},
      { section_key:'office_locator', section_type:'map', title:'Our Offices', order_index:6, content:{}},
      { section_key:'newsletter', section_type:'form', title:'Newsletter', order_index:7, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:8, content:{}}
    ],
    ['first_name','last_name','email','company','industry','inquiry_type','budget_range','timeline','phone'],
    ['whitepapers_reports','practice_breakdown','linkedin_integration','case_library','webinar_forms','culture_content','multi_city','newsletter'],
    ['GDPR','Professional Indemnity','ISO 9001'], { whitepapers:true, webinars:true }
  ),

  // 23. SPORTS FITNESS
  t('sports_fitness', 'Sports & Fitness', 'Gyms and fitness studios with class schedules.',
    { primary:'#EA580C', secondary:'#C2410C', accent:'#22C55E', background:'#FFFBEB', text:'#1C1917', neutral:'#78716C' },
    [
      { section_key:'class_schedule', section_type:'table', title:'Class Schedule', order_index:0, content:{}},
      { section_key:'gym_locator', section_type:'map', title:'Find a Gym', order_index:1, content:{}},
      { section_key:'membership_tiers', section_type:'pricing', title:'Membership Plans', order_index:2, content:{ plans:[
        {name:'Day Pass',price:499,currency:'INR',features:['Single Day','All Facilities'],highlighted:false},
        {name:'Monthly',price:1999,currency:'INR',features:['Unlimited','Group Classes','Locker'],highlighted:true},
        {name:'Annual',price:19999,currency:'INR',features:['12 Months','PT Sessions','Nutrition Plan'],highlighted:false}
      ]}},
      { section_key:'trainer_profiles', section_type:'team', title:'Certified Trainers', order_index:3, content:{}},
      { section_key:'transformation_stories', section_type:'testimonials', title:'Transformations', order_index:4, content:{}},
      { section_key:'trial_booking', section_type:'booking', title:'Book Free Trial', order_index:5, content:{}},
      { section_key:'wearable_integration', section_type:'content', title:'Wearable Integration', order_index:6, content:{}},
      { section_key:'community_events', section_type:'content', title:'Events & Challenges', order_index:7, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:8, content:{}}
    ],
    ['first_name','last_name','email','phone','fitness_goal','preferred_location','membership_interest','health_conditions'],
    ['real_time_schedule','locator','tier_compare','certified_trainers','before_after','free_trial','fitbit_apple_watch','marathons'],
    ['GST','Safety Standards'], { class_schedule:true, wearable_integration:true }
  ),

  // 24. GOVERNMENT DIGITAL
  t('government_digital', 'Government Digital Services', 'Citizen services with tracking and multi-language.',
    { primary:'#FF9933', secondary:'#138808', accent:'#000080', background:'#FFFFFF', text:'#1A1A1A', neutral:'#6B7280' },
    [
      { section_key:'service_flow', section_type:'content', title:'How to Apply', order_index:0, content:{ steps:['Fill Application','Upload Documents','Pay Fee','Track Status','Receive Certificate']}},
      { section_key:'status_tracker', section_type:'tracking', title:'Application Status', order_index:1, content:{}},
      { section_key:'download_center', section_type:'downloads', title:'Forms & Downloads', order_index:2, content:{}},
      { section_key:'language_toggle', section_type:'content', title:'Language', order_index:3, content:{ languages:['English','Hindi','Tamil','Telugu','Bengali','Marathi','Gujarati','Kannada','Malayalam','Punjabi','Urdu','Odia']}},
      { section_key:'grievance_form', section_type:'form', title:'Lodge Grievance', order_index:4, content:{}},
      { section_key:'helpline_chat', section_type:'chat', title:'Help & Support', order_index:5, content:{}},
      { section_key:'digital_literacy', section_type:'content', title:'Digital Literacy', order_index:6, content:{}},
      { section_key:'accessibility', section_type:'content', title:'Accessibility', order_index:7, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:8, content:{}}
    ],
    ['first_name','last_name','phone','email','service_type','application_number','address','grievance_text'],
    ['step_by_step','tracker','form_downloads','22_languages','grievance_form','helpline','literacy_guides','screen_reader'],
    ['GIGW','WCAG 2.1','ISO 27001','DPDP Act'], { twenty_two_languages: true, grievance_form: true, accessibility: true }
  ),

  // 25. NGO SOCIAL
  t('ngo_social', 'NGO & Social Impact', 'Non-profit with donation flows and volunteer signup.',
    { primary:'#92400E', secondary:'#78350F', accent:'#F59E0B', background:'#FFFBEB', text:'#451A03', neutral:'#78716C' },
    [
      { section_key:'impact_dashboard', section_type:'counters', title:'Our Impact', order_index:0, content:{ items:[
        {label:'Lives Impacted',value:'50000',suffix:'+'},{label:'Villages Covered',value:'200',suffix:''},{label:'Volunteers',value:'3000',suffix:'+'}
      ]}},
      { section_key:'donation_flow', section_type:'form', title:'Make a Donation', order_index:1, content:{}},
      { section_key:'campaign_pages', section_type:'carousel', title:'Active Campaigns', order_index:2, content:{}},
      { section_key:'transparency', section_type:'content', title:'Financial Transparency', order_index:3, content:{}},
      { section_key:'volunteer_signup', section_type:'form', title:'Become a Volunteer', order_index:4, content:{}},
      { section_key:'success_stories', section_type:'testimonials', title:'Success Stories', order_index:5, content:{}},
      { section_key:'monthly_giving', section_type:'pricing', title:'Monthly Giving', order_index:6, content:{ plans:[
        {name:'Supporter',price:500,currency:'INR',period:'/mo',features:['Monthly Impact','Newsletter'],highlighted:false},
        {name:'Champion',price:2000,currency:'INR',period:'/mo',features:['Regular Updates','Certificate','Events Invite'],highlighted:true}
      ]}},
      { section_key:'tax_benefits', section_type:'content', title:'Tax Benefits (80G)', order_index:7, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:8, content:{}}
    ],
    ['first_name','last_name','email','phone','donation_amount','campaign','payment_method','pan_number'],
    ['live_impact','upi_neft_cards','campaign_landing','audit_reports','volunteer_form','beneficiary_quotes','recurring_donation','80g_certificate'],
    ['FCRA','80G Certification','CSR Guidelines','GST'], { donation_flow:true, upi_payment:true, gst_compliance:true }
  ),

  // 26. INSURANCE
  t('insurance', 'Insurance Services', 'Compare policies and calculate premiums.',
    { primary:'#1D4ED8', secondary:'#1E3A8A', accent:'#60A5FA', background:'#EFF6FF', text:'#1E38AB', neutral:'#6B7280' },
    [
      { section_key:'hero', section_type:'hero', title:'Protect What Matters Most', subtitle:'Compare 20+ insurers, get the best rates', order_index:0, content:{ headline:'Protect What Matters Most', subheadline:'Compare and buy insurance', cta_text:'Get Quote', cta_link:'#quote' }},
      { section_key:'policy_comparison', section_type:'table', title:'Compare Policies', order_index:1, content:{}},
      { section_key:'premium_calculator', section_type:'calculator', title:'Premium Calculator', order_index:2, content:{}},
      { section_key:'insurance_types', section_type:'features', title:'Insurance Types', order_index:3, content:{ items:[
        {icon:'🏥',title:'Health Insurance',description:'Family & individual'},{icon:'🚗',title:'Motor',description:'Car & two-wheeler'},{icon:'🏠',title:'Home',description:'Property & contents'},{icon:'✈️',title:'Travel',description:'Domestic & international'}
      ]}},
      { section_key:'claims_process', section_type:'content', title:'How to Claim', order_index:4, content:{}},
      { section_key:'testimonials', section_type:'testimonials', title:'Customer Reviews', order_index:5, content:{}},
      { section_key:'claim_form', section_type:'form', title:'File a Claim', order_index:6, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:7, content:{}}
    ],
    ['first_name','last_name','email','phone','insurance_type','coverage_amount','age','existing_conditions'],
    ['policy_comparison','premium_calculator','claims_process','policy_download','renewal_reminder','live_chat','cashless_network','irdai_display'],
    ['IRDAI Regulations','GST','Consumer Protection'], { irdai_display:true }
  ),

  // 27. LEGAL SERVICES
  t('legal_services', 'Legal Services', 'Law firm with consultation booking.',
    { primary:'#1E293B', secondary:'#0F172A', accent:'#EAB308', background:'#F8FAFC', text:'#0F172A', neutral:'#64748B' },
    [
      { section_key:'hero', section_type:'hero', title:'Legal Expertise You Can Trust', subtitle:'Protecting your rights since 1995', order_index:0, content:{ headline:'Legal Expertise You Can Trust', subheadline:'Experienced lawyers', cta_text:'Free Consultation', cta_link:'#consultation' }},
      { section_key:'practice_areas', section_type:'features', title:'Practice Areas', order_index:1, content:{ items:[
        {icon:'⚖️',title:'Corporate Law',description:'Business formation'},{icon:'🏠',title:'Property Law',description:'Real estate & RERA'},{icon:'👨‍👩‍👧',title:'Family Law',description:'Divorce, custody'},{icon:'💼',title:'Labor Law',description:'Employment disputes'}
      ]}},
      { section_key:'team_profiles', section_type:'team', title:'Our Attorneys', order_index:2, content:{}},
      { section_key:'consultation_booking', section_type:'booking', title:'Schedule Consultation', order_index:3, content:{}},
      { section_key:'case_studies', section_type:'case_studies', title:'Notable Cases', order_index:4, content:{}},
      { section_key:'faq', section_type:'faq', title:'FAQ', order_index:5, content:{}},
      { section_key:'contact', section_type:'form', title:'Contact Us', order_index:6, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:7, content:{}}
    ],
    ['first_name','last_name','email','phone','case_type','brief_description','preferred_date','urgency_level'],
    ['consultation_booking','secure_documents','case_tracker','video_consultation','fee_estimator','webinar_signup'],
    ['Bar Council','Advocate Act','GST'], { case_type_selector:true }
  ),

  // 28. PET CARE
  t('pet_care', 'Pet Care & Veterinary', 'Complete pet care with vet and grooming.',
    { primary:'#F59E0B', secondary:'#D97706', accent:'#FCD34D', background:'#FFFBEB', text:'#451A03', neutral:'#78716C' },
    [
      { section_key:'hero', section_type:'hero', title:'Compassionate Care for Your Pets', subtitle:'Full-service veterinary and grooming', order_index:0, content:{ headline:'Compassionate Care for Your Pets', subheadline:'Because they are family', cta_text:'Book Appointment', cta_link:'#booking' }},
      { section_key:'services', section_type:'features', title:'Services', order_index:1, content:{ items:[
        {icon:'🩺',title:'Veterinary',description:'Checkups, vaccinations, surgery'},{icon:'✂️',title:'Grooming',description:'Bath, haircut, nail trim'},{icon:'🏠',title:'Boarding',description:'Safe overnight stays'},{icon:'🎓',title:'Training',description:'Obedience & behavior'}
      ]}},
      { section_key:'team', section_type:'team', title:'Our Vets & Groomers', order_index:2, content:{}},
      { section_key:'grooming_pricing', section_type:'pricing', title:'Grooming Packages', order_index:3, content:{ plans:[
        {name:'Basic Groom',price:799,currency:'INR',features:['Bath','Brush','Nail Trim'],highlighted:false},
        {name:'Full Groom',price:1499,currency:'INR',features:['Bath + Dry','Full Haircut','Ear Cleaning'],highlighted:true},
        {name:'Spa Package',price:2499,currency:'INR',features:['Full Groom','Teeth Brush','Aromatherapy'],highlighted:false}
      ]}},
      { section_key:'booking', section_type:'booking', title:'Book Appointment', order_index:4, content:{}},
      { section_key:'testimonials', section_type:'testimonials', title:'Pet Parent Reviews', order_index:5, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:6, content:{}}
    ],
    ['first_name','last_name','email','phone','pet_name','pet_type','pet_breed','pet_age','service_type','preferred_date','medical_notes'],
    ['appointment_booking','grooming_booking','boarding_booking','pet_records','vaccination_reminders','gift_cards','emergency_contact','prescriptions'],
    ['GST','Veterinary Council','Animal Welfare'], { emergency_contact:true }
  ),

  // 29. CLEANING SERVICES
  t('cleaning_services', 'Cleaning Services', 'Professional cleaning with recurring plans.',
    { primary:'#0891B2', secondary:'#0E7490', accent:'#A5F3FC', background:'#ECFEFF', text:'#164E63', neutral:'#6B7280' },
    [
      { section_key:'hero', section_type:'hero', title:'Spotless Spaces, Zero Effort', subtitle:'Vetted cleaners, eco-friendly products', order_index:0, content:{ headline:'Spotless Spaces, Zero Effort', subheadline:'Professional cleaning on your schedule', cta_text:'Book Now', cta_link:'#booking' }},
      { section_key:'services', section_type:'features', title:'Our Services', order_index:1, content:{ items:[
        {icon:'🏠',title:'Home Cleaning',description:'Apartments, villas'},{icon:'🏢',title:'Office Cleaning',description:'Daily, weekly, monthly'},{icon:'🪟',title:'Deep Clean',description:'Post-construction, move-in/out'}
      ]}},
      { section_key:'pricing', section_type:'pricing', title:'Transparent Pricing', order_index:2, content:{ plans:[
        {name:'Basic',price:999,currency:'INR',features:['1 BHK','2 Hours','Standard'],highlighted:false},
        {name:'Deep Clean',price:2999,currency:'INR',features:['3 BHK','4 Hours','Disinfect'],highlighted:true},
        {name:'Recurring',price:2499,currency:'INR',period:'/mo',features:['Weekly','2 BHK','Same Cleaner'],highlighted:false}
      ]}},
      { section_key:'booking', section_type:'booking', title:'Schedule Cleaning', order_index:3, content:{}},
      { section_key:'how_it_works', section_type:'content', title:'How It Works', order_index:4, content:{}},
      { section_key:'testimonials', section_type:'testimonials', title:'Reviews', order_index:5, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:6, content:{}}
    ],
    ['first_name','last_name','email','phone','address','property_type','service_type','bedrooms','bathrooms','preferred_date','frequency'],
    ['instant_quote','recurring_plans','eco_products','verified_cleaners','real_time_tracking','loyalty_program','gift_cards'],
    ['GST','Insurance','Background Check'], { recurring_plans:true }
  ),

  // 30. FINANCE ADVISORY
  t('finance_advisory', 'Finance & Wealth Management', 'SEBI-registered financial advisory.',
    { primary:'#047857', secondary:'#065F46', accent:'#6EE7B7', background:'#ECFDF5', text:'#064E3B', neutral:'#6B7280' },
    [
      { section_key:'hero', section_type:'hero', title:'Secure Your Financial Future', subtitle:'Expert wealth management and planning', order_index:0, content:{ headline:'Secure Your Financial Future', subheadline:'SEBI-registered advisors', cta_text:'Schedule Consultation', cta_link:'#consultation' }},
      { section_key:'services', section_type:'features', title:'Services', order_index:1, content:{ items:[
        {icon:'📈',title:'Wealth Management',description:'Portfolio construction'},{icon:'🏦',title:'Retirement Planning',description:'Secure post-retirement'},{icon:'🛡️',title:'Insurance Planning',description:'Coverage analysis'},{icon:'💳',title:'Debt Management',description:'Structured repayment'}
      ]}},
      { section_key:'portfolio_calculator', section_type:'calculator', title:'Portfolio Calculator', order_index:2, content:{}},
      { section_key:'testimonials', section_type:'testimonials', title:'Client Success', order_index:3, content:{}},
      { section_key:'about_team', section_type:'team', title:'Our Advisors', order_index:4, content:{}},
      { section_key:'consultation_form', section_type:'form', title:'Book Free Consultation', order_index:5, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:6, content:{}}
    ],
    ['first_name','last_name','email','phone','employment_status','annual_income','existing_investments','financial_goals','risk_appetite'],
    ['portfolio_calculator','retirement_planner','tax_calculator','risk_assessment','webinar_signup','market_insights','document_sharing'],
    ['SEBI Registered','GST','IRDA','Privacy Policy'], { sebi_display:true }
  ),

  // 31. CONSTRUCTION
  t('construction', 'Construction & Infrastructure', 'Construction with project portfolio and estimates.',
    { primary:'#78716C', secondary:'#57534E', accent:'#F97316', background:'#FAFAF9', text:'#1C1917', neutral:'#A8A29E' },
    [
      { section_key:'hero', section_type:'hero', title:'Building Dreams, Delivering Excellence', subtitle:'25+ years of construction expertise', order_index:0, content:{ headline:'Building Dreams, Delivering Excellence', subheadline:'Residential, commercial, infrastructure', cta_text:'Get Quote', cta_link:'#quote' }},
      { section_key:'project_portfolio', section_type:'gallery', title:'Our Projects', order_index:1, content:{}},
      { section_key:'services', section_type:'features', title:'Services', order_index:2, content:{ items:[
        {icon:'🏗️',title:'New Construction',description:'Residential & commercial'},{icon:'🔨',title:'Renovation',description:'Full home remodels'},{icon:'🏢',title:'Infrastructure',description:'Roads, bridges, utilities'}
      ]}},
      { section_key:'estimate_form', section_type:'form', title:'Request Estimate', order_index:3, content:{}},
      { section_key:'certifications', section_type:'badges', title:'Certifications', order_index:4, content:{ badges:['ISO 9001','ISO 14001','RERA Registered','CE Certified']}},
      { section_key:'safety_records', section_type:'content', title:'Safety Record', order_index:5, content:{}},
      { section_key:'careers', section_type:'content', title:'Careers', order_index:6, content:{}},
      { section_key:'contact', section_type:'form', title:'Contact Us', order_index:7, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:8, content:{}}
    ],
    ['first_name','last_name','email','phone','company','project_type','budget_range','timeline','property_address','square_footage'],
    ['project_tracker','rfq_form','safety_badges','blueprint_viewer','material_calculator','vendor_portal','career_portal'],
    ['RERA','ISO 9001','OSHA','GST'], { rera_display:true, project_tracker:true }
  ),

  // 32. EVENTS ENTERTAINMENT
  t('events_entertainment', 'Events & Entertainment', 'Event planning and venues.',
    { primary:'#9333EA', secondary:'#7E22CE', accent:'#E879F9', background:'#FAF5FF', text:'#3B0764', neutral:'#6B7280' },
    [
      { section_key:'hero', section_type:'hero', title:'Create Unforgettable Moments', subtitle:'Full-service event planning and venues', order_index:0, content:{ headline:'Create Unforgettable Moments', subheadline:'Weddings, corporate, parties', cta_text:'Plan Your Event', cta_link:'#plan' }},
      { section_key:'event_types', section_type:'features', title:'What We Do', order_index:1, content:{ items:[
        {icon:'💒',title:'Weddings',description:'Your perfect day'},{icon:'💼',title:'Corporate',description:'Conferences, launches'},{icon:'🎂',title:'Celebrations',description:'Birthdays, anniversaries'}
      ]}},
      { section_key:'venue_gallery', section_type:'gallery', title:'Venues', order_index:2, content:{}},
      { section_key:'packages', section_type:'pricing', title:'Packages', order_index:3, content:{ plans:[
        {name:'Essential',price:50000,currency:'INR',features:['Planning','Vendor Coordination'],highlighted:false},
        {name:'Premium',price:150000,currency:'INR',features:['Full Planning','Design','Day-of'],highlighted:true}
      ]}},
      { section_key:'past_events', section_type:'gallery', title:'Past Events', order_index:4, content:{}},
      { section_key:'booking_form', section_type:'form', title:'Enquire Now', order_index:5, content:{}},
      { section_key:'testimonials', section_type:'testimonials', title:'Client Reviews', order_index:6, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:7, content:{}}
    ],
    ['first_name','last_name','email','phone','event_type','event_date','guest_count','venue_preference','budget_range'],
    ['venue_booking','ticketing','vendor_marketplace','guest_management','live_streaming','seating_arrangement','catering_options','invitation_designer'],
    ['GST','Fire Safety','Noise Regulations'], { venue_booking:true, ticketing:true }
  ),

  // 33. BEAUTY WELLNESS
  t('beauty_wellness', 'Beauty & Wellness', 'Spas and salons with booking.',
    { primary:'#DB2777', secondary:'#BE185D', accent:'#F9A8D4', background:'#FDF2F8', text:'#831843', neutral:'#6B7280' },
    [
      { section_key:'hero', section_type:'hero', title:'Relax. Refresh. Rejuvenate.', subtitle:'Premium beauty and wellness', order_index:0, content:{ headline:'Relax. Refresh. Rejuvenate.', subheadline:'Luxury spa and salon', cta_text:'Book Now', cta_link:'#booking' }},
      { section_key:'services', section_type:'features', title:'Services', order_index:1, content:{ items:[
        {icon:'💆',title:'Spa & Massage',description:'Therapeutic massages'},{icon:'💇',title:'Hair Salon',description:'Cuts, colors, treatments'},{icon:'💅',title:'Nail Studio',description:'Manicures, nail art'},{icon:'🧖',title:'Skincare',description:'Facials, anti-aging'}
      ]}},
      { section_key:'pricing', section_type:'pricing', title:'Service Menu', order_index:2, content:{ plans:[
        {name:'Express',price:999,currency:'INR',features:['30-min Facial','Hair Wash'],highlighted:false},
        {name:'Premium',price:3499,currency:'INR',features:['Full Body Massage','Facial','Manicure'],highlighted:true},
        {name:'Day Package',price:5999,currency:'INR',features:['4 Services','Lunch','Spa Access'],highlighted:false}
      ]}},
      { section_key:'booking', section_type:'booking', title:'Reserve Your Spot', order_index:3, content:{}},
      { section_key:'gallery', section_type:'gallery', title:'Our Space', order_index:4, content:{}},
      { section_key:'testimonials', section_type:'testimonials', title:'Reviews', order_index:5, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:6, content:{}}
    ],
    ['first_name','last_name','email','phone','service_interest','preferred_staff','preferred_date','skin_type','allergies'],
    ['online_booking','service_menu','gift_cards','loyalty_program','membership','package_deals','virtual_consultation','product_shop'],
    ['GST','Health Department'], { gift_cards:true }
  ),

  // 34. PHOTOGRAPHY
  t('photography', 'Photography & Videography', 'Professional photography services.',
    { primary:'#374151', secondary:'#1F2937', accent:'#F59E0B', background:'#F9FAFB', text:'#111827', neutral:'#6B7280' },
    [
      { section_key:'hero', section_type:'hero', title:"Capturing Life's Best Moments", subtitle:'Professional photography for every occasion', order_index:0, content:{ headline:"Capturing Life's Best Moments", subheadline:'Weddings, portraits, events', cta_text:'Book a Session', cta_link:'#booking' }},
      { section_key:'portfolio', section_type:'gallery', title:'Portfolio', order_index:1, content:{}},
      { section_key:'services', section_type:'features', title:'Services', order_index:2, content:{ items:[
        {icon:'💍',title:'Weddings',description:'Full-day coverage'},{icon:'👨‍👩‍👧',title:'Portraits',description:'Studio & outdoor'},{icon:'🏢',title:'Commercial',description:'Product & corporate'}
      ]}},
      { section_key:'packages', section_type:'pricing', title:'Packages', order_index:3, content:{ plans:[
        {name:'Essentials',price:14999,currency:'INR',features:['2 Hours','100 Photos','Online Gallery'],highlighted:false},
        {name:'Premium',price:34999,currency:'INR',features:['4 Hours','300 Photos','Album + Video'],highlighted:true}
      ]}},
      { section_key:'booking', section_type:'booking', title:'Book Your Session', order_index:4, content:{}},
      { section_key:'testimonials', section_type:'testimonials', title:'Client Love', order_index:5, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:6, content:{}}
    ],
    ['first_name','last_name','email','phone','shoot_type','shoot_date','location','duration','budget_range'],
    ['portfolio_gallery','online_booking','contract_generation','payment_plans','drone_photography','photo_book_designer','same_day_edit','client_gallery'],
    ['Copyright Law','GST'], { portfolio_gallery:true }
  ),

  // 35. COACHING TRAINING
  t('coaching_training', 'Coaching & Training', 'Life and business coaching programs.',
    { primary:'#0891B2', secondary:'#0E7490', accent:'#67E8F9', background:'#ECFEFF', text:'#164E63', neutral:'#6B7280' },
    [
      { section_key:'hero', section_type:'hero', title:'Transform Your Life & Career', subtitle:'Expert coaches to guide your journey', order_index:0, content:{ headline:'Transform Your Life & Career', subheadline:'One-on-one and group coaching', cta_text:'Start Coaching', cta_link:'#coaching' }},
      { section_key:'programs', section_type:'pricing', title:'Coaching Programs', order_index:1, content:{ plans:[
        {name:'Discovery Session',price:999,currency:'INR',features:['60 Min','Goal Assessment'],highlighted:false},
        {name:'8-Week Program',price:14999,currency:'INR',features:['8 Sessions','Action Plan','Email Support'],highlighted:true},
        {name:'6-Month Journey',price:59999,currency:'INR',features:['24 Sessions','Full Support','Resources'],highlighted:false}
      ]}},
      { section_key:'coach_profiles', section_type:'team', title:'Meet Our Coaches', order_index:2, content:{}},
      { section_key:'testimonials', section_type:'testimonials', title:'Client Transformations', order_index:3, content:{}},
      { section_key:'free_consultation', section_type:'form', title:'Free Discovery Call', order_index:4, content:{}},
      { section_key:'resources', section_type:'content', title:'Free Resources', order_index:5, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:6, content:{}}
    ],
    ['first_name','last_name','email','phone','coaching_type','current_challenge','goals','budget_range'],
    ['session_booking','goal_tracker','progress_dashboard','group_sessions','resource_library','community_access','certification'],
    ['GST','Privacy Policy'], { session_booking:true }
  ),

  // 36. SOCIAL IMPACT
  t('social_impact', 'Social Impact & Development', 'Community development and social programs.',
    { primary:'#059669', secondary:'#047857', accent:'#F59E0B', background:'#F0FDF4', text:'#064E3B', neutral:'#6B7280' },
    [
      { section_key:'hero', section_type:'hero', title:'Building Better Communities', subtitle:'Together we create lasting change', order_index:0, content:{ headline:'Building Better Communities', subheadline:'Education, healthcare, livelihoods', cta_text:'Donate Now', cta_link:'#donate' }},
      { section_key:'programs', section_type:'features', title:'Our Programs', order_index:1, content:{ items:[
        {icon:'📚',title:'Education',description:'Schools, scholarships'},{icon:'🏥',title:'Healthcare',description:'Mobile clinics, health camps'},{icon:'💧',title:'Water & Sanitation',description:'Clean water access'}
      ]}},
      { section_key:'impact_numbers', section_type:'counters', title:'Impact', order_index:2, content:{ items:[
        {label:'Beneficiaries',value:'100000',suffix:'+'},{label:'Villages',value:'500',suffix:''},{label:'States',value:'15',suffix:''}
      ]}},
      { section_key:'campaigns', section_type:'carousel', title:'Active Campaigns', order_index:3, content:{}},
      { section_key:'donation_form', section_type:'form', title:'Make a Donation', order_index:4, content:{}},
      { section_key:'volunteer', section_type:'form', title:'Volunteer With Us', order_index:5, content:{}},
      { section_key:'reports', section_type:'downloads', title:'Annual Reports', order_index:6, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:7, content:{}}
    ],
    ['first_name','last_name','email','phone','donation_amount','campaign','payment_method','pan_number'],
    ['live_impact','upi_neft_cards','campaign_landing','audit_reports','volunteer_form','beneficiary_quotes','recurring_donation','80g_certificate'],
    ['FCRA','80G','CSR Guidelines'], { donation_flow:true, upi_payment:true }
  ),

  // 37. HOME SERVICES
  t('home_services', 'Home Services', 'Plumbing, electrical, AC repair.',
    { primary:'#0891B2', secondary:'#0E7490', accent:'#F97316', background:'#ECFEFF', text:'#164E63', neutral:'#6B7280' },
    [
      { section_key:'hero', section_type:'hero', title:'Home Repairs, Done Right', subtitle:'Verified professionals at your doorstep', order_index:0, content:{ headline:'Home Repairs, Done Right', subheadline:'Plumbing, electrical, AC, and more', cta_text:'Book a Service', cta_link:'#booking' }},
      { section_key:'services', section_type:'features', title:'Our Services', order_index:1, content:{ items:[
        {icon:'🔧',title:'Plumbing',description:'Leaks, pipes, fittings'},{icon:'⚡',title:'Electrical',description:'Wiring, fixtures'},{icon:'❄️',title:'AC Service',description:'Installation, repair'},{icon:'🎨',title:'Painting',description:'Interior & exterior'}
      ]}},
      { section_key:'pricing', section_type:'pricing', title:'Transparent Pricing', order_index:2, content:{ plans:[
        {name:'Basic',price:499,currency:'INR',features:['Inspection','Basic Repair','30 Days Warranty'],highlighted:false},
        {name:'Standard',price:1499,currency:'INR',features:['Full Service','Parts Included','90 Days Warranty'],highlighted:true}
      ]}},
      { section_key:'how_it_works', section_type:'content', title:'How It Works', order_index:3, content:{}},
      { section_key:'booking', section_type:'booking', title:'Schedule Service', order_index:4, content:{}},
      { section_key:'testimonials', section_type:'testimonials', title:'What Customers Say', order_index:5, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:6, content:{}}
    ],
    ['first_name','last_name','phone','email','address','service_type','preferred_date','preferred_time','issue_description'],
    ['instant_booking','price_transparency','verified_professionals','warranty_tracking','service_history','emergency_service','subscription_plans'],
    ['GST','Consumer Protection'], { instant_booking:true, emergency_service:true }
  ),

  // 38. INTERIOR DESIGN
  t('interior_design', 'Interior Design & Decor', 'Award-winning interior design.',
    { primary:'#78716C', secondary:'#57534E', accent:'#D4A843', background:'#FAFAF9', text:'#1C1917', neutral:'#A8A29E' },
    [
      { section_key:'hero', section_type:'hero', title:'Spaces That Inspire', subtitle:'Modern, functional, beautiful designs', order_index:0, content:{ headline:'Spaces That Inspire', subheadline:'Award-winning design', cta_text:'Free Consultation', cta_link:'#consultation' }},
      { section_key:'portfolio', section_type:'gallery', title:'Our Work', order_index:1, content:{}},
      { section_key:'services', section_type:'features', title:'Services', order_index:2, content:{ items:[
        {icon:'🏠',title:'Residential',description:'Apartments, villas'},{icon:'🏢',title:'Commercial',description:'Offices, retail'},{icon:'🪑',title:'Custom Furniture',description:'Bespoke design'}
      ]}},
      { section_key:'design_packages', section_type:'pricing', title:'Design Packages', order_index:3, content:{ plans:[
        {name:'Consultation',price:4999,currency:'INR',features:['1 Session','Concept Board'],highlighted:false},
        {name:'Complete Design',price:75000,currency:'INR',features:['Full Design','3D Viz','Shopping List'],highlighted:true}
      ]}},
      { section_key:'virtual_consultation', section_type:'video', title:'Virtual Consultation', order_index:4, content:{}},
      { section_key:'project_tracker', section_type:'content', title:'Project Progress', order_index:5, content:{}},
      { section_key:'testimonials', section_type:'testimonials', title:'Client Reviews', order_index:6, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:7, content:{}}
    ],
    ['first_name','last_name','email','phone','property_type','budget_range','style_preference','area_sqft'],
    ['virtual_consultation','3d_visualization','project_tracker','mood_board_generator','shopping_integration','before_after_gallery','style_quiz'],
    ['GST','Consumer Protection'], { virtual_consultation:true }
  ),

  // 39. RECRUITMENT HR
  t('recruitment_hr', 'Recruitment & HR Services', 'Job listings and HR consulting.',
    { primary:'#2563EB', secondary:'#1D4ED8', accent:'#60A5FA', background:'#EFF6FF', text:'#1E3A8A', neutral:'#64748B' },
    [
      { section_key:'hero', section_type:'hero', title:'Find Your Dream Job', subtitle:'10,000+ openings across industries', order_index:0, content:{ headline:'Find Your Dream Job', subheadline:'Connecting talent with employers', cta_text:'Browse Jobs', cta_link:'#jobs' }},
      { section_key:'job_listings', section_type:'catalog', title:'Latest Jobs', order_index:1, content:{}},
      { section_key:'services_for_employers', section_type:'features', title:'For Employers', order_index:2, content:{ items:[
        {icon:'📋',title:'Job Posting',description:'Post to thousands'},{icon:'🔍',title:'Screening',description:'AI-powered screening'},{icon:'📊',title:'HR Analytics',description:'Data-driven insights'}
      ]}},
      { section_key:'resume_builder', section_type:'content', title:'Resume Builder', order_index:3, content:{}},
      { section_key:'interview_tips', section_type:'content', title:'Interview Prep', order_index:4, content:{}},
      { section_key:'employer_form', section_type:'form', title:'Post a Job', order_index:5, content:{}},
      { section_key:'candidate_form', section_type:'form', title:'Submit Resume', order_index:6, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:7, content:{}}
    ],
    ['first_name','last_name','email','phone','resume','experience_years','current_salary','expected_salary','skills','job_type_preference'],
    ['job_listings','resume_parser','ai_screening','video_interview','hr_dashboard','onboarding_portal','payroll_integration','compliance_tracker'],
    ['Labor Laws','GST','Data Protection'], { job_listings:true }
  ),

  // 40. WEB3 BLOCKCHAIN
  t('web3_blockchain', 'Web3 & Blockchain', 'Blockchain platform with DeFi tools.',
    { primary:'#7C3AED', secondary:'#6D28D9', accent:'#A78BFA', background:'#0F0A1A', text:'#E2E8F0', neutral:'#94A3B8' },
    [
      { section_key:'hero', section_type:'hero', title:'Build the Decentralized Future', subtitle:'Web3 infrastructure for the next internet', order_index:0, content:{ headline:'Build the Decentralized Future', subheadline:'Fast, secure, scalable', cta_text:'Start Building', cta_link:'#docs' }},
      { section_key:'features', section_type:'features', title:'Why Choose Us', order_index:1, content:{ items:[
        {icon:'⚡',title:'High Throughput',description:'100,000+ TPS'},{icon:'🔐',title:'Secure',description:'Audited security'},{icon:'🌐',title:'Cross-Chain',description:'Multi-chain compatible'}
      ]}},
      { section_key:'developer_docs', section_type:'content', title:'Developer Documentation', order_index:2, content:{}},
      { section_key:'ecosystem', section_type:'content', title:'Ecosystem', order_index:3, content:{}},
      { section_key:'roadmap', section_type:'content', title:'Roadmap', order_index:4, content:{}},
      { section_key:'community', section_type:'content', title:'Community', order_index:5, content:{}},
      { section_key:'newsletter', section_type:'form', title:'Stay Updated', order_index:6, content:{}},
      { section_key:'footer', section_type:'footer', title:'', order_index:7, content:{}}
    ],
    ['first_name','last_name','email','wallet_address','project_description','use_case'],
    ['developer_docs','sandbox_env','token_builder','nft_minter','defi_tools','wallet_connect','smart_contract_audit','community_forum'],
    ['GST','AML/KYC','Data Protection'], { developer_docs:true, dark_mode:true }
  )
];

// ════════════════════════════════════════════════════════════════
//  SEED
// ════════════════════════════════════════════════════════════════
function seed(db) {
  const existing = db.prepare('SELECT count(*) as c FROM industry_templates').get().c;
  if (existing === 0) {
    const ins = db.prepare('INSERT INTO industry_templates (id, industry_key, name, description, color_scheme, sections, form_fields, features, compliance, india_specific, landing_content, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    INDUSTRY_CONFIGS.forEach(cfg => {
      ins.run(uuidv4(), cfg.industry_key, cfg.name, cfg.description, cfg.color_scheme, cfg.sections, cfg.form_fields, cfg.features, cfg.compliance, cfg.india_specific, cfg.landing_content, cfg.active);
    });
  }
  const sectionCount = db.prepare('SELECT count(*) as c FROM landing_page_sections').get().c;
  if (sectionCount === 0) {
    const ins = db.prepare('INSERT INTO landing_page_sections (id, industry_key, section_key, section_type, title, subtitle, content, order_index, visible) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
    INDUSTRY_CONFIGS.forEach(cfg => {
      JSON.parse(cfg.sections).forEach((s, idx) => {
        ins.run(uuidv4(), cfg.industry_key, s.section_key, s.section_type, s.title, s.subtitle || '', JSON.stringify(s.content || {}), s.order_index !== undefined ? s.order_index : idx, 1);
      });
    });
  }
  const ctaCount = db.prepare('SELECT count(*) as c FROM landing_page_ctas').get().c;
  if (ctaCount === 0) {
    const ins = db.prepare('INSERT INTO landing_page_ctas (id, industry_key, cta_key, cta_text, cta_action, style, position) VALUES (?, ?, ?, ?, ?, ?, ?)');
    INDUSTRY_CONFIGS.forEach(cfg => {
      JSON.parse(cfg.sections).forEach(s => {
        const ctaText = (s.content && s.content.cta_text) ? s.content.cta_text : null;
        if (ctaText) {
          ins.run(uuidv4(), cfg.industry_key, s.section_key + '_cta', ctaText, 'form_submit', 'primary', s.section_type);
        }
      });
    });
  }
  const langCount = db.prepare('SELECT count(*) as c FROM language_localizations').get().c;
  if (langCount === 0) {
    const ins = db.prepare('INSERT INTO language_localizations (id, language_code, language_name, is_default, translations) VALUES (?, ?, ?, ?, ?)');
    ins.run(uuidv4(), 'en', 'English', 1, '{}');
    ins.run(uuidv4(), 'hi', 'Hindi', 0, '{}');
  }
}

// ════════════════════════════════════════════════════════════════
//  INIT
// ════════════════════════════════════════════════════════════════
function init(application, db, auth, audit, _uuidv4) {
  const app = application;
  const U = _uuidv4 || uuidv4;

  if (!app || !db) {
    console.warn('  industry-templates: host app/db not found, skipping route registration.');
    return;
  }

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
  const adminAuth = auth ? auth(['admin', 'manager']) : null;

  function registerRoute(method, urlPattern, handler) {
    try {
      if (typeof app[method] === 'function') {
        app[method](urlPattern, handler);
      }
    } catch (_) { /* framework may differ */ }
  }

  // ── Helper functions ──────────────────────────────────────────

  function getTemplateByKey(industryKey) {
    const row = db.prepare('SELECT * FROM industry_templates WHERE industry_key = ? AND active = 1').get(industryKey);
    if (!row) return null;
    return {
      ...row,
      color_scheme: JSON.parse(row.color_scheme || '{}'),
      sections: JSON.parse(row.sections || '[]'),
      form_fields: JSON.parse(row.form_fields || '[]'),
      features: JSON.parse(row.features || '[]'),
      compliance: JSON.parse(row.compliance || '[]'),
      india_specific: JSON.parse(row.india_specific || '{}'),
      landing_content: JSON.parse(row.landing_content || '{}')
    };
  }

  function getSectionsForIndustry(industryKey) {
    const row = db.prepare('SELECT * FROM industry_templates WHERE industry_key = ? AND active = 1').get(industryKey);
    if (!row) return [];
    return JSON.parse(row.sections || '[]');
  }

  function getFormFieldsForIndustry(industryKey) {
    const row = db.prepare('SELECT * FROM industry_templates WHERE industry_key = ? AND active = 1').get(industryKey);
    if (!row) return [];
    return JSON.parse(row.form_fields || '[]');
  }

  function getColorScheme(industryKey) {
    const row = db.prepare('SELECT * FROM industry_templates WHERE industry_key = ? AND active = 1').get(industryKey);
    if (!row) return {};
    return JSON.parse(row.color_scheme || '{}');
  }

  function getIndiaFeatures(industryKey) {
    const row = db.prepare('SELECT * FROM industry_templates WHERE industry_key = ? AND active = 1').get(industryKey);
    if (!row) return {};
    return JSON.parse(row.india_specific || '{}');
  }

  function validateIndustryKey(key) {
    const row = db.prepare('SELECT count(*) as c FROM industry_templates WHERE industry_key = ? AND active = 1').get(key);
    return row && row.c > 0;
  }

  function generateSectionHTML(section) {
    const type = section.section_type || 'content';
    const title = section.title || '';
    const subtitle = section.subtitle || '';
    const content = section.content || {};
    switch (type) {
      case 'hero':
        return '<section class="lp-hero"><h1>' + title + '</h1><p>' + subtitle + '</p>' + (content.cta_text ? '<a href="' + (content.cta_link || '#') + '" class="cta-btn">' + content.cta_text + '</a>' : '') + '</section>';
      case 'features':
        return '<section class="lp-features"><h2>' + title + '</h2><p>' + subtitle + '</p><div class="features-grid">' + (content.items || []).map(i => '<div class="feature-card"><span class="icon">' + i.icon + '</span><h3>' + i.title + '</h3><p>' + i.description + '</p></div>').join('') + '</div></section>';
      case 'pricing':
        return '<section class="lp-pricing"><h2>' + title + '</h2><div class="pricing-grid">' + (content.plans || []).map(p => '<div class="price-card' + (p.highlighted ? ' highlighted' : '') + '"><h3>' + p.name + '</h3><div class="price">' + p.currency + ' ' + p.price + (p.period ? ' <span>' + p.period + '</span>' : '') + '</div><ul>' + (p.features || []).map(f => '<li>' + f + '</li>').join('') + '</ul><a href="#" class="cta-btn">Choose</a></div>').join('') + '</div></section>';
      case 'form':
        return '<section class="lp-form"><h2>' + title + '</h2><form>' + (section.form_fields || []).map(f => '<div class="form-field"><label>' + f + '</label><input type="text" name="' + f + '"/></div>').join('') + '<button type="submit" class="cta-btn">Submit</button></form></section>';
      case 'testimonials':
        return '<section class="lp-testimonials"><h2>' + title + '</h2><div class="testimonial-grid">' + (content.items || []).map(t => '<div class="testimonial-card"><p>"' + t.quote + '"</p><span>' + t.author + (t.role ? ', ' + t.role : '') + '</span></div>').join('') + '</div></section>';
      case 'gallery':
        return '<section class="lp-gallery"><h2>' + title + '</h2><div class="gallery-grid"></div></section>';
      case 'footer':
        return '<footer class="lp-footer"><p>&copy; ' + new Date().getFullYear() + '</p></footer>';
      case 'badges':
        return '<section class="lp-badges"><h2>' + title + '</h2><div class="badge-row">' + (content.badges || []).map(b => '<span class="badge">' + b + '</span>').join('') + '</div></section>';
      case 'map':
        return '<section class="lp-map"><h2>' + title + '</h2><div class="map-container">Google Maps</div></section>';
      case 'calculator':
        return '<section class="lp-calculator"><h2>' + title + '</h2><div class="calc-widget"></div></section>';
      case 'carousel':
        return '<section class="lp-carousel"><h2>' + title + '</h2><div class="carousel-container"></div></section>';
      case 'counters':
        return '<section class="lp-counters"><h2>' + title + '</h2><div class="counter-grid">' + (content.items || []).map(c => '<div class="counter-card"><span class="counter-value">' + (c.prefix || '') + c.value + c.suffix + '</span><span class="counter-label">' + c.label + '</span></div>').join('') + '</div></section>';
      case 'booking':
        return '<section class="lp-booking"><h2>' + title + '</h2><form class="booking-form"></form></section>';
      case 'content':
        return '<section class="lp-content"><h2>' + title + '</h2><p>' + subtitle + '</p></section>';
      case 'chat':
        return '<section class="lp-chat"><h2>' + title + '</h2><div class="chat-widget"></div></section>';
      case 'faq':
        return '<section class="lp-faq"><h2>' + title + '</h2>' + (content.items || []).map(f => '<div class="faq-item"><h3>' + f.question + '</h3><p>' + f.answer + '</p></div>').join('') + '</section>';
      case 'video':
        return '<section class="lp-video"><h2>' + title + '</h2><div class="video-container"></div></section>';
      case 'countdown':
        return '<section class="lp-countdown"><h2>' + title + '</h2><div class="countdown-timer"></div></section>';
      case 'tracking':
        return '<section class="lp-tracking"><h2>' + title + '</h2><div class="tracking-widget"></div></section>';
      case 'downloads':
        return '<section class="lp-downloads"><h2>' + title + '</h2><div class="downloads-grid"></div></section>';
      case 'directory':
        return '<section class="lp-directory"><h2>' + title + '</h2><div class="directory-grid"></div></section>';
      case 'logo_carousel':
        return '<section class="lp-logos"><h2>' + title + '</h2><div class="logo-carousel"></div></section>';
      case 'case_studies':
        return '<section class="lp-case-studies"><h2>' + title + '</h2><div class="case-grid"></div></section>';
      case 'content_grid':
        return '<section class="lp-content-grid"><h2>' + title + '</h2><div class="grid-container"></div></section>';
      case 'ticker':
        return '<section class="lp-ticker"><h2>' + title + '</h2><div class="ticker-display">' + (content.price || '') + ' ' + (content.unit || '') + '</div></section>';
      case 'navigation':
        return '<section class="lp-nav"><h2>' + title + '</h2><nav class="mega-menu"></nav></section>';
      case 'search':
        return '<section class="lp-search"><h2>' + title + '</h2><div class="search-bar"></div></section>';
      case 'product_grid':
        return '<section class="lp-products"><h2>' + title + '</h2><div class="product-grid"></div></section>';
      case 'menu':
        return '<section class="lp-menu"><h2>' + title + '</h2><div class="menu-grid"></div></section>';
      case 'catalog':
        return '<section class="lp-catalog"><h2>' + title + '</h2><div class="catalog-grid"></div></section>';
      case 'table':
        return '<section class="lp-table"><h2>' + title + '</h2><div class="table-container"></div></section>';
      case 'download_buttons':
        return '<section class="lp-download-btns"><h2>' + title + '</h2><div class="download-buttons"></div></section>';
      default:
        return '<section class="lp-section"><h2>' + title + '</h2><p>' + subtitle + '</p></section>';
    }
  }

  function generateFormHTML(form) {
    const fields = form.fields || [];
    let html = '<form class="lp-form" data-form-key="' + (form.form_key || '') + '">';
    fields.forEach(f => {
      html += '<div class="form-group"><label>' + f.label + '</label><input type="' + (f.type || 'text') + '" name="' + f.name + '" placeholder="' + (f.placeholder || '') + '"' + (f.required ? ' required' : '') + '/></div>';
    });
    html += '<button type="submit" class="cta-btn">' + (form.form_name || 'Submit') + '</button></form>';
    return html;
  }

  // ════════════════════════════════════════════════════════════════
  //  PUBLIC ROUTES
  // ════════════════════════════════════════════════════════════════

  // GET /api/industry-templates
  app.get('/api/industry-templates', (req, res) => {
    const rows = db.prepare('SELECT industry_key, name, description, color_scheme, features, compliance FROM industry_templates WHERE active = 1 ORDER BY name').all();
    res.json(rows.map(r => ({
      ...r,
      color_scheme: JSON.parse(r.color_scheme || '{}'),
      features: JSON.parse(r.features || '[]'),
      compliance: JSON.parse(r.compliance || '[]')
    })));
  });

  // GET /api/industry-templates/:key
  app.get('/api/industry-templates/:key', (req, res) => {
    const config = getTemplateByKey(req.params.key);
    if (!config) return errorJson(res, 'Template not found', 404);
    json(res, config);
  });

  // POST /api/industry-templates/:key/apply
  registerRoute('post', '/api/industry-templates/:key/apply', requireAuth, (req, res) => {
    const { key } = req.params;
    const { page_id } = req.body;
    if (!page_id) return errorJson(res, 'page_id is required');
    const config = getTemplateByKey(key);
    if (!config) return errorJson(res, 'Template not found', 404);
    db.prepare('UPDATE industry_templates SET page_id = ? WHERE industry_key = ? AND active = 1').run(page_id, key);
    db.prepare('UPDATE landing_page_sections SET page_id = ? WHERE industry_key = ? AND (page_id IS NULL OR page_id = ?)').run(page_id, key, '');
    const formId = U();
    db.prepare('INSERT INTO landing_page_forms (id, page_id, industry_key, form_key, form_name, form_type, fields, notify_admin) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .run(formId, page_id, key, key + '_main_form', config.name + ' Lead Form', 'lead_capture', JSON.stringify(config.form_fields.map(f => ({ name: f, label: f.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()), type: 'text', required: false }))), 1);
    const ctaIds = [];
    config.sections.forEach(s => {
      if (s.content && s.content.cta_text) {
        const ctaId = U();
        db.prepare('INSERT INTO landing_page_ctas (id, page_id, industry_key, cta_key, cta_text, cta_action, cta_url, style, position) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .run(ctaId, page_id, key, s.section_key + '_cta', s.content.cta_text, 'form_submit', s.content.cta_link || null, 'primary', s.section_type);
        ctaIds.push(ctaId);
      }
    });
    if (typeof audit === 'function') audit(req, 'template_apply', { template_key: key, page_id, form_id: formId });
    json(res, { applied: true, page_id, form_id: formId, cta_ids: ctaIds });
  });

  // ════════════════════════════════════════════════════════════════
  //  AUTH ROUTES
  // ════════════════════════════════════════════════════════════════

  // GET /api/industry-templates/:key/sections
  registerRoute('get', '/api/industry-templates/:key/sections', requireAuth, (req, res) => {
    const config = getTemplateByKey(req.params.key);
    if (!config) return errorJson(res, 'Template not found', 404);
    json(res, config.sections);
  });

  // POST /api/industry-templates/:key/sections
  registerRoute('post', '/api/industry-templates/:key/sections', requireAuth, (req, res) => {
    const { key } = req.params;
    const { section_key, section_type, title, subtitle, content, order_index, visible } = req.body;
    if (!section_key || !section_type) return errorJson(res, 'section_key and section_type are required');
    const id = U();
    db.prepare('INSERT INTO landing_page_sections (id, industry_key, section_key, section_type, title, subtitle, content, order_index, visible) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(id, key, section_key, section_type, title || '', subtitle || '', JSON.stringify(content || {}), order_index || 0, visible !== undefined ? visible : 1);
    if (typeof audit === 'function') audit(req, 'section_create', { section_id: id, industry: key });
    json(res, { id, section_key, section_type }, 201);
  });

  // PUT /api/industry-templates/sections/:id
  registerRoute('put', '/api/industry-templates/sections/:id', requireAuth, (req, res) => {
    const { title, subtitle, content, order_index, visible } = req.body;
    const section = db.prepare('SELECT * FROM landing_page_sections WHERE id = ?').get(req.params.id);
    if (!section) return errorJson(res, 'Section not found', 404);
    db.prepare('UPDATE landing_page_sections SET title = COALESCE(?, title), subtitle = COALESCE(?, subtitle), content = COALESCE(?, content), order_index = COALESCE(?, order_index), visible = COALESCE(?, visible) WHERE id = ?')
      .run(title, subtitle, content ? JSON.stringify(content) : null, order_index, visible, req.params.id);
    if (typeof audit === 'function') audit(req, 'section_update', { section_id: req.params.id });
    json(res, { updated: true });
  });

  // DELETE /api/industry-templates/sections/:id
  registerRoute('delete', '/api/industry-templates/sections/:id', requireAuth, (req, res) => {
    const result = db.prepare('DELETE FROM landing_page_sections WHERE id = ?').run(req.params.id);
    if (result.changes === 0) return errorJson(res, 'Section not found', 404);
    if (typeof audit === 'function') audit(req, 'section_delete', { section_id: req.params.id });
    json(res, { deleted: true });
  });

  // POST /api/industry-templates/:key/forms
  registerRoute('post', '/api/industry-templates/:key/forms', requireAuth, (req, res) => {
    const { key } = req.params;
    const { form_key, form_name, form_type, fields, validation_rules, auto_response, notify_admin, notification_channel, webhook_url } = req.body;
    if (!form_key || !form_name) return errorJson(res, 'form_key and form_name are required');
    const id = U();
    db.prepare('INSERT INTO landing_page_forms (id, industry_key, form_key, form_name, form_type, fields, validation_rules, auto_response, notify_admin, notification_channel, webhook_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(id, key, form_key, form_name, form_type || 'lead_capture', JSON.stringify(fields || []), JSON.stringify(validation_rules || {}), auto_response || '', notify_admin !== undefined ? notify_admin : 1, notification_channel || 'email', webhook_url || null);
    if (typeof audit === 'function') audit(req, 'form_create', { form_id: id, industry: key });
    json(res, { id, form_key, form_name }, 201);
  });

  // GET /api/industry-templates/forms/:id
  registerRoute('get', '/api/industry-templates/forms/:id', requireAuth, (req, res) => {
    const form = db.prepare('SELECT * FROM landing_page_forms WHERE id = ?').get(req.params.id);
    if (!form) return errorJson(res, 'Form not found', 404);
    json(res, { ...form, fields: JSON.parse(form.fields || '[]'), validation_rules: JSON.parse(form.validation_rules || '{}') });
  });

  // POST /api/industry-templates/:key/ctas
  registerRoute('post', '/api/industry-templates/:key/ctas', requireAuth, (req, res) => {
    const { key } = req.params;
    const { cta_key, cta_text, cta_action, cta_url, style, position, conditions, analytics_label } = req.body;
    if (!cta_key || !cta_text) return errorJson(res, 'cta_key and cta_text are required');
    const id = U();
    db.prepare('INSERT INTO landing_page_ctas (id, industry_key, cta_key, cta_text, cta_action, cta_url, style, position, conditions, analytics_label) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(id, key, cta_key, cta_text, cta_action || 'form_submit', cta_url || null, style || 'primary', position || 'hero', JSON.stringify(conditions || {}), analytics_label || null);
    if (typeof audit === 'function') audit(req, 'cta_create', { cta_id: id, industry: key });
    json(res, { id, cta_key, cta_text }, 201);
  });

  // GET /api/industry-templates/ctas
  registerRoute('get', '/api/industry-templates/ctas', requireAuth, (req, res) => {
    const { industry_key, page_id } = req.query;
    let sql = 'SELECT * FROM landing_page_ctas WHERE active = 1';
    const params = [];
    if (industry_key) { sql += ' AND industry_key = ?'; params.push(industry_key); }
    if (page_id) { sql += ' AND (page_id = ? OR page_id IS NULL)'; params.push(page_id); }
    sql += ' ORDER BY position, cta_key';
    res.json(db.prepare(sql).all(...params));
  });

  // PUT /api/industry-templates/ctas/:id
  registerRoute('put', '/api/industry-templates/ctas/:id', requireAuth, (req, res) => {
    const { cta_text, cta_action, cta_url, style, position, conditions, analytics_label, active } = req.body;
    db.prepare('UPDATE landing_page_ctas SET cta_text = COALESCE(?, cta_text), cta_action = COALESCE(?, cta_action), cta_url = COALESCE(?, cta_url), style = COALESCE(?, style), position = COALESCE(?, position), conditions = COALESCE(?, conditions), analytics_label = COALESCE(?, analytics_label), active = COALESCE(?, active) WHERE id = ?')
      .run(cta_text, cta_action, cta_url, style, position, conditions ? JSON.stringify(conditions) : null, analytics_label, active !== undefined ? (active ? 1 : 0) : null, req.params.id);
    if (typeof audit === 'function') audit(req, 'cta_update', { cta_id: req.params.id });
    json(res, { updated: true });
  });

  // POST /api/industry-templates/localizations
  registerRoute('post', '/api/industry-templates/localizations', requireAuth, (req, res) => {
    const { page_id, language_code, language_name, is_default, translations } = req.body;
    if (!language_code || !language_name) return errorJson(res, 'language_code and language_name are required');
    const id = U();
    db.prepare('INSERT INTO language_localizations (id, page_id, language_code, language_name, is_default, translations) VALUES (?, ?, ?, ?, ?, ?)')
      .run(id, page_id || null, language_code, language_name, is_default ? 1 : 0, JSON.stringify(translations || {}));
    if (typeof audit === 'function') audit(req, 'localization_create', { localization_id: id, language_code });
    json(res, { id, language_code }, 201);
  });

  // GET /api/industry-templates/localizations/:pageId
  registerRoute('get', '/api/industry-templates/localizations/:pageId', requireAuth, (req, res) => {
    const rows = db.prepare('SELECT * FROM language_localizations WHERE page_id = ? OR page_id IS NULL ORDER BY is_default DESC, language_code').all(req.params.pageId);
    res.json(rows.map(r => ({ ...r, translations: JSON.parse(r.translations || '{}') })));
  });

  // POST /api/industry-templates/leads
  registerRoute('post', '/api/industry-templates/leads', (req, res) => {
    const { page_id, industry_key, form_id, first_name, last_name, email, phone, company, designation, requirements, source, utm_source, utm_medium, utm_campaign, notes } = req.body;
    if (!email && !phone) return errorJson(res, 'email or phone is required');
    const id = U();
    db.prepare('INSERT INTO landing_page_leads (id, page_id, industry_key, form_id, first_name, last_name, email, phone, company, designation, requirements, source, utm_source, utm_medium, utm_campaign, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(id, page_id || null, industry_key || null, form_id || null, first_name || '', last_name || '', email || '', phone || '', company || '', designation || '', requirements || '', source || 'landing_page', utm_source || null, utm_medium || null, utm_campaign || null, notes || '');
    if (typeof audit === 'function') audit(req, 'lead_capture', { lead_id: id, industry: industry_key });
    json(res, { id, message: 'Lead captured successfully' }, 201);
  });

  // GET /api/industry-templates/leads
  registerRoute('get', '/api/industry-templates/leads', requireAuth, (req, res) => {
    const { page_id, industry_key, converted } = req.query;
    let sql = 'SELECT * FROM landing_page_leads WHERE 1=1';
    const params = [];
    if (page_id) { sql += ' AND page_id = ?'; params.push(page_id); }
    if (industry_key) { sql += ' AND industry_key = ?'; params.push(industry_key); }
    if (converted !== undefined) { sql += ' AND converted = ?'; params.push(converted === 'true' ? 1 : 0); }
    sql += ' ORDER BY created_at DESC LIMIT 500';
    res.json(db.prepare(sql).all(...params));
  });

  // GET /api/industry-templates/analytics/:pageId
  registerRoute('get', '/api/industry-templates/analytics/:pageId', requireAuth, (req, res) => {
    const summary = db.prepare('SELECT event_type, COUNT(*) as count FROM landing_page_analytics WHERE page_id = ? GROUP BY event_type').all(req.params.pageId);
    const recent = db.prepare('SELECT * FROM landing_page_analytics WHERE page_id = ? ORDER BY created_at DESC LIMIT 100').all(req.params.pageId);
    json(res, { summary, recent });
  });

  // POST /api/industry-templates/analytics/track
  registerRoute('post', '/api/industry-templates/analytics/track', (req, res) => {
    const { page_id, industry_key, section_id, event_type, visitor_data } = req.body;
    if (!event_type) return errorJson(res, 'event_type is required');
    const id = U();
    db.prepare('INSERT INTO landing_page_analytics (id, page_id, industry_key, section_id, event_type, visitor_data, ip_address, user_agent, referrer) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(id, page_id || null, industry_key || null, section_id || null, event_type, JSON.stringify(visitor_data || {}), req.ip || null, req.get('user-agent') || null, req.get('referer') || null);
    json(res, { id, tracked: true }, 201);
  });

  // ════════════════════════════════════════════════════════════════
  //  EXPOSE HELPERS
  // ════════════════════════════════════════════════════════════════
  if (app.locals) {
    app.locals.industryTemplates = {
      getTemplateByKey,
      getSectionsForIndustry,
      getFormFieldsForIndustry,
      getColorScheme,
      getIndiaFeatures,
      validateIndustryKey,
      generateSectionHTML,
      generateFormHTML
    };
  }
}

module.exports = { schema, seed, init, getTemplateByKey: null, getSectionsForIndustry: null, getFormFieldsForIndustry: null, getColorScheme: null };
