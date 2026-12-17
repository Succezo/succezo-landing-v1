import { useState, useEffect, useCallback, useRef, useMemo } from 'react';

/* ============================================================
   DATA DEFINITIONS
   ============================================================ */

const INDUSTRIES = [
  { key: 'it_services', name: 'IT Services', icon: '🖥️', color: '#3b82f6', category: 'Technology', examples: ['Software Development', 'Cloud Migration', 'IT Support', 'Cybersecurity'] },
  { key: 'banking_fintech', name: 'Banking & Fintech', icon: '🏦', color: '#059669', category: 'Finance', examples: ['Digital Banking', 'Payments', 'Loans', 'Investment'] },
  { key: 'healthcare_pharma', name: 'Healthcare & Pharma', icon: '🏥', color: '#dc2626', category: 'Healthcare', examples: ['Hospitals', 'Diagnostics', 'Pharmacy', 'Telemedicine'] },
  { key: 'pharma_life_sciences', name: 'Pharma & Life Sciences', icon: '💊', color: '#7c3aed', category: 'Healthcare', examples: ['Drug Discovery', 'Clinical Trials', 'Biotech', 'Vaccines'] },
  { key: 'manufacturing', name: 'Manufacturing', icon: '🏭', color: '#78716c', category: 'Manufacturing', examples: ['Auto Parts', 'Textiles', 'Electronics', 'Machinery'] },
  { key: 'renewable_energy', name: 'Renewable Energy', icon: '⚡', color: '#f59e0b', category: 'Energy', examples: ['Solar', 'Wind', 'EV Charging', 'Green Hydrogen'] },
  { key: 'ecommerce_retail', name: 'E-Commerce & Retail', icon: '🛒', color: '#f97316', category: 'Retail', examples: ['Fashion', 'Electronics', 'Groceries', 'Marketplace'] },
  { key: 'real_estate', name: 'Real Estate', icon: '🏠', color: '#0ea5e9', category: 'Real Estate', examples: ['Residential', 'Commercial', 'Plots', 'Interior'] },
  { key: 'education_edtech', name: 'Education & EdTech', icon: '📚', color: '#8b5cf6', category: 'Education', examples: ['Online Courses', 'Tutoring', 'Skill Training', 'EdTech SaaS'] },
  { key: 'agriculture_agritech', name: 'Agriculture & AgriTech', icon: '🌾', color: '#65a30d', category: 'Agriculture', examples: ['Organic Farming', 'Agri Equipment', 'Seeds', 'Dairy'] },
  { key: 'logistics_supply', name: 'Logistics & Supply Chain', icon: '🚛', color: '#0891b2', category: 'Logistics', examples: ['Freight', 'Warehousing', 'Last Mile', 'Cold Chain'] },
  { key: 'hospitality_hotels', name: 'Hospitality & Hotels', icon: '🏨', color: '#d946ef', category: 'Hospitality', examples: ['Hotels', 'Resorts', 'Homestays', 'Banquets'] },
  { key: 'tourism_travel', name: 'Tourism & Travel', icon: '✈️', color: '#06b6d4', category: 'Travel', examples: ['Travel Agency', 'Tour Packages', 'Visa Services', 'Cab Booking'] },
  { key: 'media_entertainment', name: 'Media & Entertainment', icon: '🎬', color: '#ec4899', category: 'Media', examples: ['OTT Platform', 'Music', 'Publishing', 'Gaming'] },
  { key: 'd2c_brands', name: 'D2C Brands', icon: '📦', color: '#f43f5e', category: 'Consumer', examples: ['Skincare', 'Apparel', 'Snacks', 'Wellness'] },
  { key: 'saas_cloud', name: 'SaaS & Cloud', icon: '☁️', color: '#6366f1', category: 'Software', examples: ['CRM', 'Project Management', 'HR Tech', 'DevTools'] },
  { key: 'cybersecurity', name: 'Cybersecurity', icon: '🔐', color: '#b91c1c', category: 'Security', examples: ['Threat Detection', 'SIEM', 'Pen Testing', 'Compliance'] },
  { key: 'automotive', name: 'Automotive', icon: '🚗', color: '#1d4ed8', category: 'Automotive', examples: ['Cars', 'Bikes', 'EV', 'Auto Parts'] },
  { key: 'textiles_fashion', name: 'Textiles & Fashion', icon: '👗', color: '#db2777', category: 'Fashion', examples: ['Garments', 'Fabrics', 'Ethnic Wear', 'Accessories'] },
  { key: 'gems_jewelry', name: 'Gems & Jewelry', icon: '💎', color: '#facc15', category: 'Jewelry', examples: ['Gold', 'Diamonds', 'Silver', 'Artificial'] },
  { key: 'food_beverage', name: 'Food & Beverage', icon: '🍕', color: '#ea580c', category: 'Food', examples: ['Restaurants', 'Catering', 'Beverages', 'Cloud Kitchen'] },
  { key: 'consulting_professional', name: 'Consulting & Professional Services', icon: '💼', color: '#4b5563', category: 'Consulting', examples: ['Management', 'Strategy', 'HR Consulting', 'Legal Advisory'] },
  { key: 'sports_fitness', name: 'Sports & Fitness', icon: '🏋️', color: '#16a34a', category: 'Fitness', examples: ['Gyms', 'Yoga', 'Sports Equipment', 'Nutrition'] },
  { key: 'government_digital', name: 'Government Digital', icon: '🏛️', color: '#1e40af', category: 'Government', examples: ['eGovernance', 'Citizen Services', 'Smart City', 'Digital India'] },
  { key: 'ngo_social', name: 'NGO & Social Impact', icon: '🤝', color: '#059669', category: 'NGO', examples: ['Education', 'Healthcare', 'Environment', 'Women Empowerment'] },
  { key: 'insurance', name: 'Insurance', icon: '🛡️', color: '#0284c7', category: 'Insurance', examples: ['Life Insurance', 'Health', 'Motor', 'Property'] },
  { key: 'legal_services', name: 'Legal Services', icon: '⚖️', color: '#78350f', category: 'Legal', examples: ['Corporate Law', 'Family Law', 'Property Law', 'IPR'] },
  { key: 'pet_care', name: 'Pet Care', icon: '🐾', color: '#f97316', category: 'Pet Care', examples: ['Veterinary', 'Pet Food', 'Grooming', 'Pet Sitting'] },
  { key: 'cleaning_services', name: 'Cleaning Services', icon: '🧹', color: '#0ea5e9', category: 'Cleaning Services', examples: ['Home Cleaning', 'Office', 'Deep Clean', 'Pest Control'] },
  { key: 'finance_advisory', name: 'Finance Advisory', icon: '📈', color: '#059669', category: 'Finance Advisory', examples: ['Tax Planning', 'Wealth Management', 'Mutual Funds', 'Retirement'] },
  { key: 'events_entertainment', name: 'Events & Entertainment', icon: '🎉', color: '#9333ea', category: 'Events', examples: ['Weddings', 'Corporate Events', 'Concerts', 'Exhibitions'] },
  { key: 'beauty_wellness', name: 'Beauty & Wellness', icon: '💅', color: '#ec4899', category: 'Beauty', examples: ['Salons', 'Spas', 'Cosmetics', 'Med Spa'] },
  { key: 'photography', name: 'Photography', icon: '📷', color: '#475569', category: 'Photography', examples: ['Wedding', 'Commercial', 'Fashion', 'Product'] },
  { key: 'coaching_training', name: 'Coaching & Training', icon: '🎓', color: '#7c3aed', category: 'Coaching', examples: ['UPSC Coaching', 'Coding Bootcamp', 'Language', 'Soft Skills'] },
  { key: 'web3_blockchain', name: 'Web3 & Blockchain', icon: '🔗', color: '#6366f1', category: 'Web3', examples: ['DeFi', 'NFTs', 'Smart Contracts', 'Token Development'] },
  { key: 'recruitment_hr', name: 'Recruitment & HR', icon: '👥', color: '#10b981', category: 'Recruitment', examples: ['Job Board', 'Staffing', 'HR Tech', 'Background Check'] },
  { key: 'construction', name: 'Construction', icon: '🏗️', color: '#78716c', category: 'Construction', examples: ['Residential', 'Commercial', 'Infrastructure', 'Renovation'] },
  { key: 'interior_design', name: 'Interior Design', icon: '🛋️', color: '#a855f7', category: 'Interior Design', examples: ['Home', 'Office', 'Modular Kitchen', 'Smart Home'] },
  { key: 'home_services', name: 'Home Services', icon: '🔧', color: '#0d9488', category: 'Home Services', examples: ['Plumbing', 'Electrical', 'AC Repair', 'Carpentry'] },
  { key: 'social_impact', name: 'Social Impact', icon: '🌍', color: '#16a34a', category: 'Social Impact', examples: ['Climate Action', 'Education for All', 'Rural Development', 'Disaster Relief'] },
];

const UNIVERSAL_FEATURES = [
  { key: 'multi_language', label: 'Multi-Language Support', description: 'Auto-translate content across 14+ Indian languages' },
  { key: 'whatsapp_integration', label: 'WhatsApp Integration', description: 'Lead notifications & chat via WhatsApp Business API' },
  { key: 'upi_payment', label: 'UPI Payment Gateway', description: 'Accept UPI, cards, wallets, and net banking' },
  { key: 'gst_compliance', label: 'GST Compliance', description: 'Auto-calculate GST on invoices and forms' },
  { key: 'google_maps', label: 'Google Maps Embed', description: 'Embedded location map with directions' },
  { key: 'mobile_first', label: 'Mobile-First Design', description: 'Responsive layout optimised for mobile users' },
  { key: 'speed_optimization', label: 'Speed Optimization', description: 'Lazy loading, CDN, and image compression' },
  { key: 'helpline_display', label: 'Helpline Display', description: 'Toll-free number prominently shown' },
  { key: 'social_media_links', label: 'Social Media Links', description: 'LinkedIn, Instagram, YouTube, Twitter links' },
  { key: 'dark_mode', label: 'Dark Mode', description: 'Automatic dark/light theme toggle' },
];

const SECTION_TYPES = [
  { key: 'hero', label: 'Hero Banner', icon: '🖼️', description: 'Full-width hero with headline, subtext and CTA buttons' },
  { key: 'services_grid', label: 'Services Grid', icon: '🧩', description: 'Grid of service cards with icons' },
  { key: 'about', label: 'About Us', icon: '📋', description: 'Company description with image' },
  { key: 'testimonials', label: 'Testimonials', icon: '💬', description: 'Customer reviews carousel with star ratings' },
  { key: 'stats_metrics', label: 'Stats & Metrics', icon: '📊', description: 'Animated counter section (clients, projects, etc.)' },
  { key: 'team', label: 'Team', icon: '👨‍💼', description: 'Team member cards with avatars and bios' },
  { key: 'faq', label: 'FAQ', icon: '❓', description: 'Accordion-style frequently asked questions' },
  { key: 'cta_banner', label: 'CTA Banner', icon: '📣', description: 'Call-to-action banner with button' },
  { key: 'contact_form', label: 'Contact Form', icon: '📝', description: 'Lead capture contact form' },
  { key: 'gallery', label: 'Gallery', icon: '🖼️', description: 'Image grid gallery' },
  { key: 'pricing', label: 'Pricing', icon: '💰', description: '3-tier pricing comparison table' },
  { key: 'blog_news', label: 'Blog & News', icon: '📰', description: 'Latest articles and blog posts' },
  { key: 'client_logos', label: 'Client Logos', icon: '🏢', description: 'Logo wall of clients/partners' },
  { key: 'map_location', label: 'Map Location', icon: '🗺️', description: 'Embedded Google Maps with address' },
  { key: 'footer', label: 'Footer', icon: '📎', description: 'Site footer with links and copyright' },
  { key: 'calculator', label: 'Calculator', icon: '🧮', description: 'Interactive calculator (EMI, SIP, etc.)' },
  { key: 'countdown', label: 'Countdown Timer', icon: '⏱️', description: 'Flash sale / event countdown' },
  { key: 'video_section', label: 'Video Section', icon: '🎥', description: 'Video embed with thumbnail' },
  { key: 'product_catalog', label: 'Product Catalog', icon: '📦', description: 'Product grid with price and rating' },
  { key: 'booking_calendar', label: 'Booking Calendar', icon: '📅', description: 'Appointment booking calendar' },
  { key: 'tracking_widget', label: 'Tracking Widget', icon: '📍', description: 'Order/ticket tracking input' },
  { key: 'chat_widget', label: 'Chat Widget', icon: '💬', description: 'Floating live chat bubble' },
  { key: 'compliance_badges', label: 'Compliance Badges', icon: '🏅', description: 'Certification and trust badges' },
  { key: 'career_portal', label: 'Career Portal', icon: '💼', description: 'Job listing grid with apply buttons' },
  { key: 'impact_dashboard', label: 'Impact Dashboard', icon: '📈', description: 'Social/environmental impact metrics' },
  { key: 'legal_documents', label: 'Legal Documents', icon: '📄', description: 'Terms, privacy policy, policies' },
  { key: 'virtual_tour', label: 'Virtual Tour', icon: '🧭', description: '360° virtual tour viewer' },
  { key: 'comparison_table', label: 'Comparison Table', icon: '📋', description: 'Feature comparison table' },
  { key: 'notifications', label: 'Notifications', icon: '🔔', description: 'Alert/notification banner' },
  { key: 'language_selector', label: 'Language Selector', icon: '🌐', description: 'Language switcher dropdown' },
  { key: 'search_bar', label: 'Search Bar', icon: '🔍', description: 'Site-wide search input' },
  { key: 'wishlist_cart', label: 'Wishlist & Cart', icon: '🛒', description: 'Product wishlist and cart summary' },
  { key: 'subscription_cta', label: 'Subscription CTA', icon: '📬', description: 'Newsletter subscription form' },
  { key: 'donation_form', label: 'Donation Form', icon: '❤️', description: 'Donation form with amount options' },
  { key: 'government_service', label: 'Government Service', icon: '🏛️', description: 'Citizen service application flow' },
  { key: 'emergency_banner', label: 'Emergency Banner', icon: '🚨', description: 'Red emergency alert banner' },
];

const FORM_FIELD_TYPES = [
  { key: 'text', label: 'Text Input', description: 'Single-line text field' },
  { key: 'email', label: 'Email', description: 'Email address with validation' },
  { key: 'phone', label: 'Phone Number', description: 'Phone with Indian number format' },
  { key: 'number', label: 'Number', description: 'Numeric input with min/max' },
  { key: 'date', label: 'Date', description: 'Date picker' },
  { key: 'select', label: 'Dropdown', description: 'Single-select dropdown' },
  { key: 'multiselect', label: 'Multi-Select', description: 'Multiple selection dropdown' },
  { key: 'radio', label: 'Radio Buttons', description: 'Single-choice radio group' },
  { key: 'checkbox', label: 'Checkbox', description: 'Single or multi checkbox' },
  { key: 'textarea', label: 'Text Area', description: 'Multi-line text input' },
  { key: 'file', label: 'File Upload', description: 'File attachment upload' },
  { key: 'url', label: 'URL', description: 'Website URL input' },
  { key: 'range', label: 'Range Slider', description: 'Numeric range slider' },
  { key: 'otp', label: 'OTP', description: 'One-time password input' },
];

const LANGUAGES = [
  { code: 'en', name: 'English', active: true },
  { code: 'hi', name: 'Hindi (हिन्दी)', active: true },
  { code: 'ta', name: 'Tamil (தமிழ்)', active: false },
  { code: 'te', name: 'Telugu (తెలుగు)', active: false },
  { code: 'bn', name: 'Bengali (বাংলা)', active: false },
  { code: 'mr', name: 'Marathi (मराठी)', active: false },
  { code: 'gu', name: 'Gujarati (ગુજરાતી)', active: false },
  { code: 'kn', name: 'Kannada (ಕನ್ನಡ)', active: false },
  { code: 'ml', name: 'Malayalam (മലയാളം)', active: false },
  { code: 'pa', name: 'Punjabi (ਪੰਜਾਬੀ)', active: false },
  { code: 'or', name: 'Odia (ଓଡ଼ିଆ)', active: false },
  { code: 'as', name: 'Assamese (অসমীয়া)', active: false },
  { code: 'ur', name: 'Urdu (اردو)', active: false },
  { code: 'es', name: 'Spanish (Español)', active: false },
];

/* ============================================================
   HELPER FUNCTIONS
   ============================================================ */

function generateId() {
  return 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
}

function getDefaultSections(industryKey) {
  const base = [
    { id: generateId(), section_key: 'hero', section_type: 'hero', title: 'Welcome to Our Website', subtitle: 'Building Excellence Together', content: { headline: 'Leading the Industry', subtext: 'Trusted by 10,000+ clients across India' }, order_index: 0, visible: true, media_urls: [], cta_buttons: [{ cta_key: 'hero_cta', cta_text: 'Get Started', cta_action: 'scroll_to', cta_url: '#contact', style: 'primary' }], form_fields: [], styling: { bgGradient: 'from-blue-600 to-blue-800' } },
    { id: generateId(), section_key: 'about', section_type: 'about', title: 'About Us', subtitle: 'Our Story & Vision', content: { description: 'With over 15 years of experience, we have been delivering exceptional services to clients across India. Our mission is to provide innovative solutions that drive growth and efficiency.' }, order_index: 1, visible: true, media_urls: [], cta_buttons: [], form_fields: [], styling: { layout: 'left' } },
    { id: generateId(), section_key: 'stats', section_type: 'stats_metrics', title: 'Our Achievements', subtitle: 'Numbers That Matter', content: { metrics: [{ label: 'Years Experience', value: '15+' }, { label: 'Happy Clients', value: '10K+' }, { label: 'Projects Done', value: '2500+' }, { label: 'Team Members', value: '200+' }] }, order_index: 2, visible: true, media_urls: [], cta_buttons: [], form_fields: [], styling: {} },
    { id: generateId(), section_key: 'services', section_type: 'services_grid', title: 'Our Services', subtitle: 'What We Offer', content: { services: [{ icon: '⚡', title: 'Fast Delivery', desc: 'Quick turnaround on all projects' }, { icon: '🔒', title: 'Secure', desc: 'Enterprise-grade security' }, { icon: '💬', title: '24/7 Support', desc: 'Round the clock assistance' }, { icon: '💰', title: 'Best Prices', desc: 'Competitive pricing guaranteed' }] }, order_index: 3, visible: true, media_urls: [], cta_buttons: [], form_fields: [], styling: { columns: 4 } },
    { id: generateId(), section_key: 'testimonials', section_type: 'testimonials', title: 'What Our Clients Say', subtitle: 'Real Reviews', content: { reviews: [{ name: 'Rajesh Kumar', role: 'CEO, TechSol India', rating: 5, text: 'Outstanding service!' }, { name: 'Priya Sharma', role: 'Director, GreenLeaf Ltd', rating: 5, text: 'Professional team.' }, { name: 'Amit Patel', role: 'CTO, DataWave', rating: 4, text: 'Reliable and cost-effective.' }] }, order_index: 4, visible: true, media_urls: [], cta_buttons: [], form_fields: [], styling: {} },
    { id: generateId(), section_key: 'contact', section_type: 'contact_form', title: 'Get In Touch', subtitle: 'We\'d Love to Hear From You', content: {}, order_index: 5, visible: true, media_urls: [], cta_buttons: [{ cta_key: 'submit_contact', cta_text: 'Send Message', cta_action: 'form_submit', style: 'primary' }], form_fields: [], styling: {} },
    { id: generateId(), section_key: 'faq', section_type: 'faq', title: 'Frequently Asked Questions', subtitle: 'Quick Answers', content: { questions: [{ q: 'What are your business hours?', a: 'Monday to Saturday, 9:00 AM to 7:00 PM IST.' }, { q: 'Do you offer free consultation?', a: 'Yes! First consultation is absolutely free.' }, { q: 'What payment methods do you accept?', a: 'UPI, cards, net banking, and EMI options.' }] }, order_index: 6, visible: true, media_urls: [], cta_buttons: [], form_fields: [], styling: {} },
    { id: generateId(), section_key: 'footer', section_type: 'footer', title: '', subtitle: '', content: {}, order_index: 7, visible: true, media_urls: [], cta_buttons: [], form_fields: [], styling: {} },
  ];

  const overrides = {
    ecommerce_retail: [
      { ...base[0], id: generateId(), title: 'Flash Sale — Up to 70% Off', subtitle: 'Limited Time | Free Shipping on Orders Above ₹999', content: { headline: 'Mega Sale is Live!', subtext: 'Top brands at unbeatable prices', saleEnd: Date.now() + 86400000 }, cta_buttons: [{ cta_key: 'shop_now', cta_text: 'Shop Now', cta_action: 'redirect_url', cta_url: '#products', style: 'primary' }] },
      { id: generateId(), section_key: 'search', section_type: 'search_bar', title: '', subtitle: '', content: {}, order_index: 1, visible: true, media_urls: [], cta_buttons: [], form_fields: [], styling: {} },
      { id: generateId(), section_key: 'countdown', section_type: 'countdown', title: '⏰ Flash Sale Ends In', subtitle: '', content: { targetDate: Date.now() + 86400000 }, order_index: 2, visible: true, media_urls: [], cta_buttons: [], form_fields: [], styling: {} },
      { id: generateId(), section_key: 'products', section_type: 'product_catalog', title: 'Trending Products', subtitle: 'Best Sellers', content: { products: [{ name: 'Wireless Earbuds', price: '₹1,999', originalPrice: '₹4,999', rating: 4.5 }, { name: 'Smart Watch', price: '₹2,499', originalPrice: '₹5,999', rating: 4.3 }, { name: 'Yoga Mat', price: '₹599', originalPrice: '₹1,299', rating: 4.7 }, { name: 'Bluetooth Speaker', price: '₹1,299', originalPrice: '₹2,999', rating: 4.4 }] }, order_index: 3, visible: true, media_urls: [], cta_buttons: [], form_fields: [], styling: {} },
      { id: generateId(), section_key: 'cart', section_type: 'wishlist_cart', title: '', subtitle: '', content: {}, order_index: 4, visible: true, media_urls: [], cta_buttons: [], form_fields: [], styling: {} },
      ...base.slice(3),
    ],
    banking_fintech: [
      { ...base[0], id: generateId(), title: 'Secure Banking for the Digital Age', subtitle: 'Open Account in 5 Minutes | Zero Paperwork', content: { headline: 'Banking Made Simple', subtext: 'Join 5M+ happy customers' } },
      { id: generateId(), section_key: 'calculator', section_type: 'calculator', title: 'EMI Calculator', subtitle: 'Plan Your Loan', content: { calculatorType: 'emi' }, order_index: 1, visible: true, media_urls: [], cta_buttons: [], form_fields: [], styling: {} },
      { id: generateId(), section_key: 'badges', section_type: 'compliance_badges', title: 'Trusted & Regulated', subtitle: '', content: { badges: ['RBI Approved', 'ISO 27001', '256-bit SSL', 'Two-Factor Auth'] }, order_index: 2, visible: true, media_urls: [], cta_buttons: [], form_fields: [], styling: {} },
      { id: generateId(), section_key: 'account', section_type: 'contact_form', title: 'Open an Account', subtitle: 'Start in 3 Easy Steps', content: {}, order_index: 3, visible: true, media_urls: [], cta_buttons: [], form_fields: [], styling: {} },
      ...base.slice(3),
    ],
    healthcare_pharma: [
      { ...base[0], id: generateId(), title: 'Your Health, Our Priority', subtitle: 'Book Appointment | Teleconsultation Available', content: { headline: 'Quality Healthcare at Your Doorstep', subtext: '500+ specialist doctors | NABH accredited' } },
      { id: generateId(), section_key: 'emergency', section_type: 'emergency_banner', title: '🚨 Emergency?', subtitle: 'Call 24x7 helpline', content: { number: '108', message: 'Ambulance available in 15 minutes' }, order_index: 1, visible: true, media_urls: [], cta_buttons: [], form_fields: [], styling: {} },
      { id: generateId(), section_key: 'booking', section_type: 'booking_calendar', title: 'Book an Appointment', subtitle: 'Choose Date & Doctor', content: {}, order_index: 2, visible: true, media_urls: [], cta_buttons: [], form_fields: [], styling: {} },
      { id: generateId(), section_key: 'services', section_type: 'services_grid', title: 'Our Specialities', subtitle: 'World-class care', content: { services: [{ icon: '🫀', title: 'Cardiology', desc: 'Advanced heart care' }, { icon: '🧠', title: 'Neurology', desc: 'Brain & spine specialists' }, { icon: '🦴', title: 'Orthopedics', desc: 'Bone & joint care' }, { icon: '👶', title: 'Pediatrics', desc: 'Child health experts' }] }, order_index: 3, visible: true, media_urls: [], cta_buttons: [], form_fields: [], styling: { columns: 4 } },
      { id: generateId(), section_key: 'packages', section_type: 'pricing', title: 'Health Packages', subtitle: 'Affordable preventive care', content: { plans: [{ name: 'Basic Health', price: '₹999', features: ['Full Body Checkup', 'Blood Tests', 'ECG'] }, { name: 'Premium', price: '₹2,499', features: ['All Basic + MRI', 'Specialist Consult', 'Diet Plan'] }, { name: 'Family', price: '₹4,999', features: ['4 Members', 'All Tests', 'Home Collection'] }] }, order_index: 4, visible: true, media_urls: [], cta_buttons: [], form_fields: [], styling: {} },
      ...base.slice(4),
    ],
    real_estate: [
      { ...base[0], id: generateId(), title: 'Find Your Dream Home', subtitle: 'Premium Properties in Prime Locations', content: { headline: 'Luxury Living Redefined', subtext: 'Explore 200+ properties across Mumbai, Bangalore, Delhi' } },
      { id: generateId(), section_key: 'gallery', section_type: 'gallery', title: 'Property Gallery', subtitle: 'Virtual Tour Images', content: {}, order_index: 1, visible: true, media_urls: [], cta_buttons: [], form_fields: [], styling: {} },
      { id: generateId(), section_key: 'tour', section_type: 'virtual_tour', title: 'Virtual Tour', subtitle: '360° Walkthrough', content: {}, order_index: 2, visible: true, media_urls: [], cta_buttons: [], form_fields: [], styling: {} },
      { id: generateId(), section_key: 'map', section_type: 'map_location', title: 'Location', subtitle: 'Visit Our Site', content: { address: 'MG Road, Bangalore, Karnataka 560001' }, order_index: 3, visible: true, media_urls: [], cta_buttons: [], form_fields: [], styling: {} },
      { id: generateId(), section_key: 'properties', section_type: 'product_catalog', title: 'Featured Properties', subtitle: 'Handpicked for you', content: { products: [{ name: '3BHK Villa in Whitefield', price: '₹2.5 Cr', rating: 4.8 }, { name: '2BHK in Koramangala', price: '₹1.2 Cr', rating: 4.5 }, { name: '4BHK Penthouse', price: '₹5 Cr', rating: 4.9 }] }, order_index: 4, visible: true, media_urls: [], cta_buttons: [], form_fields: [], styling: {} },
      { id: generateId(), section_key: 'comparison', section_type: 'comparison_table', title: 'Compare Projects', subtitle: 'Side by Side', content: {}, order_index: 5, visible: true, media_urls: [], cta_buttons: [], form_fields: [], styling: {} },
      { id: generateId(), section_key: 'cta', section_type: 'cta_banner', title: 'Ready to Move In?', subtitle: 'Schedule a site visit today', content: {}, order_index: 6, visible: true, media_urls: [], cta_buttons: [{ cta_key: 'schedule', cta_text: 'Schedule Visit', cta_action: 'form_submit', style: 'primary' }], form_fields: [], styling: {} },
      ...base.slice(7),
    ],
    government_digital: [
      { ...base[0], id: generateId(), title: 'Digital India Portal', subtitle: 'Access 100+ Government Services Online', content: { headline: 'सरकारी सेवाएँ ऑनलाइन', subtext: 'Fast, transparent, and hassle-free' } },
      { id: generateId(), section_key: 'services', section_type: 'government_service', title: 'Popular Services', subtitle: 'Most Used', content: {}, order_index: 1, visible: true, media_urls: [], cta_buttons: [], form_fields: [], styling: {} },
      { id: generateId(), section_key: 'tracker', section_type: 'tracking_widget', title: 'Track Application Status', subtitle: 'Enter your Application ID', content: {}, order_index: 2, visible: true, media_urls: [], cta_buttons: [], form_fields: [], styling: {} },
      { id: generateId(), section_key: 'lang', section_type: 'language_selector', title: '', subtitle: '', content: {}, order_index: 3, visible: true, media_urls: [], cta_buttons: [], form_fields: [], styling: {} },
      { id: generateId(), section_key: 'helpline', section_type: 'notifications', title: 'Helpline', subtitle: 'Call 1070 for immediate assistance', content: {}, order_index: 4, visible: true, media_urls: [], cta_buttons: [], form_fields: [], styling: {} },
      { id: generateId(), section_key: 'grievance', section_type: 'contact_form', title: 'Lodge a Grievance', subtitle: 'We will resolve within 7 days', content: {}, order_index: 5, visible: true, media_urls: [], cta_buttons: [], form_fields: [], styling: {} },
      ...base.slice(5),
    ],
  };

  if (overrides[industryKey]) return overrides[industryKey];
  return base;
}

function getDefaultCTAs(industryKey) {
  const defaults = [
    { id: generateId(), cta_key: 'primary', cta_text: 'Get Started', cta_action: 'scroll_to', cta_url: '#contact', style: 'primary', position: 'hero', active: true },
    { id: generateId(), cta_key: 'secondary', cta_text: 'Learn More', cta_action: 'scroll_to', cta_url: '#about', style: 'outline', position: 'middle', active: true },
    { id: generateId(), cta_key: 'whatsapp', cta_text: 'Chat on WhatsApp', cta_action: 'whatsapp', cta_url: 'https://wa.me/919999999999', style: 'accent', position: 'floating', active: true },
  ];
  const extra = {
    ecommerce_retail: [{ id: generateId(), cta_key: 'shop_now', cta_text: 'Shop Now', cta_action: 'redirect_url', cta_url: '#products', style: 'primary', position: 'hero', active: true }],
    healthcare_pharma: [{ id: generateId(), cta_key: 'book', cta_text: 'Book Appointment', cta_action: 'form_submit', cta_url: '', style: 'primary', position: 'hero', active: true }],
    real_estate: [{ id: generateId(), cta_key: 'visit', cta_text: 'Schedule Site Visit', cta_action: 'form_submit', cta_url: '', style: 'primary', position: 'hero', active: true }],
    education_edtech: [{ id: generateId(), cta_key: 'enroll', cta_text: 'Enroll Now', cta_action: 'form_submit', cta_url: '', style: 'primary', position: 'hero', active: true }],
    finance_advisory: [{ id: generateId(), cta_key: 'consult', cta_text: 'Free Consultation', cta_action: 'form_submit', cta_url: '', style: 'primary', position: 'hero', active: true }],
    government_digital: [{ id: generateId(), cta_key: 'apply', cta_text: 'Apply Now', cta_action: 'form_submit', cta_url: '', style: 'primary', position: 'hero', active: true }],
  };
  return [...defaults, ...(extra[industryKey] || [])];
}

function getDefaultFormFields(industryKey) {
  const base = [
    { field_key: 'name', label: 'Full Name', type: 'text', placeholder: 'Enter your full name', required: true, options: [] },
    { field_key: 'email', label: 'Email Address', type: 'email', placeholder: 'your@email.com', required: true, options: [] },
    { field_key: 'phone', label: 'Phone Number', type: 'phone', placeholder: '+91 98765 43210', required: true, options: [] },
  ];
  const extra = {
    it_services: [...base, { field_key: 'company', label: 'Company', type: 'text', placeholder: 'Your company', required: false, options: [] }, { field_key: 'service_interest', label: 'Service', type: 'select', placeholder: 'Select', required: true, options: ['Web Development', 'Mobile App', 'Cloud', 'DevOps'] }, { field_key: 'budget', label: 'Budget', type: 'select', placeholder: 'Select', required: false, options: ['₹1L-5L', '₹5L-20L', '₹20L-50L', '₹50L+'] }],
    banking_fintech: [...base, { field_key: 'account_type', label: 'Account Type', type: 'radio', placeholder: '', required: true, options: ['Savings', 'Current', 'NRE/NRO'] }, { field_key: 'income', label: 'Income Range', type: 'select', placeholder: 'Select', required: false, options: ['< ₹5L', '₹5L-10L', '₹10L-25L', '> ₹25L'] }],
    healthcare_pharma: [...base, { field_key: 'specialty', label: 'Specialty', type: 'select', placeholder: 'Select', required: true, options: ['General', 'Cardiology', 'Orthopedics', 'Pediatrics'] }, { field_key: 'date', label: 'Preferred Date', type: 'date', placeholder: '', required: false, options: [] }, { field_key: 'symptoms', label: 'Symptoms', type: 'textarea', placeholder: 'Brief description', required: false, options: [] }],
    real_estate: [...base, { field_key: 'project', label: 'Project Interest', type: 'select', placeholder: 'Select', required: true, options: ['Residential', 'Commercial', 'Plots', 'Villa'] }, { field_key: 'budget', label: 'Budget', type: 'select', placeholder: 'Select', required: true, options: ['₹50L-1Cr', '₹1Cr-2Cr', '₹2Cr-5Cr', '₹5Cr+'] }],
    education_edtech: [...base, { field_key: 'course', label: 'Course', type: 'select', placeholder: 'Select', required: true, options: ['Web Dev', 'Data Science', 'Digital Marketing', 'UI/UX'] }, { field_key: 'level', label: 'Level', type: 'radio', placeholder: '', required: false, options: ['Beginner', 'Intermediate', 'Advanced'] }],
    recruitment_hr: [...base, { field_key: 'resume', label: 'Resume', type: 'file', placeholder: 'PDF only', required: true, options: [] }, { field_key: 'position', label: 'Position', type: 'select', placeholder: 'Select', required: true, options: ['Engineer', 'PM', 'Designer', 'Marketing'] }],
    finance_advisory: [...base, { field_key: 'service', label: 'Service Needed', type: 'select', placeholder: 'Select', required: true, options: ['Tax Planning', 'Wealth Mgmt', 'Retirement', 'Insurance'] }],
  };
  return extra[industryKey] || base;
}

/* ============================================================
   SUB-COMPONENTS
   ============================================================ */

function FlashCountdown({ target }) {
  const [timeLeft, setTimeLeft] = useState(() => Math.max(0, Math.floor((target - Date.now()) / 1000)));
  useEffect(() => {
    const interval = setInterval(() => {
      const t = Math.max(0, Math.floor((target - Date.now()) / 1000));
      setTimeLeft(t);
      if (t <= 0) clearInterval(interval);
    }, 1000);
    return () => clearInterval(interval);
  }, [target]);
  const d = Math.floor(timeLeft / 86400); const h = Math.floor((timeLeft % 86400) / 3600);
  const m = Math.floor((timeLeft % 3600) / 60); const s = timeLeft % 60;
  return (
    <div className="flex gap-2 justify-center mt-3">
      {[{ v: d, l: 'Days' }, { v: h, l: 'Hrs' }, { v: m, l: 'Min' }, { v: s, l: 'Sec' }].map((u, i) => (
        <div key={i} className="bg-white/20 rounded-lg px-3 py-2 text-center min-w-[3rem]">
          <p className="text-xl font-bold">{String(u.v).padStart(2, '0')}</p>
          <p className="text-[10px] uppercase opacity-80">{u.l}</p>
        </div>
      ))}
    </div>
  );
}

function EMICalculatorPreview() {
  const [amount, setAmount] = useState(1000000);
  const [rate, setRate] = useState(8.5);
  const [tenure, setTenure] = useState(20);
  const monthlyRate = rate / 1200;
  const emi = monthlyRate > 0 ? (amount * monthlyRate * Math.pow(1 + monthlyRate, tenure * 12)) / (Math.pow(1 + monthlyRate, tenure * 12) - 1) : 0;
  const total = emi * tenure * 12;
  return (
    <div className="bg-white py-12 px-6">
      <h2 className="text-2xl font-bold text-gray-900 text-center mb-2">EMI Calculator</h2>
      <p className="text-gray-500 text-center mb-8 text-sm">Plan your loan with instant estimates</p>
      <div className="max-w-md mx-auto bg-gray-50 rounded-xl p-6 border border-gray-200">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Loan Amount: ₹{amount.toLocaleString('en-IN')}</label>
            <input type="range" min="100000" max="10000000" step="50000" value={amount} onChange={e => setAmount(Number(e.target.value))} className="w-full" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Interest Rate: {rate}%</label>
            <input type="range" min="6" max="18" step="0.1" value={rate} onChange={e => setRate(Number(e.target.value))} className="w-full" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Tenure: {tenure} years</label>
            <input type="range" min="1" max="30" value={tenure} onChange={e => setTenure(Number(e.target.value))} className="w-full" />
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="bg-blue-50 rounded-lg p-3 text-center">
            <p className="text-xs text-gray-500">Monthly EMI</p>
            <p className="text-lg font-bold text-blue-600">₹{Math.round(emi).toLocaleString('en-IN')}</p>
          </div>
          <div className="bg-gray-100 rounded-lg p-3 text-center">
            <p className="text-xs text-gray-500">Total Interest</p>
            <p className="text-lg font-bold text-gray-700">₹{Math.round(total - amount).toLocaleString('en-IN')}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function renderPreviewSection(section, industry) {
  const def = { company: industry.name, phone: '+91 90000 00000', address: 'India' };
  const now = new Date();

  switch (section.section_type) {
    case 'hero':
      return (
        <div className={`bg-gradient-to-r ${section.styling?.bgGradient || 'from-blue-600 to-blue-800'} text-white py-16 md:py-24 px-6 text-center`}>
          <h1 className="text-3xl md:text-5xl font-bold mb-4">{section.title || def.company}</h1>
          {section.subtitle && <p className="text-lg text-blue-100 mb-6">{section.subtitle}</p>}
          {section.content?.headline && <p className="text-2xl md:text-3xl font-semibold mb-2">{section.content.headline}</p>}
          {section.content?.subtext && <p className="text-blue-200 mb-8">{section.content.subtext}</p>}
          <div className="flex flex-wrap gap-3 justify-center">
            {section.cta_buttons?.map(btn => (
              <a key={btn.cta_key} href={btn.cta_url} className={`px-6 py-3 rounded-lg font-medium text-sm ${btn.style === 'primary' ? 'bg-white text-blue-600' : btn.style === 'outline' ? 'border-2 border-white' : 'bg-blue-500'}`}>{btn.cta_text}</a>
            ))}
          </div>
          {section.content?.saleEnd && <div className="mt-8"><FlashCountdown target={section.content.saleEnd} /></div>}
        </div>
      );
    case 'about':
      return (
        <div className="py-12 md:py-16 px-6">
          <div className="flex flex-col md:flex-row gap-8 items-center max-w-4xl mx-auto">
            <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-4xl flex-shrink-0">{industry.icon}</div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">{section.title}</h2>
              {section.subtitle && <p className="text-blue-600 font-medium mb-3">{section.subtitle}</p>}
              <p className="text-gray-600 leading-relaxed">{section.content?.description || `${def.company} is a leading provider in the ${industry.name} sector, committed to delivering excellence and innovation across India.`}</p>
            </div>
          </div>
        </div>
      );
    case 'stats_metrics': {
      const metrics = section.content?.metrics || [{ label: 'Clients', value: '10K+' }, { label: 'Projects', value: '2500+' }, { label: 'Experience', value: '15+ Years' }, { label: 'Awards', value: '50+' }];
      return (
        <div className="bg-gray-50 py-12 px-6">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-8">{section.title}</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
            {metrics.map((m, i) => (
              <div key={i} className="bg-white rounded-xl p-6 text-center shadow-sm">
                <p className="text-3xl font-bold text-blue-600 mb-1">{m.value}</p>
                <p className="text-sm text-gray-500">{m.label}</p>
              </div>
            ))}
          </div>
        </div>
      );
    }
    case 'services_grid': {
      const services = section.content?.services || [{ icon: '⚡', title: 'Quality', desc: 'Best solutions' }, { icon: '🔒', title: 'Secure', desc: 'Enterprise-grade' }, { icon: '💬', title: 'Support', desc: '24/7 assistance' }, { icon: '💰', title: 'Pricing', desc: 'Transparent rates' }];
      return (
        <div className="py-12 md:py-16 px-6">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-2">{section.title}</h2>
          {section.subtitle && <p className="text-gray-500 text-center mb-8">{section.subtitle}</p>}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
            {services.map((s, i) => (
              <div key={i} className="bg-gray-50 rounded-xl p-5 text-center hover:shadow-md transition">
                <span className="text-4xl block mb-3">{s.icon}</span>
                <h3 className="font-semibold text-gray-900 text-sm mb-1">{s.title}</h3>
                <p className="text-xs text-gray-500">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      );
    }
    case 'testimonials': {
      const reviews = section.content?.reviews || [{ name: 'Rajesh K.', role: 'CEO, TechSol', rating: 5, text: 'Excellent service!' }, { name: 'Priya S.', role: 'Director, GreenLeaf', rating: 5, text: 'Highly recommended.' }, { name: 'Amit P.', role: 'CTO, DataWave', rating: 4, text: 'Great team.' }];
      return (
        <div className="bg-white py-12 md:py-16 px-6">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-8">{section.title}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-4xl mx-auto">
            {reviews.map((r, i) => (
              <div key={i} className="bg-gray-50 rounded-xl p-5 border border-gray-100">
                <div className="flex mb-2">{'⭐'.repeat(r.rating)}</div>
                <p className="text-sm text-gray-600 italic mb-3">"{r.text}"</p>
                <p className="font-medium text-sm text-gray-900">{r.name}</p>
                <p className="text-xs text-gray-400">{r.role}</p>
              </div>
            ))}
          </div>
        </div>
      );
    }
    case 'cta_banner':
      return (
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white py-12 px-6 text-center">
          <h2 className="text-2xl md:text-3xl font-bold mb-3">{section.title}</h2>
          {section.subtitle && <p className="text-blue-100 mb-6">{section.subtitle}</p>}
          {section.cta_buttons?.map(btn => <a key={btn.cta_key} href={btn.cta_url} className="inline-block px-8 py-3 bg-white text-blue-600 rounded-lg font-medium hover:bg-blue-50">{btn.cta_text}</a>)}
        </div>
      );
    case 'contact_form': {
      const fields = section.form_fields?.length > 0 ? section.form_fields : [{ label: 'Full Name', type: 'text' }, { label: 'Email', type: 'email' }, { label: 'Phone', type: 'phone' }, { label: 'Message', type: 'textarea' }];
      return (
        <div className="bg-white py-12 md:py-16 px-6">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-2">{section.title}</h2>
          {section.subtitle && <p className="text-gray-500 text-center mb-6">{section.subtitle}</p>}
          <div className="max-w-md mx-auto space-y-3">
            {fields.map((field, i) => (
              <div key={i}>
                <label className="block text-xs font-medium text-gray-500 mb-1">{field.label}</label>
                {field.type === 'textarea' ? <textarea placeholder={field.placeholder || `Enter ${field.label}`} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none h-24" /> : <input type={field.type} placeholder={field.placeholder || `Enter ${field.label}`} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none" />}
              </div>
            ))}
            <button className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 text-sm">Send Message</button>
          </div>
        </div>
      );
    }
    case 'faq': {
      const questions = section.content?.questions || [{ q: 'What are your hours?', a: 'Mon-Sat, 9AM-7PM' }, { q: 'Do you offer free quotes?', a: 'Yes!' }, { q: 'Service area?', a: 'Pan-India' }];
      return (
        <div className="bg-gray-50 py-12 md:py-16 px-6">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-8">{section.title}</h2>
          <div className="max-w-2xl mx-auto space-y-3">
            {questions.map((qa, i) => (
              <details key={i} className="bg-white rounded-lg border border-gray-200 group">
                <summary className="px-4 py-3 text-sm font-medium text-gray-900 cursor-pointer list-none flex items-center justify-between">{qa.q}<span className="text-gray-400 group-open:rotate-180 transition-transform">▼</span></summary>
                <p className="px-4 pb-3 text-sm text-gray-600">{qa.a}</p>
              </details>
            ))}
          </div>
        </div>
      );
    }
    case 'pricing': {
      const plans = section.content?.plans || [
        { name: 'Basic', price: '₹999/mo', features: ['5 Projects', 'Email Support', '5GB Storage'] },
        { name: 'Pro', price: '₹2,499/mo', features: ['50 Projects', 'Priority Support', '50GB', 'API Access'] },
        { name: 'Enterprise', price: '₹9,999/mo', features: ['Unlimited', 'Dedicated Manager', '500GB', 'Custom Integrations'] },
      ];
      return (
        <div className="py-12 md:py-16 px-6">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-2">{section.title}</h2>
          {section.subtitle && <p className="text-gray-500 text-center mb-8">{section.subtitle}</p>}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl mx-auto">
            {plans.map((plan, i) => (
              <div key={i} className={`rounded-xl p-6 border-2 ${i === 1 ? 'border-blue-600 shadow-lg scale-105' : 'border-gray-200'}`}>
                <h3 className="font-bold text-lg text-gray-900">{plan.name}</h3>
                <p className="text-3xl font-bold text-blue-600 my-2">{plan.price}</p>
                <ul className="space-y-2 text-sm text-gray-600 mb-4">{plan.features.map((f, j) => <li key={j} className="flex items-center gap-2"><span className="text-green-500">✓</span> {f}</li>)}</ul>
                <button className={`w-full py-2 rounded-lg text-sm font-medium ${i === 1 ? 'bg-blue-600 text-white' : 'border border-gray-300'}`}>Choose {plan.name}</button>
              </div>
            ))}
          </div>
        </div>
      );
    }
    case 'gallery':
      return (
        <div className="py-12 md:py-16 px-6">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-8">{section.title}</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-4xl mx-auto">
            {[0, 1, 2, 3, 4, 5, 6, 7].map(i => (
              <div key={i} className="aspect-square rounded-lg bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center text-gray-400">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
              </div>
            ))}
          </div>
        </div>
      );
    case 'blog_news': {
      const articles = [
        { title: 'How AI is Transforming Indian Businesses', date: 'Sep 15, 2026', category: 'Technology' },
        { title: 'GST Updates: What You Need to Know', date: 'Sep 10, 2026', category: 'Finance' },
        { title: 'Top 10 Trends in Digital Marketing', date: 'Sep 5, 2026', category: 'Marketing' },
      ];
      return (
        <div className="bg-white py-12 md:py-16 px-6">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-8">{section.title}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-4xl mx-auto">
            {articles.map((a, i) => (
              <div key={i} className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition">
                <div className="h-36 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center text-gray-400"><svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2" /></svg></div>
                <div className="p-4"><span className="text-xs text-blue-600 font-medium">{a.category}</span><h3 className="font-semibold text-sm text-gray-900 mt-1 mb-2">{a.title}</h3><p className="text-xs text-gray-400">{a.date}</p></div>
              </div>
            ))}
          </div>
        </div>
      );
    }
    case 'client_logos': {
      const logos = ['Tata', 'Reliance', 'Infosys', 'Wipro', 'TCS', 'HDFC', 'ICICI', 'Flipkart'];
      return (
        <div className="bg-gray-50 py-10 px-6">
          <p className="text-center text-sm text-gray-400 mb-6 uppercase tracking-wider">Trusted by leading brands</p>
          <div className="flex flex-wrap justify-center gap-6">{logos.map((logo, i) => <div key={i} className="w-20 h-10 bg-white rounded border border-gray-200 flex items-center justify-center text-xs font-bold text-gray-400">{logo}</div>)}</div>
        </div>
      );
    }
    case 'map_location':
      return (
        <div className="py-12 px-6">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-6">{section.title}</h2>
          <div className="max-w-3xl mx-auto w-full h-64 bg-gradient-to-br from-blue-100 to-green-100 rounded-xl flex items-center justify-center relative overflow-hidden">
            <div className="text-center"><span className="text-5xl block mb-2">📍</span><p className="text-sm text-gray-600 font-medium">{section.content?.address || def.address}</p></div>
          </div>
        </div>
      );
    case 'footer':
      return (
        <div className="bg-gray-900 text-white py-10 px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-5xl mx-auto">
            <div><h4 className="font-semibold text-sm mb-3">{def.company}</h4><p className="text-xs text-gray-400">Delivering excellence since 2010.</p></div>
            <div><h4 className="font-semibold text-sm mb-3">Links</h4><ul className="space-y-1 text-xs text-gray-400"><li><a href="#about">About</a></li><li><a href="#services">Services</a></li><li><a href="#contact">Contact</a></li></ul></div>
            <div><h4 className="font-semibold text-sm mb-3">Contact</h4><p className="text-xs text-gray-400">{def.phone}</p><p className="text-xs text-gray-400">info@{industry.key}.in</p></div>
            <div><h4 className="font-semibold text-sm mb-3">Follow Us</h4><div className="flex gap-2">{['📘', '📸', '🐦', '▶️'].map((s, i) => <span key={i} className="text-lg">{s}</span>)}</div></div>
          </div>
          <div className="border-t border-gray-800 mt-6 pt-4 text-center text-xs text-gray-500">© {new Date().getFullYear()} {def.company}. All rights reserved.</div>
        </div>
      );
    case 'calculator':
      return <EMICalculatorPreview />;
    case 'countdown':
      return (
        <div className="bg-red-600 text-white py-12 px-6 text-center">
          <h2 className="text-2xl font-bold mb-2">{section.title || 'Flash Sale Ends In'}</h2>
          {section.subtitle && <p className="text-red-100 mb-6">{section.subtitle}</p>}
          <FlashCountdown target={section.content?.targetDate || Date.now() + 86400000} />
        </div>
      );
    case 'video_section':
      return (
        <div className="py-12 px-6">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-8">{section.title}</h2>
          <div className="max-w-3xl mx-auto aspect-video bg-gray-900 rounded-xl flex items-center justify-center relative overflow-hidden">
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center hover:scale-110 transition"><span className="text-white text-2xl ml-1">▶</span></div>
          </div>
        </div>
      );
    case 'product_catalog': {
      const products = section.content?.products || [
        { name: 'Premium Widget', price: '₹2,499', originalPrice: '₹3,999', rating: 4.5 },
        { name: 'Starter Kit', price: '₹999', originalPrice: '₹1,499', rating: 4.3 },
        { name: 'Pro Bundle', price: '₹4,999', originalPrice: '₹7,999', rating: 4.7 },
        { name: 'Essential Pack', price: '₹1,499', originalPrice: '₹2,499', rating: 4.4 },
      ];
      return (
        <div className="bg-white py-12 px-6">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-2">{section.title}</h2>
          {section.subtitle && <p className="text-gray-500 text-center mb-8">{section.subtitle}</p>}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-5xl mx-auto">
            {products.map((p, i) => (
              <div key={i} className="border border-gray-200 rounded-xl overflow-hidden hover:shadow-md transition">
                <div className="aspect-square bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center text-gray-400"><svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg></div>
                <div className="p-3">
                  <h3 className="font-medium text-sm text-gray-900">{p.name}</h3>
                  <div className="flex items-center gap-1 mt-1"><span className="text-yellow-500 text-xs">⭐</span><span className="text-xs text-gray-500">{p.rating}</span></div>
                  <div className="flex items-center gap-2 mt-1"><span className="font-bold text-blue-600">{p.price}</span><span className="text-xs text-gray-400 line-through">{p.originalPrice}</span></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }
    case 'booking_calendar':
      return (
        <div className="bg-gray-50 py-12 px-6">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-2">{section.title}</h2>
          {section.subtitle && <p className="text-gray-500 text-center mb-6">{section.subtitle}</p>}
          <div className="max-w-md mx-auto bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="grid grid-cols-7 gap-1 text-center text-xs mb-2">
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => <div key={d} className="py-1 text-gray-400 font-medium">{d}</div>)}
              {Array.from({ length: 28 }, (_, i) => i + 1).map(day => <button key={day} className={`py-1.5 rounded text-xs ${day === now.getDate() ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>{day}</button>)}
            </div>
            <button className="w-full bg-blue-600 text-white py-2 rounded-lg text-sm font-medium mt-4 hover:bg-blue-700">Book Appointment</button>
          </div>
        </div>
      );
    case 'tracking_widget':
      return (
        <div className="bg-white py-12 px-6">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-2">{section.title}</h2>
          {section.subtitle && <p className="text-gray-500 text-center mb-6">{section.subtitle}</p>}
          <div className="max-w-md mx-auto flex gap-2">
            <input type="text" placeholder="Enter Tracking ID" className="flex-1 border border-gray-300 rounded-lg px-4 py-2 text-sm outline-none" />
            <button className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">Track</button>
          </div>
        </div>
      );
    case 'chat_widget':
      return (
        <div className="py-12 px-6">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-6">{section.title}</h2>
          <div className="max-w-md mx-auto bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
            <div className="bg-blue-600 text-white px-4 py-3 flex items-center gap-2"><div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">💬</div><div><p className="font-medium text-sm">Support Chat</p><p className="text-xs text-blue-200">Online now</p></div></div>
            <div className="p-4 h-48 flex items-end"><div className="bg-blue-50 rounded-lg p-3 text-sm text-gray-700 max-w-xs">Hello! How can I help you today?</div></div>
            <div className="px-4 py-3 border-t border-gray-100 flex gap-2"><input type="text" placeholder="Type a message..." className="flex-1 border border-gray-300 rounded-full px-4 py-2 text-xs outline-none" /><button className="bg-blue-600 text-white px-4 py-2 rounded-full text-xs">Send</button></div>
          </div>
        </div>
      );
    case 'compliance_badges': {
      const badges = section.content?.badges || ['ISO 27001', 'SOC 2', 'GDPR', 'RBI Approved'];
      return (
        <div className="bg-gray-50 py-10 px-6">
          <p className="text-center text-sm text-gray-400 mb-5 uppercase tracking-wider">{section.title || 'Trust & Certifications'}</p>
          <div className="flex flex-wrap justify-center gap-3">{badges.map((b, i) => <div key={i} className="bg-white border border-gray-200 rounded-full px-4 py-2 flex items-center gap-2 shadow-sm"><span className="text-green-500">✓</span><span className="text-xs font-medium text-gray-700">{b}</span></div>)}</div>
        </div>
      );
    }
    case 'career_portal': {
      const jobs = [
        { title: 'Senior Software Engineer', location: 'Bangalore', type: 'Full-time' },
        { title: 'Product Manager', location: 'Mumbai', type: 'Full-time' },
        { title: 'UX Designer', location: 'Remote', type: 'Contract' },
      ];
      return (
        <div className="bg-white py-12 px-6">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-8">{section.title || 'Careers'}</h2>
          <div className="max-w-2xl mx-auto space-y-3">{jobs.map((job, i) => <div key={i} className="border border-gray-200 rounded-lg p-4 flex items-center justify-between"><div><h3 className="font-medium text-sm text-gray-900">{job.title}</h3><p className="text-xs text-gray-400">{job.location} • {job.type}</p></div><button className="text-xs bg-blue-50 text-blue-600 px-3 py-1.5 rounded hover:bg-blue-100">Apply</button></div>)}</div>
        </div>
      );
    }
    case 'impact_dashboard': {
      const impacts = [{ label: 'Lives Impacted', value: '5L+' }, { label: 'Trees Planted', value: '25K' }, { label: 'Schools Built', value: '120' }, { label: 'Clean Water', value: '300 Villages' }];
      return (
        <div className="bg-gradient-to-br from-green-50 to-emerald-100 py-12 px-6">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-8">{section.title}</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">{impacts.map((imp, i) => <div key={i} className="bg-white rounded-xl p-5 text-center shadow-sm"><p className="text-3xl font-bold text-green-600 mb-1">{imp.value}</p><p className="text-xs text-gray-500">{imp.label}</p></div>)}</div>
        </div>
      );
    }
    case 'legal_documents': {
      const docs = ['Terms of Service', 'Privacy Policy', 'Refund Policy', 'Cookie Policy'];
      return (
        <div className="bg-white py-12 px-6">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-8">{section.title || 'Legal Documents'}</h2>
          <div className="max-w-2xl mx-auto space-y-2">{docs.map((doc, i) => <div key={i} className="border border-gray-200 rounded-lg px-4 py-3 flex items-center justify-between"><span className="text-sm text-gray-700 flex items-center gap-2"><span className="text-lg">📄</span> {doc}</span><button className="text-xs text-blue-600 hover:underline">Download</button></div>)}</div>
        </div>
      );
    }
    case 'virtual_tour':
      return (
        <div className="py-12 px-6">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-8">{section.title}</h2>
          <div className="max-w-3xl mx-auto aspect-video bg-gray-900 rounded-xl flex items-center justify-center"><div className="text-center"><span className="text-5xl block mb-3">🧭</span><p className="text-gray-400 text-sm">360° Virtual Tour</p></div></div>
        </div>
      );
    case 'comparison_table':
      return (
        <div className="bg-white py-12 px-6 overflow-x-auto">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-8">{section.title}</h2>
          <table className="max-w-3xl mx-auto w-full text-sm">
            <thead><tr className="border-b border-gray-200"><th className="text-left py-2 px-3">Feature</th><th className="py-2 px-3 text-center">Basic</th><th className="py-2 px-3 text-center bg-blue-50">Pro</th><th className="py-2 px-3 text-center">Enterprise</th></tr></thead>
            <tbody>{['Projects', 'Storage', 'Support', 'API'].map((f, i) => <tr key={i} className="border-b border-gray-100"><td className="py-2 px-3 text-gray-700">{f}</td><td className="text-center py-2 px-3 text-gray-400">{i === 0 ? '5' : i === 1 ? '5GB' : i === 2 ? 'Email' : '✗'}</td><td className="text-center py-2 px-3 bg-blue-50/50 text-blue-700">{i === 0 ? '50' : i === 1 ? '50GB' : i === 2 ? 'Priority' : '✓'}</td><td className="text-center py-2 px-3 text-green-600">✓</td></tr>)}</tbody>
          </table>
        </div>
      );
    case 'notifications':
      return (
        <div className="bg-yellow-50 border border-yellow-200 py-4 px-6">
          <div className="max-w-5xl mx-auto flex items-center gap-3"><span className="text-2xl">🔔</span><div><p className="font-medium text-sm text-gray-900">{section.title || 'Important Update'}</p>{section.subtitle && <p className="text-xs text-gray-600">{section.subtitle}</p>}</div></div>
        </div>
      );
    case 'language_selector':
      return (
        <div className="bg-gray-50 py-6 px-6"><p className="text-center text-xs text-gray-400 mb-2">Select Language</p><div className="flex flex-wrap justify-center gap-2">{languages.filter(l => l.active).slice(0, 6).map(l => <button key={l.code} className="px-3 py-1 text-xs rounded-full border border-gray-300 hover:bg-white bg-white text-gray-600">{l.name}</button>)}</div></div>
      );
    case 'search_bar':
      return (
        <div className="bg-white py-6 px-6 border-b border-gray-100"><div className="max-w-xl mx-auto relative"><input type="text" placeholder="Search products, services..." className="w-full border border-gray-300 rounded-full px-5 py-3 pl-12 text-sm outline-none" /><span className="absolute left-4 top-3 text-gray-400">🔍</span></div></div>
      );
    case 'wishlist_cart':
      return (
        <div className="bg-white py-4 px-6 border-b border-gray-100"><div className="flex items-center justify-center gap-6"><span className="text-sm text-gray-600 flex items-center gap-1">❤️ Wishlist <span className="bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded-full">2</span></span><span className="text-sm text-gray-600 flex items-center gap-1">🛒 Cart <span className="bg-blue-100 text-blue-600 text-xs px-2 py-0.5 rounded-full">3</span></span></div></div>
      );
    case 'subscription_cta':
      return (
        <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white py-12 px-6 text-center">
          <h2 className="text-2xl font-bold mb-2">{section.title || 'Stay Updated'}</h2>{section.subtitle && <p className="text-purple-100 mb-6">{section.subtitle}</p>}
          <div className="max-w-md mx-auto flex gap-2"><input type="email" placeholder="Enter your email" className="flex-1 rounded-lg px-4 py-2 text-sm text-gray-900" /><button className="bg-white text-purple-600 px-4 py-2 rounded-lg font-medium text-sm hover:bg-purple-50">Subscribe</button></div>
        </div>
      );
    case 'donation_form':
      return (
        <div className="bg-white py-12 px-6">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-2">{section.title}</h2>{section.subtitle && <p className="text-gray-500 text-center mb-6">{section.subtitle}</p>}
          <div className="max-w-md mx-auto"><div className="flex flex-wrap gap-2 mb-4">{[500, 1000, 2000, 5000, 10000].map(amt => <button key={amt} className="px-4 py-2 border border-gray-300 rounded-lg text-sm hover:border-blue-500 hover:text-blue-600">₹{amt}</button>)}</div><button className="w-full bg-orange-500 text-white py-3 rounded-lg font-medium hover:bg-orange-600">Donate Now ❤️</button></div>
        </div>
      );
    case 'government_service': {
      const govt = [{ name: 'Aadhaar Update', icon: '🆔' }, { name: 'PAN Card', icon: '📋' }, { name: 'Passport', icon: '🛂' }, { name: 'Voter ID', icon: '🗳️' }];
      return (
        <div className="bg-white py-12 px-6">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-2">{section.title}</h2>{section.subtitle && <p className="text-gray-500 text-center mb-8">{section.subtitle}</p>}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto">{govt.map((s, i) => <div key={i} className="bg-gray-50 rounded-xl p-5 text-center hover:shadow-md cursor-pointer transition"><span className="text-3xl block mb-2">{s.icon}</span><p className="text-sm font-medium text-gray-900">{s.name}</p></div>)}</div>
        </div>
      );
    }
    case 'emergency_banner':
      return (
        <div className="bg-red-600 text-white py-4 px-6 text-center">
          <p className="font-bold text-sm">🚨 {section.content?.message || 'Emergency Alert'}</p>
          {section.content?.number && <p className="text-2xl font-bold mt-1">{section.content.number}</p>}
          {section.subtitle && <p className="text-xs text-red-100 mt-1">{section.subtitle}</p>}
        </div>
      );
    case 'team': {
      const members = [{ name: 'Arjun Mehta', role: 'CEO & Founder', bio: '15+ years experience' }, { name: 'Sneha Reddy', role: 'CTO', bio: 'Tech visionary' }, { name: 'Vikram Singh', role: 'COO', bio: 'Operations expert' }];
      return (
        <div className="bg-gray-50 py-12 md:py-16 px-6">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-8">{section.title}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl mx-auto">{members.map((m, i) => <div key={i} className="bg-white rounded-xl p-6 text-center shadow-sm"><div className="w-20 h-20 bg-gradient-to-br from-gray-300 to-gray-400 rounded-full mx-auto mb-4 flex items-center justify-center text-2xl text-white">👤</div><h3 className="font-semibold text-gray-900">{m.name}</h3><p className="text-sm text-blue-600">{m.role}</p><p className="text-xs text-gray-500 mt-1">{m.bio}</p></div>)}</div>
        </div>
      );
    }
    default:
      return <div className="py-12 px-6 text-center text-gray-400"><p className="text-lg">📄</p><p className="text-sm mt-2">{section.title || section.section_type}</p></div>;
  }
}

/* ============================================================
   MAIN COMPONENT
   ============================================================ */

export default function IndustryTemplateBuilder() {
  const [view, setView] = useState('grid');
  const [selectedIndustry, setSelectedIndustry] = useState(null);
  const [sections, setSections] = useState([]);
  const [forms, setForms] = useState([]);
  const [ctas, setCtas] = useState([]);
  const [languages, setLanguages] = useState(LANGUAGES);
  const [features, setFeatures] = useState(Object.fromEntries(UNIVERSAL_FEATURES.map(f => [f.key, false])));
  const [previewMode, setPreviewMode] = useState(false);
  const [previewLang, setPreviewLang] = useState('en');
  const [previewDevice, setPreviewDevice] = useState('desktop');
  const [activeTab, setActiveTab] = useState('sections');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [leads, setLeads] = useState([]);
  const [analytics] = useState({ views: 1247, conversions: 89, bounceRate: '32%', avgTime: '2m 45s' });
  const [loading, setLoading] = useState(false);
  const [savedTemplates, setSavedTemplates] = useState([]);

  const [showSectionModal, setShowSectionModal] = useState(false);
  const [showSectionEditor, setShowSectionEditor] = useState(false);
  const [editingSection, setEditingSection] = useState(null);
  const [showFormModal, setShowFormModal] = useState(false);
  const [showFormEditor, setShowFormEditor] = useState(false);
  const [editingForm, setEditingForm] = useState(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState('');
  const [toast, setToast] = useState(null);

  const previewRef = useRef(null);

  useEffect(() => { let t; if (toast) t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); }, [toast]);

  const handleSelectIndustry = useCallback((industry) => {
    setSelectedIndustry(industry);
    setSections(getDefaultSections(industry.key));
    setCtas(getDefaultCTAs(industry.key));
    const defaultFields = getDefaultFormFields(industry.key);
    setForms([{ id: generateId(), form_key: 'lead_capture', form_name: 'Contact / Lead Form', form_type: 'lead_capture', fields: defaultFields, auto_response: 'Thank you! We will get back to you within 24 hours.', notification_channel: 'email', active: true }]);
    setView('builder');
    setActiveTab('sections');
  }, []);

  const handleBack = useCallback(() => { setView('grid'); setSelectedIndustry(null); setPreviewMode(false); }, []);

  const handleSave = useCallback(() => {
    if (!selectedIndustry) return;
    const template = { id: generateId(), industry: selectedIndustry, sections, forms, ctas, languages, features, createdAt: new Date().toISOString() };
    setSavedTemplates(prev => [...prev, template]);
    setToast('Template saved successfully!');
  }, [selectedIndustry, sections, forms, ctas, languages, features]);

  const handleExport = useCallback(() => {
    const data = JSON.stringify({ industry: selectedIndustry, sections, forms, ctas, languages, features }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${selectedIndustry?.key || 'template'}-config.json`; a.click();
    URL.revokeObjectURL(url);
    setToast('Configuration exported!');
  }, [selectedIndustry, sections, forms, ctas, languages, features]);

  const handleImport = useCallback(() => {
    try {
      const data = JSON.parse(importText);
      if (data.industry) setSelectedIndustry(data.industry);
      if (data.sections) setSections(data.sections);
      if (data.forms) setForms(data.forms);
      if (data.ctas) setCtas(data.ctas);
      if (data.languages) setLanguages(data.languages);
      if (data.features) setFeatures(data.features);
      setShowImportModal(false); setImportText('');
      setToast('Configuration imported!');
    } catch (e) { setToast('Invalid JSON format'); }
  }, [importText]);

  const handlePublish = useCallback(() => {
    setLoading(true);
    setTimeout(() => { setLoading(false); setToast('Template published successfully!'); }, 1500);
  }, []);

  const addSection = useCallback((type) => {
    const sec = { id: generateId(), section_key: type.key, section_type: type.key, title: type.label, subtitle: '', content: {}, order_index: sections.length, visible: true, media_urls: [], cta_buttons: [], form_fields: [], styling: {} };
    setSections(prev => [...prev, sec]);
    setShowSectionModal(false);
  }, [sections.length]);

  const updateSection = useCallback((id, updates) => {
    setSections(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
  }, []);

  const deleteSection = useCallback((id) => {
    setSections(prev => prev.filter(s => s.id !== id));
    setShowSectionEditor(false);
  }, []);

  const moveSection = useCallback((id, direction) => {
    setSections(prev => {
      const idx = prev.findIndex(s => s.id === id);
      if (idx < 0) return prev;
      const newIdx = idx + direction;
      if (newIdx < 0 || newIdx >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[newIdx]] = [next[newIdx], next[idx]];
      return next.map((s, i) => ({ ...s, order_index: i }));
    });
  }, []);

  const addForm = useCallback(() => {
    setForms(prev => [...prev, { id: generateId(), form_key: 'custom_' + Date.now(), form_name: 'New Form', form_type: 'lead_capture', fields: [{ field_key: 'name', label: 'Name', type: 'text', placeholder: 'Your name', required: true, options: [] }], auto_response: '', notification_channel: 'email', active: true }]);
  }, []);

  const updateForm = useCallback((id, updates) => {
    setForms(prev => prev.map(f => f.id === id ? { ...f, ...updates } : f));
  }, []);

  const deleteForm = useCallback((id) => {
    setForms(prev => prev.filter(f => f.id !== id));
  }, []);

  const addCta = useCallback(() => {
    setCtas(prev => [...prev, { id: generateId(), cta_key: 'cta_' + Date.now(), cta_text: 'New CTA', cta_action: 'scroll_to', cta_url: '#', style: 'primary', position: 'middle', active: true }]);
  }, []);

  const updateCta = useCallback((id, updates) => {
    setCtas(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));
  }, []);

  const deleteCta = useCallback((id) => {
    setCtas(prev => prev.filter(c => c.id !== id));
  }, []);

  const toggleLanguage = useCallback((code) => {
    setLanguages(prev => prev.map(l => l.code === code ? { ...l, active: !l.active } : l));
  }, []);

  const toggleFeature = useCallback((key) => {
    setFeatures(prev => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const categories = useMemo(() => [...new Set(INDUSTRIES.map(i => i.category))].sort(), []);
  const filteredIndustries = useMemo(() => {
    let list = INDUSTRIES;
    if (filterCategory !== 'All') list = list.filter(i => i.category === filterCategory);
    if (searchQuery.trim()) { const q = searchQuery.toLowerCase(); list = list.filter(i => i.name.toLowerCase().includes(q) || i.key.toLowerCase().includes(q) || i.examples.some(e => e.toLowerCase().includes(q))); }
    return list;
  }, [filterCategory, searchQuery]);

  /* ============================================================
     RENDER
     ============================================================ */

  if (previewMode && selectedIndustry) {
    const previewWidth = previewDevice === 'desktop' ? 'max-w-5xl' : previewDevice === 'tablet' ? 'max-w-2xl' : 'max-w-sm';
    return (
      <div className="min-h-screen bg-gray-900">
        <div className="fixed top-0 left-0 right-0 z-50 bg-gray-800 border-b border-gray-700 px-4 py-2 flex items-center justify-between">
          <div className="flex items-center gap-3"><span className="text-white font-semibold text-sm">Preview Mode</span><span className="text-gray-400 text-xs">({selectedIndustry.name})</span></div>
          <div className="flex items-center gap-3">
            <select value={previewLang} onChange={e => setPreviewLang(e.target.value)} className="bg-gray-700 text-white text-xs rounded px-2 py-1 border border-gray-600">{languages.filter(l => l.active).map(l => <option key={l.code} value={l.code}>{l.name}</option>)}</select>
            <div className="flex rounded overflow-hidden border border-gray-600">
              {['desktop', 'tablet', 'mobile'].map(d => <button key={d} onClick={() => setPreviewDevice(d)} className={`px-3 py-1 text-xs capitalize ${previewDevice === d ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300'}`}>{d}</button>)}
            </div>
            <button onClick={() => setPreviewMode(false)} className="bg-red-600 text-white text-xs px-3 py-1 rounded hover:bg-red-700">Close Preview</button>
          </div>
        </div>
        <div className="pt-14 pb-8 px-4">
          <div ref={previewRef} className={`${previewWidth} mx-auto bg-white rounded-lg shadow-2xl overflow-hidden border border-gray-300 min-h-[600px]`}>
            {sections.filter(s => s.visible).sort((a, b) => a.order_index - b.order_index).map(section => <section key={section.id} className="border-b border-gray-100 last:border-b-0">{renderPreviewSection(section, selectedIndustry)}</section>)}
          </div>
        </div>
      </div>
    );
  }

  if (view === 'grid') {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-white border-b border-gray-200 px-6 py-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-1">Industry Template Builder</h1>
          <p className="text-gray-500 text-sm">Choose an industry to create a landing page template tailored for your business</p>
        </div>
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="mb-4"><input type="text" placeholder="Search industries..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full md:w-96 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm" /></div>
          <div className="flex flex-wrap gap-2 mb-6">
            <button onClick={() => setFilterCategory('All')} className={`px-4 py-1.5 rounded-full text-xs font-medium transition ${filterCategory === 'All' ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 border border-gray-300 hover:bg-gray-100'}`}>All</button>
            {categories.map(cat => <button key={cat} onClick={() => setFilterCategory(cat)} className={`px-4 py-1.5 rounded-full text-xs font-medium transition ${filterCategory === cat ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 border border-gray-300 hover:bg-gray-100'}`}>{cat}</button>)}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 mb-10">
            {filteredIndustries.map(industry => (
              <button key={industry.key} onClick={() => handleSelectIndustry(industry)} className="bg-white rounded-lg border border-gray-200 p-4 text-center hover:shadow-lg hover:-translate-y-1 transition-all duration-200 group">
                <div className="w-14 h-14 rounded-full mx-auto mb-3 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform" style={{ backgroundColor: industry.color + '20' }}><span>{industry.icon}</span></div>
                <h3 className="font-semibold text-sm text-gray-900 mb-1">{industry.name}</h3>
                <p className="text-xs text-gray-400 line-clamp-2">{industry.examples.slice(0, 2).join(', ')}</p>
                <div className="mt-2 h-1 rounded-full" style={{ backgroundColor: industry.color }}></div>
              </button>
            ))}
          </div>
          {savedTemplates.length > 0 && <div><h2 className="text-xl font-bold text-gray-900 mb-3">My Saved Templates</h2><div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">{savedTemplates.map(t => <div key={t.id} className="bg-white rounded-lg border border-gray-200 p-4 flex items-center gap-3"><span className="text-3xl">{t.industry.icon}</span><div><h4 className="font-semibold text-sm text-gray-900">{t.industry.name}</h4><p className="text-xs text-gray-500">{t.sections.length} sections • {new Date(t.createdAt).toLocaleDateString()}</p></div><button onClick={() => handleSelectIndustry(t.industry)} className="ml-auto text-xs bg-blue-50 text-blue-600 px-3 py-1 rounded hover:bg-blue-100">Edit</button></div>)}</div></div>}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-4 md:px-6 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={handleBack} className="text-sm text-gray-600 hover:text-gray-900 flex items-center gap-1">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
            Industries
          </button>
          {selectedIndustry && <div className="flex items-center gap-2 ml-2"><span className="text-2xl">{selectedIndustry.icon}</span><span className="font-semibold text-gray-900">{selectedIndustry.name}</span></div>}
          <div className="flex-1"></div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => setPreviewMode(true)} className="text-sm bg-green-50 text-green-700 px-3 py-1.5 rounded hover:bg-green-100 flex items-center gap-1">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
              Live Preview
            </button>
            <button onClick={handleSave} className="text-sm bg-blue-600 text-white px-3 py-1.5 rounded hover:bg-blue-700">Save Template</button>
            <button onClick={handleExport} className="text-sm border border-gray-300 px-3 py-1.5 rounded hover:bg-gray-50">Export Config</button>
            <button onClick={() => setShowImportModal(true)} className="text-sm border border-gray-300 px-3 py-1.5 rounded hover:bg-gray-50">Import Config</button>
            <button onClick={handlePublish} disabled={loading} className="text-sm bg-green-600 text-white px-4 py-1.5 rounded hover:bg-green-700 disabled:opacity-50">{loading ? 'Publishing...' : 'Apply & Publish'}</button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b border-gray-200 px-4 md:px-6">
        <div className="flex gap-0 overflow-x-auto">
          {[
            { key: 'sections', label: 'Sections', icon: '🧩', count: sections.length },
            { key: 'forms', label: 'Forms', icon: '📝', count: forms.length },
            { key: 'ctas', label: 'CTAs', icon: '📣', count: ctas.length },
            { key: 'settings', label: 'Settings', icon: '⚙️', count: null },
          ].map(tab => (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)} className={`px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap flex items-center gap-1.5 ${activeTab === tab.key ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              <span>{tab.icon}</span> {tab.label}
              {tab.count !== null && <span className="bg-gray-100 text-gray-600 text-xs px-1.5 py-0.5 rounded-full">{tab.count}</span>}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="max-w-6xl mx-auto px-4 md:px-6 py-6">
        {/* SECTIONS */}
        {activeTab === 'sections' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Page Sections</h2>
              <button onClick={() => { setEditingSection(null); setShowSectionModal(true); }} className="bg-blue-600 text-white text-sm px-4 py-2 rounded hover:bg-blue-700 flex items-center gap-1">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                Add Section
              </button>
            </div>
            <div className="space-y-2">
              {[...sections].sort((a, b) => a.order_index - b.order_index).map((section, idx) => (
                <div key={section.id} className="bg-white rounded-lg border border-gray-200 p-4 flex items-center gap-3 hover:shadow-sm transition">
                  <div className="cursor-grab text-gray-400 hover:text-gray-600">⋮⋮</div>
                  <div className="flex flex-col gap-1">
                    <button onClick={() => moveSection(section.id, -1)} disabled={idx === 0} className="text-gray-400 hover:text-gray-600 disabled:opacity-30 text-xs">▲</button>
                    <button onClick={() => moveSection(section.id, 1)} disabled={idx === sections.length - 1} className="text-gray-400 hover:text-gray-600 disabled:opacity-30 text-xs">▼</button>
                  </div>
                  <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center text-lg">
                    {SECTION_TYPES.find(st => st.key === section.section_type)?.icon || '📄'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-gray-900">{SECTION_TYPES.find(st => st.key === section.section_type)?.label || section.section_type}</span>
                      <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded">{section.section_type}</span>
                    </div>
                    <input type="text" value={section.title} onChange={e => updateSection(section.id, { title: e.target.value })} className="text-sm text-gray-600 mt-1 border-b border-transparent hover:border-gray-300 focus:border-blue-500 outline-none w-full" placeholder="Section title" />
                  </div>
                  <input type="text" value={section.subtitle} onChange={e => updateSection(section.id, { subtitle: e.target.value })} className="text-xs text-gray-400 w-40 border-b border-transparent hover:border-gray-300 focus:border-blue-500 outline-none" placeholder="Subtitle" />
                  <button onClick={() => { setEditingSection(section); setShowSectionEditor(true); }} className="text-xs bg-gray-100 text-gray-700 px-2.5 py-1 rounded hover:bg-gray-200">Edit</button>
                  <button onClick={() => updateSection(section.id, { visible: !section.visible })} className={`text-xs px-2.5 py-1 rounded ${section.visible ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-400'}`}>
                    {section.visible ? '👁 Visible' : '👁 Hidden'}
                  </button>
                  <button onClick={() => deleteSection(section.id)} className="text-xs text-red-500 hover:text-red-700 px-2">🗑</button>
                </div>
              ))}
              {sections.length === 0 && <p className="text-center text-gray-400 py-8">No sections yet. Add your first section to get started.</p>}
            </div>
          </div>
        )}

        {/* FORMS */}
        {activeTab === 'forms' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Form Builder</h2>
              <button onClick={addForm} className="bg-blue-600 text-white text-sm px-4 py-2 rounded hover:bg-blue-700 flex items-center gap-1">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                Add Form
              </button>
            </div>
            <div className="space-y-4">
              {forms.map(form => (
                <div key={form.id} className="bg-white rounded-lg border border-gray-200 p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <input type="text" value={form.form_name} onChange={e => updateForm(form.id, { form_name: e.target.value })} className="font-semibold text-gray-900 border-b border-transparent hover:border-gray-300 focus:border-blue-500 outline-none bg-transparent" />
                      <div className="flex items-center gap-2 mt-1">
                        <select value={form.form_type} onChange={e => updateForm(form.id, { form_type: e.target.value })} className="text-xs border border-gray-300 rounded px-2 py-1">{['lead_capture', 'contact', 'booking', 'newsletter', 'custom'].map(t => <option key={t} value={t}>{t}</option>)}</select>
                        <label className="flex items-center gap-1 text-xs text-gray-500"><input type="checkbox" checked={form.active} onChange={e => updateForm(form.id, { active: e.target.checked })} /> Active</label>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => { setEditingForm(form); setShowFormEditor(true); }} className="text-xs bg-blue-50 text-blue-600 px-3 py-1 rounded hover:bg-blue-100">Edit Fields</button>
                      <button onClick={() => deleteForm(form.id)} className="text-xs text-red-500 hover:text-red-700 px-2">🗑</button>
                    </div>
                  </div>
                  <div className="text-xs text-gray-500">Fields: {form.fields.length} | Notification: {form.notification_channel} | Auto-response: {form.auto_response ? 'Yes' : 'No'}</div>
                </div>
              ))}
              {forms.length === 0 && <p className="text-center text-gray-400 py-8">No forms yet.</p>}
            </div>
          </div>
        )}

        {/* CTAs */}
        {activeTab === 'ctas' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Call-to-Actions</h2>
              <button onClick={addCta} className="bg-blue-600 text-white text-sm px-4 py-2 rounded hover:bg-blue-700 flex items-center gap-1">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                Add CTA
              </button>
            </div>
            <div className="space-y-3">
              {ctas.map(cta => (
                <div key={cta.id} className="bg-white rounded-lg border border-gray-200 p-4 flex flex-wrap items-center gap-3">
                  <input type="text" value={cta.cta_text} onChange={e => updateCta(cta.id, { cta_text: e.target.value })} className="font-medium text-sm text-gray-900 border-b border-transparent hover:border-gray-300 focus:border-blue-500 outline-none bg-transparent w-40" />
                  <select value={cta.cta_action} onChange={e => updateCta(cta.id, { cta_action: e.target.value })} className="text-xs border border-gray-300 rounded px-2 py-1">{['form_submit', 'redirect_url', 'modal', 'scroll_to', 'trigger_call', 'whatsapp'].map(a => <option key={a} value={a}>{a}</option>)}</select>
                  <input type="text" value={cta.cta_url} onChange={e => updateCta(cta.id, { cta_url: e.target.value })} className="text-xs border border-gray-300 rounded px-2 py-1 w-48" placeholder="URL or selector" />
                  <select value={cta.style} onChange={e => updateCta(cta.id, { style: e.target.value })} className="text-xs border border-gray-300 rounded px-2 py-1">{['primary', 'secondary', 'accent', 'outline'].map(s => <option key={s} value={s}>{s}</option>)}</select>
                  <select value={cta.position} onChange={e => updateCta(cta.id, { position: e.target.value })} className="text-xs border border-gray-300 rounded px-2 py-1">{['hero', 'middle', 'footer', 'floating'].map(p => <option key={p} value={p}>{p}</option>)}</select>
                  <button onClick={() => deleteCta(cta.id)} className="text-xs text-red-500 hover:text-red-700">🗑</button>
                </div>
              ))}
              {ctas.length === 0 && <p className="text-center text-gray-400 py-8">No CTAs yet.</p>}
            </div>
          </div>
        )}

        {/* SETTINGS */}
        {activeTab === 'settings' && (
          <div className="space-y-8">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">Universal Features</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {UNIVERSAL_FEATURES.map(feature => (
                  <div key={feature.key} className="bg-white rounded-lg border border-gray-200 p-4 flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm text-gray-900">{feature.label}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{feature.description}</p>
                    </div>
                    <button onClick={() => toggleFeature(feature.key)} className={`relative w-11 h-6 rounded-full transition-colors ${features[feature.key] ? 'bg-blue-600' : 'bg-gray-300'}`}>
                      <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${features[feature.key] ? 'translate-x-5' : 'translate-x-0'}`}></span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">Languages</h3>
              <div className="bg-white rounded-lg border border-gray-200 p-4">
                <div className="flex flex-wrap gap-2">
                  {languages.map(lang => (
                    <span key={lang.code} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium ${lang.active ? 'bg-blue-50 text-blue-700 border border-blue-200' : 'bg-gray-50 text-gray-500 border border-gray-200'}`}>
                      {lang.name}<button onClick={() => toggleLanguage(lang.code)} className="hover:text-gray-700">{lang.active ? '✕' : '+'}</button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">Color Scheme</h3>
              <div className="bg-white rounded-lg border border-gray-200 p-5">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                  {[
                    { label: 'Primary', key: 'primary', default: '#2563eb' },
                    { label: 'Secondary', key: 'secondary', default: '#059669' },
                    { label: 'Accent', key: 'accent', default: '#f59e0b' },
                    { label: 'Background', key: 'background', default: '#ffffff' },
                    { label: 'Text', key: 'text', default: '#1f2937' },
                  ].map(c => (
                    <div key={c.key}><label className="block text-xs text-gray-500 mb-1">{c.label}</label>
                      <div className="flex items-center gap-2"><input type="color" defaultValue={c.default} className="w-8 h-8 rounded cursor-pointer border border-gray-300" /><span className="text-xs text-gray-400 font-mono">{c.default}</span></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">Page Analytics</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {Object.entries(analytics).map(([key, val]) => <div key={key} className="bg-white rounded-lg border border-gray-200 p-4 text-center"><p className="text-2xl font-bold text-gray-900">{val}</p><p className="text-xs text-gray-500 capitalize">{key.replace(/([A-Z])/g, ' $1')}</p></div>)}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ====== MODALS ====== */}

      {showSectionModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowSectionModal(false)}>
          <div className="bg-white rounded-xl shadow-xl max-w-3xl w-full max-h-[80vh] overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">Add Section</h3>
              <button onClick={() => setShowSectionModal(false)} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
            </div>
            <div className="p-5 overflow-y-auto max-h-[60vh]">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {SECTION_TYPES.map(st => (
                  <button key={st.key} onClick={() => addSection(st)} className="text-left p-3 rounded-lg border border-gray-200 hover:border-blue-500 hover:shadow-sm transition">
                    <span className="text-2xl block mb-1">{st.icon}</span>
                    <span className="text-sm font-medium text-gray-900">{st.label}</span>
                    <span className="text-xs text-gray-400 block mt-0.5 line-clamp-2">{st.description}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {showSectionEditor && editingSection && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => { setShowSectionEditor(false); setEditingSection(null); }}>
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[85vh] overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">Edit Section — {SECTION_TYPES.find(st => st.key === editingSection.section_type)?.label}</h3>
              <button onClick={() => { setShowSectionEditor(false); setEditingSection(null); }} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
            </div>
            <div className="p-5 overflow-y-auto max-h-[65vh] space-y-4">
              <div><label className="block text-xs font-medium text-gray-500 mb-1">Title</label><input type="text" value={editingSection.title} onChange={e => setEditingSection({ ...editingSection, title: e.target.value })} className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" /></div>
              <div><label className="block text-xs font-medium text-gray-500 mb-1">Subtitle</label><input type="text" value={editingSection.subtitle} onChange={e => setEditingSection({ ...editingSection, subtitle: e.target.value })} className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" /></div>
              <div><label className="block text-xs font-medium text-gray-500 mb-1">Content (JSON)</label><textarea value={JSON.stringify(editingSection.content, null, 2)} onChange={e => { try { setEditingSection({ ...editingSection, content: JSON.parse(e.target.value) }); } catch (err) {} }} className="w-full border border-gray-300 rounded px-3 py-2 text-xs font-mono h-32 focus:ring-2 focus:ring-blue-500 outline-none" /></div>
              <div><label className="block text-xs font-medium text-gray-500 mb-1">Media URLs (one per line)</label><textarea value={editingSection.media_urls.join('\n')} onChange={e => setEditingSection({ ...editingSection, media_urls: e.target.value.split('\n').filter(Boolean) })} className="w-full border border-gray-300 rounded px-3 py-2 text-xs h-20 focus:ring-2 focus:ring-blue-500 outline-none" placeholder="https://example.com/image.jpg" /></div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">CTA Buttons</label>
                {editingSection.cta_buttons.map((btn, i) => (
                  <div key={i} className="flex gap-2 mb-2">
                    <input type="text" value={btn.cta_text} onChange={e => { const u = [...editingSection.cta_buttons]; u[i] = { ...u[i], cta_text: e.target.value }; setEditingSection({ ...editingSection, cta_buttons: u }); }} className="flex-1 border border-gray-300 rounded px-2 py-1 text-xs" placeholder="Button text" />
                    <input type="text" value={btn.cta_url} onChange={e => { const u = [...editingSection.cta_buttons]; u[i] = { ...u[i], cta_url: e.target.value }; setEditingSection({ ...editingSection, cta_buttons: u }); }} className="flex-1 border border-gray-300 rounded px-2 py-1 text-xs" placeholder="URL" />
                    <button onClick={() => { const u = editingSection.cta_buttons.filter((_, idx) => idx !== i); setEditingSection({ ...editingSection, cta_buttons: u }); }} className="text-red-500 text-xs">✕</button>
                  </div>
                ))}
                <button onClick={() => setEditingSection({ ...editingSection, cta_buttons: [...editingSection.cta_buttons, { cta_key: generateId(), cta_text: '', cta_action: 'scroll_to', cta_url: '#', style: 'primary' }] })} className="text-xs text-blue-600 hover:underline">+ Add CTA</button>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Form Fields</label>
                {editingSection.form_fields.map((field, i) => (
                  <div key={i} className="flex gap-2 mb-2">
                    <input type="text" value={field.field_key} onChange={e => { const u = [...editingSection.form_fields]; u[i] = { ...u[i], field_key: e.target.value }; setEditingSection({ ...editingSection, form_fields: u }); }} className="w-20 border border-gray-300 rounded px-2 py-1 text-xs" placeholder="Key" />
                    <input type="text" value={field.label} onChange={e => { const u = [...editingSection.form_fields]; u[i] = { ...u[i], label: e.target.value }; setEditingSection({ ...editingSection, form_fields: u }); }} className="flex-1 border border-gray-300 rounded px-2 py-1 text-xs" placeholder="Label" />
                    <select value={field.type} onChange={e => { const u = [...editingSection.form_fields]; u[i] = { ...u[i], type: e.target.value }; setEditingSection({ ...editingSection, form_fields: u }); }} className="border border-gray-300 rounded px-2 py-1 text-xs">{FORM_FIELD_TYPES.map(ft => <option key={ft.key} value={ft.key}>{ft.label}</option>)}</select>
                    <button onClick={() => { const u = editingSection.form_fields.filter((_, idx) => idx !== i); setEditingSection({ ...editingSection, form_fields: u }); }} className="text-red-500 text-xs">✕</button>
                  </div>
                ))}
                <button onClick={() => setEditingSection({ ...editingSection, form_fields: [...editingSection.form_fields, { field_key: 'field_' + (editingSection.form_fields.length + 1), label: '', type: 'text', placeholder: '', required: false, options: [] }] })} className="text-xs text-blue-600 hover:underline">+ Add Field</button>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Background Style</label>
                <select value={editingSection.styling?.bgGradient || ''} onChange={e => setEditingSection({ ...editingSection, styling: { ...editingSection.styling, bgGradient: e.target.value } })} className="w-full border border-gray-300 rounded px-3 py-2 text-sm">
                  <option value="">Default</option>
                  {['from-blue-600 to-blue-800', 'from-green-600 to-green-800', 'from-purple-600 to-purple-800', 'from-red-600 to-red-800', 'from-orange-500 to-orange-700', 'from-gray-700 to-gray-900', 'from-indigo-600 to-indigo-800', 'from-pink-600 to-pink-800'].map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
            </div>
            <div className="px-5 py-3 border-t border-gray-200 flex justify-between">
              <button onClick={() => { deleteSection(editingSection.id); }} className="text-sm text-red-600 hover:text-red-800">Delete Section</button>
              <div className="flex gap-2">
                <button onClick={() => { setShowSectionEditor(false); setEditingSection(null); }} className="px-4 py-2 text-sm border border-gray-300 rounded hover:bg-gray-50">Cancel</button>
                <button onClick={() => { updateSection(editingSection.id, editingSection); setShowSectionEditor(false); setEditingSection(null); setToast('Section updated!'); }} className="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700">Save Changes</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showFormEditor && editingForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => { setShowFormEditor(false); setEditingForm(null); }}>
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[85vh] overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">Edit Form — {editingForm.form_name}</h3>
              <button onClick={() => { setShowFormEditor(false); setEditingForm(null); }} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
            </div>
            <div className="p-5 overflow-y-auto max-h-[65vh] space-y-4">
              <div><label className="block text-xs font-medium text-gray-500 mb-1">Form Name</label><input type="text" value={editingForm.form_name} onChange={e => setEditingForm({ ...editingForm, form_name: e.target.value })} className="w-full border border-gray-300 rounded px-3 py-2 text-sm outline-none" /></div>
              <div><label className="block text-xs font-medium text-gray-500 mb-1">Form Type</label><select value={editingForm.form_type} onChange={e => setEditingForm({ ...editingForm, form_type: e.target.value })} className="w-full border border-gray-300 rounded px-3 py-2 text-sm">{['lead_capture', 'contact', 'booking', 'newsletter', 'custom'].map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div><label className="block text-xs font-medium text-gray-500 mb-1">Auto-Response</label><textarea value={editingForm.auto_response} onChange={e => setEditingForm({ ...editingForm, auto_response: e.target.value })} className="w-full border border-gray-300 rounded px-3 py-2 text-sm h-20 outline-none" placeholder="Thank you message..." /></div>
              <div><label className="block text-xs font-medium text-gray-500 mb-1">Notification Channel</label><select value={editingForm.notification_channel} onChange={e => setEditingForm({ ...editingForm, notification_channel: e.target.value })} className="w-full border border-gray-300 rounded px-3 py-2 text-sm">{['email', 'whatsapp', 'sms', 'all'].map(ch => <option key={ch} value={ch}>{ch}</option>)}</select></div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-2">Form Fields</label>
                {editingForm.fields.map((field, i) => (
                  <div key={i} className="bg-gray-50 rounded-lg p-3 mb-2">
                    <div className="grid grid-cols-2 gap-2 mb-2">
                      <input type="text" value={field.field_key} onChange={e => { const u = [...editingForm.fields]; u[i] = { ...u[i], field_key: e.target.value }; setEditingForm({ ...editingForm, fields: u }); }} className="border border-gray-300 rounded px-2 py-1 text-xs" placeholder="Field key" />
                      <input type="text" value={field.label} onChange={e => { const u = [...editingForm.fields]; u[i] = { ...u[i], label: e.target.value }; setEditingForm({ ...editingForm, fields: u }); }} className="border border-gray-300 rounded px-2 py-1 text-xs" placeholder="Label" />
                    </div>
                    <div className="grid grid-cols-3 gap-2 mb-2">
                      <select value={field.type} onChange={e => { const u = [...editingForm.fields]; u[i] = { ...u[i], type: e.target.value }; setEditingForm({ ...editingForm, fields: u }); }} className="border border-gray-300 rounded px-2 py-1 text-xs">{FORM_FIELD_TYPES.map(ft => <option key={ft.key} value={ft.key}>{ft.label}</option>)}</select>
                      <input type="text" value={field.placeholder} onChange={e => { const u = [...editingForm.fields]; u[i] = { ...u[i], placeholder: e.target.value }; setEditingForm({ ...editingForm, fields: u }); }} className="border border-gray-300 rounded px-2 py-1 text-xs col-span-2" placeholder="Placeholder" />
                    </div>
                    {(field.type === 'select' || field.type === 'multiselect' || field.type === 'radio') && <input type="text" value={field.options.join(', ')} onChange={e => { const u = [...editingForm.fields]; u[i] = { ...u[i], options: e.target.value.split(',').map(s => s.trim()).filter(Boolean) }; setEditingForm({ ...editingForm, fields: u }); }} className="w-full border border-gray-300 rounded px-2 py-1 text-xs mb-2" placeholder="Options (comma-separated)" />}
                    <label className="flex items-center gap-1 text-xs text-gray-500"><input type="checkbox" checked={field.required} onChange={e => { const u = [...editingForm.fields]; u[i] = { ...u[i], required: e.target.checked }; setEditingForm({ ...editingForm, fields: u }); }} /> Required</label>
                  </div>
                ))}
                <button onClick={() => setEditingForm({ ...editingForm, fields: [...editingForm.fields, { field_key: 'field_' + (editingForm.fields.length + 1), label: '', type: 'text', placeholder: '', required: false, options: [] }] })} className="text-xs text-blue-600 hover:underline">+ Add Field</button>
              </div>
            </div>
            <div className="px-5 py-3 border-t border-gray-200 flex justify-end gap-2">
              <button onClick={() => { setShowFormEditor(false); setEditingForm(null); }} className="px-4 py-2 text-sm border border-gray-300 rounded hover:bg-gray-50">Cancel</button>
              <button onClick={() => { updateForm(editingForm.id, editingForm); setShowFormEditor(false); setEditingForm(null); setToast('Form updated!'); }} className="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700">Save Form</button>
            </div>
          </div>
        </div>
      )}

      {showImportModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowImportModal(false)}>
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full" onClick={e => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">Import Configuration</h3>
              <button onClick={() => setShowImportModal(false)} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
            </div>
            <div className="p-5">
              <p className="text-sm text-gray-500 mb-3">Paste your exported JSON configuration below.</p>
              <textarea value={importText} onChange={e => setImportText(e.target.value)} className="w-full border border-gray-300 rounded px-3 py-2 text-xs font-mono h-40 outline-none" placeholder='{"industry": {...}, "sections": [...]}' />
            </div>
            <div className="px-5 py-3 border-t border-gray-200 flex justify-end gap-2">
              <button onClick={() => setShowImportModal(false)} className="px-4 py-2 text-sm border border-gray-300 rounded hover:bg-gray-50">Cancel</button>
              <button onClick={handleImport} className="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700">Import</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="fixed bottom-4 right-4 bg-gray-900 text-white text-sm px-5 py-3 rounded-lg shadow-lg z-50">{toast}</div>}
    </div>
  );
}
