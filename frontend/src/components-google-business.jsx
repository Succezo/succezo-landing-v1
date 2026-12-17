import { useState, useEffect, useCallback, useRef } from 'react';

/* ── Reusable UI Primitives ────────────────────────────────────────── */

const StarDisplay = ({ rating, size = 'sm' }) => {
  const sizeClasses = size === 'lg' ? 'w-5 h-5' : 'w-4 h-4';
  return (
    <div className="flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map(i => (
        <span key={i} className={`${sizeClasses} ${i <= Math.round(rating) ? 'text-yellow-400' : 'text-gray-300'}`}>&#9733;</span>
      ))}
    </div>
  );
};

const StatusBadge = ({ status }) => {
  const colors = {
    published: 'bg-green-100 text-green-700',
    scheduled: 'bg-blue-100 text-blue-700',
    draft: 'bg-gray-100 text-gray-600',
    failed: 'bg-red-100 text-red-700',
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${colors[status] || colors.draft}`}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
};

const PostTypeBadge = ({ type }) => {
  const colors = {
    Update: 'bg-blue-100 text-blue-700',
    Event: 'bg-purple-100 text-purple-700',
    Offer: 'bg-orange-100 text-orange-700',
    Product: 'bg-teal-100 text-teal-700',
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${colors[type] || colors.Update}`}>
      {type}
    </span>
  );
};

const SentimentBadge = ({ sentiment }) => {
  const colors = {
    positive: 'bg-green-100 text-green-700 border-green-200',
    neutral: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    negative: 'bg-red-100 text-red-700 border-red-200',
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${colors[sentiment] || colors.neutral}`}>
      {sentiment.charAt(0).toUpperCase() + sentiment.slice(1)}
    </span>
  );
};

const ToggleSwitch = ({ enabled, onChange, label }) => (
  <label className="relative inline-flex items-center cursor-pointer">
    <input type="checkbox" checked={enabled} onChange={onChange} className="sr-only peer" />
    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
    {label && <span className="ml-3 text-sm font-medium text-gray-700">{label}</span>}
  </label>
);

/* ── Mock Data ─────────────────────────────────────────────────────── */

const mockAccounts = [
  { id: 1, name: 'BOS AI HQ', address: '123 Main St, San Francisco, CA 94105', reviewsCount: 342, avgRating: 4.6, phone: '(415) 555-0199', website: 'https://bos.ai', category: 'Software Company', hours: 'Mon-Fri 9am-6pm' },
  { id: 2, name: 'BOS AI West', address: '456 Market St, Los Angeles, CA 90017', reviewsCount: 189, avgRating: 4.3, phone: '(213) 555-0144', website: 'https://bos.ai/west', category: 'Technology Services', hours: 'Mon-Fri 8am-5pm' },
  { id: 3, name: 'BOS AI Downtown', address: '789 Broadway, New York, NY 10003', reviewsCount: 521, avgRating: 4.8, phone: '(212) 555-0188', website: 'https://bos.ai/nyc', category: 'AI Consulting', hours: 'Mon-Sat 9am-7pm' },
];

const mockPosts = [
  { id: 1, type: 'Update', status: 'published', date: '2026-09-14T10:00:00Z', summary: 'We are excited to announce our new AI-powered scheduling feature now available for all clients. This feature automatically optimizes your calendar and reduces no-shows.', views: 2340, clicks: 186, cta: 'Learn More', url: 'https://bos.ai/schedule' },
  { id: 2, type: 'Event', status: 'scheduled', date: '2026-09-20T09:00:00Z', summary: 'Join us for our upcoming AI Summit 2026 - showcasing the latest innovations in artificial intelligence. Network with industry leaders and discover cutting-edge solutions.', views: 0, clicks: 0, cta: 'Register', url: 'https://bos.ai/summit2026' },
  { id: 3, type: 'Offer', status: 'draft', date: '2026-09-18T00:00:00Z', summary: 'Special discount: 20% off on all AI consulting services this month only. Limited time offer for new clients.', views: 0, clicks: 0, cta: 'Get Offer', url: '' },
  { id: 4, type: 'Product', status: 'published', date: '2026-09-10T14:30:00Z', summary: 'Introducing BOS AI Assistant Pro - your intelligent business companion with advanced automation, natural language processing, and seamless integrations.', views: 4520, clicks: 612, cta: 'View Product', url: 'https://bos.ai/pro' },
  { id: 5, type: 'Update', status: 'scheduled', date: '2026-09-25T08:00:00Z', summary: 'Check out our latest blog post on the future of enterprise AI. We explore trends, challenges, and opportunities for businesses adopting AI.', views: 0, clicks: 0, cta: 'Read More', url: 'https://bos.ai/blog' },
  { id: 6, type: 'Event', status: 'published', date: '2026-09-05T11:00:00Z', summary: 'Webinar: How to Leverage AI for Business Growth - Recording available now. Learn practical strategies from our expert panel.', views: 1890, clicks: 245, cta: 'Watch Now', url: 'https://bos.ai/webinar' },
  { id: 7, type: 'Update', status: 'published', date: '2026-09-01T08:00:00Z', summary: 'Our team has expanded! We have welcomed 15 new AI specialists to help serve you better across all our locations.', views: 3200, clicks: 178, cta: 'Meet the Team', url: 'https://bos.ai/team' },
  { id: 8, type: 'Offer', status: 'scheduled', date: '2026-09-30T00:00:00Z', summary: 'Free AI readiness assessment for all new clients. Discover how AI can transform your operations in 30 minutes.', views: 0, clicks: 0, cta: 'Get Assessment', url: 'https://bos.ai/assessment' },
];

const mockReviews = [
  { id: 1, name: 'Sarah Chen', rating: 5, date: '2026-09-13', text: 'Absolutely fantastic service! The AI scheduling tool has saved our team countless hours. Highly recommended for any business looking to modernize their operations.', sentiment: 'positive', replied: true, reply: 'Thank you Sarah! We are thrilled the scheduling feature is helping your team. Let us know if you need anything else!' },
  { id: 2, name: 'James Rodriguez', rating: 4, date: '2026-09-12', text: 'Great product overall. The interface is intuitive and the AI features are genuinely useful. Minor issues with setup but support was responsive.', sentiment: 'positive', replied: false },
  { id: 3, name: 'Emily Watson', rating: 2, date: '2026-09-11', text: 'Had some issues with the onboarding process. It took longer than expected to get everything configured. The team was helpful though once we got through.', sentiment: 'negative', replied: false },
  { id: 4, name: 'Michael Park', rating: 5, date: '2026-09-10', text: 'BOS AI transformed our operations. The automation capabilities are impressive and the ROI was visible within weeks of implementation.', sentiment: 'positive', replied: true, reply: 'Thank you Michael! Results like yours make all the hard work worth it. We would love to hear about your ROI story!' },
  { id: 5, name: 'Lisa Thompson', rating: 3, date: '2026-09-09', text: 'Decent product. Some features work well, others feel like they need more development. Pricing could be more flexible for small teams.', sentiment: 'neutral', replied: false },
  { id: 6, name: 'David Kim', rating: 1, date: '2026-09-08', text: 'Disappointed with the latest update. Features that were working fine are now buggy and customer support response time has been slow.', sentiment: 'negative', replied: false },
  { id: 7, name: 'Rachel Green', rating: 5, date: '2026-09-07', text: 'Best AI solution we have adopted this year. The team at BOS AI is knowledgeable and the platform keeps getting better with each update.', sentiment: 'positive', replied: true, reply: 'Thank you Rachel! Your kind words mean a lot to our entire team. We have big updates coming this quarter!' },
  { id: 8, name: 'Tom Baker', rating: 4, date: '2026-09-06', text: 'Solid platform with good documentation. Would love to see more integration options in the future. Overall a positive experience working with their team.', sentiment: 'positive', replied: false },
  { id: 9, name: 'Angela Martinez', rating: 5, date: '2026-09-05', text: 'The customer support is outstanding. They helped us customize the AI models to fit our specific industry needs. Very impressed with the results we have achieved.', sentiment: 'positive', replied: false },
  { id: 10, name: 'Chris Johnson', rating: 2, date: '2026-09-04', text: 'The product has potential but we experienced multiple crashes during the first week. Needs better stability testing before release. The support team acknowledged the bugs but no fix yet.', sentiment: 'negative', replied: false },
  { id: 11, name: 'Patricia Lee', rating: 4, date: '2026-09-03', text: 'Good experience overall. The AI chatbot integration works well with our website. Some advanced features could use better documentation.', sentiment: 'positive', replied: true, reply: 'Thank you Patricia! We have updated our documentation portal with new guides. Check it out at docs.bos.ai' },
  { id: 12, name: 'Robert Taylor', rating: 3, date: '2026-09-02', text: 'It works as advertised but the learning curve is steeper than expected. More training resources would help new users get started faster.', sentiment: 'neutral', replied: false },
  { id: 13, name: 'Sophia Williams', rating: 4, date: '2026-09-01', text: 'Very impressed with the level of customization available. We were able to tailor the AI to our specific use case with minimal configuration.', sentiment: 'positive', replied: true, reply: 'Thank you Sophia! We take pride in our flexible platform. If you ever need help with advanced customization, our team is here to assist.' },
  { id: 14, name: 'Brian Adams', rating: 3, date: '2026-08-31', text: 'The core functionality is solid but I wish there were more third-party integrations. Hoping they expand the connector library soon. The team was responsive to feedback.', sentiment: 'neutral', replied: true, reply: 'Thanks Brian! We are actively working on new connectors. Stay tuned for our Q4 release which includes 12 new integrations.' },
  { id: 15, name: 'Olivia Brown', rating: 5, date: '2026-08-30', text: 'Switched from a competitor and the difference is night and day. BOS AI is faster, more intuitive, and the support team actually responds quickly. Migration was seamless.', sentiment: 'positive', replied: false },
  { id: 16, name: 'Nathan Clark', rating: 2, date: '2026-08-29', text: 'Billing issues caused a service interruption. The auto-renewal was confusing and it took several days to restore access after paying. Needs better transparency around billing and clearer communication about plan changes.', sentiment: 'negative', replied: false },
  { id: 17, name: 'Victoria Reyes', rating: 5, date: '2026-08-28', text: 'The AI analytics module alone is worth the price. We have gained incredible insights into customer behavior patterns that we never had before. Highly recommended for data-driven teams.', sentiment: 'positive', replied: true, reply: 'Thank you Victoria! The analytics module is one of our most popular features. We are releasing even more advanced reporting next month!' },
  { id: 18, name: 'Kevin Nguyen', rating: 4, date: '2026-08-27', text: 'Solid enterprise solution. The API is well-documented and our developers were able to integrate it quickly. Some dashboard customization options would be nice but overall very satisfied.', sentiment: 'positive', replied: false },
  { id: 19, name: 'Diana Foster', rating: 1, date: '2026-08-26', text: 'Extremely frustrated with the data export feature. It never works properly and formats are inconsistent. Spent hours trying to export quarterly reports. Needs urgent attention.', sentiment: 'negative', replied: false },
  { id: 20, name: 'Alex Morgan', rating: 4, date: '2026-08-25', text: 'Been using BOS AI for 8 months now. The platform keeps improving with regular updates. The new workflow automation features have really streamlined our operations. Great value for money.', sentiment: 'positive', replied: true, reply: 'Thank you Alex! It is great to hear that the workflow automation is making a real difference for your team. We have more exciting features planned for Q4!' },
];

const mockQuestions = [
  { id: 1, question: 'Do you offer remote consultation services?', author: 'Anna Lee', date: '2026-09-12', answered: true, answer: 'Yes! We offer fully remote consultations via video call. You can schedule one through our booking portal or by calling our main number.' },
  { id: 2, question: 'What is your typical response time for enterprise inquiries?', author: 'Bob Martin', date: '2026-09-11', answered: false, answer: '' },
  { id: 3, question: 'Is there a free trial available for new customers?', author: 'Carla Diaz', date: '2026-09-10', answered: true, answer: 'Yes, we offer a 14-day free trial with full feature access. No credit card is required to get started. You can sign up on our website.' },
  { id: 4, question: 'Can your AI integrate with our existing CRM?', author: 'Dan Wilson', date: '2026-09-09', answered: false, answer: '' },
  { id: 5, question: 'Do you have plans for a mobile app?', author: 'Eva Martinez', date: '2026-09-08', answered: true, answer: 'Yes! Our mobile app for iOS and Android is launching in Q4 2026. You can sign up for early access on our website to be notified.' },
  { id: 6, question: 'What industries do you serve?', author: 'Frank Liu', date: '2026-09-07', answered: true, answer: 'We serve a wide range of industries including healthcare, finance, retail, manufacturing, and professional services. Our AI solutions are highly customizable.' },
  { id: 7, question: 'Is there a setup fee for enterprise plans?', author: 'Grace Hopper', date: '2026-09-06', answered: false, answer: '' },
  { id: 8, question: 'Do you offer training for new team members?', author: 'Henry Ford', date: '2026-09-05', answered: true, answer: 'Absolutely! We provide comprehensive onboarding and training for all new team members, including video tutorials and live sessions with our experts. We also offer certification programs.' },
  { id: 9, question: 'What AI models do you use?', author: 'Iris Chang', date: '2026-09-04', answered: true, answer: 'We use a combination of proprietary and open-source models including fine-tuned versions of GPT, Claude, and custom transformer architectures tailored to specific industries.' },
  { id: 10, question: 'How do you handle data privacy and security?', author: 'Jack Robinson', date: '2026-09-03', answered: false, answer: '' },
  { id: 11, question: 'Can I downgrade my plan if needed?', author: 'Kate Anderson', date: '2026-09-02', answered: true, answer: 'Yes, you can downgrade your plan at any time. Changes take effect at the start of your next billing cycle. You will retain access to your data and settings.' },
  { id: 12, question: 'Do you offer white-label solutions?', author: 'Leo Martinez', date: '2026-09-01', answered: false, answer: '' },
  { id: 13, question: 'What is the maximum number of users per plan?', author: 'Mia Thompson', date: '2026-08-31', answered: true, answer: 'Our Starter plan supports up to 5 users, Pro supports 25, and Enterprise has no limit. Custom plans are available for organizations with specific needs.' },
  { id: 14, question: 'Is there an API available for custom integrations?', author: 'Nick Parker', date: '2026-08-30', answered: true, answer: 'Yes, we offer a RESTful API and GraphQL endpoint for all Pro and Enterprise plans. Documentation is available at developers.bos.ai with SDKs for Python, Node.js, and Ruby.' },
  { id: 15, question: 'How often do you release updates?', author: 'Olivia Davis', date: '2026-08-29', answered: false, answer: '' },
  { id: 16, question: 'Do you have SOC 2 compliance?', author: 'Paul White', date: '2026-08-28', answered: true, answer: 'Yes, BOS AI is SOC 2 Type II certified. We undergo annual audits and maintain strict data handling procedures. Security is our top priority.' },
];
];

const mockInsights = {
  totalViews: 187420,
  phoneClicks: 3842,
  directionRequests: 2190,
  websiteClicks: 15670,
  viewsByDay: Array.from({ length: 30 }, (_, i) => ({
    day: `Sep ${i + 1}`,
    views: Math.floor(Math.random() * 8000) + 2000,
  })),
  dayOfWeek: [
    { day: 'Monday', views: 12400 },
    { day: 'Tuesday', views: 14200 },
    { day: 'Wednesday', views: 15800 },
    { day: 'Thursday', views: 13900 },
    { day: 'Friday', views: 11200 },
    { day: 'Saturday', views: 7800 },
    { day: 'Sunday', views: 6500 },
  ],
  devices: [
    { device: 'Mobile', pct: 68, count: 127400 },
    { device: 'Desktop', pct: 26, count: 48700 },
    { device: 'Tablet', pct: 6, count: 11220 },
  ],
  searchTerms: [
    { term: 'BOS AI', volume: 45200, change: '+12%' },
    { term: 'AI scheduling software', volume: 28900, change: '+8%' },
    { term: 'business automation', volume: 18500, change: '+3%' },
    { term: 'AI consulting services', volume: 14200, change: '+15%' },
    { term: 'enterprise AI platform', volume: 9800, change: '+22%' },
    { term: 'chatbot integration', volume: 7600, change: '+18%' },
  ],
  reviewsPerMonth: [
    { month: 'Jan', count: 28 },
    { month: 'Feb', count: 35 },
    { month: 'Mar', count: 42 },
    { month: 'Apr', count: 31 },
    { month: 'May', count: 48 },
    { month: 'Jun', count: 55 },
    { month: 'Jul', count: 67 },
    { month: 'Aug', count: 72 },
    { month: 'Sep', count: 45 },
  ],
  ratingDistribution: [
    { stars: 5, count: 218 },
    { stars: 4, count: 89 },
    { stars: 3, count: 24 },
    { stars: 2, count: 8 },
    { stars: 1, count: 3 },
  ],
  customerActions: [
    { action: 'Website Visits', count: 15670, change: '+11.2%' },
    { action: 'Phone Calls', count: 3842, change: '+3.1%' },
    { action: 'Direction Requests', count: 2190, change: '+5.7%' },
    { action: 'Photo Views', count: 89200, change: '+22.4%' },
    { action: 'Post Engagement', count: 10520, change: '+18.6%' },
  ],
};

const mockMedia = [
  { id: 1, type: 'photo', category: 'COVER', url: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=600', caption: 'Office front view', featured: true, date: '2026-09-01' },
  { id: 2, type: 'photo', category: 'PROFILE', url: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=600', caption: 'Team photo 2026', featured: true, date: '2026-09-02' },
  { id: 3, type: 'photo', category: 'EXTERIOR', url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=600', caption: 'Building exterior', featured: false, date: '2026-09-03' },
  { id: 4, type: 'photo', category: 'INTERIOR', url: 'https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=600', caption: 'Conference room', featured: false, date: '2026-09-04' },
  { id: 5, type: 'photo', category: 'PRODUCT', url: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=600', caption: 'Product demo screenshot', featured: true, date: '2026-09-05' },
  { id: 6, type: 'photo', category: 'TEAM', url: 'https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=600', caption: 'Engineering team', featured: false, date: '2026-09-06' },
  { id: 7, type: 'photo', category: 'EXTERIOR', url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600', caption: 'Rooftop view', featured: false, date: '2026-09-07' },
  { id: 8, type: 'photo', category: 'INTERIOR', url: 'https://images.unsplash.com/photo-1604328698692-f76ea9498e76?w=600', caption: 'Workspace area', featured: false, date: '2026-09-08' },
  { id: 9, type: 'photo', category: 'TEAM', url: 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=600', caption: 'Team collaboration session', featured: false, date: '2026-09-09' },
  { id: 10, type: 'photo', category: 'PRODUCT', url: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=600', caption: 'Security dashboard', featured: false, date: '2026-09-10' },
  { id: 11, type: 'photo', category: 'INTERIOR', url: 'https://images.unsplash.com/photo-1497215842964-222b430dc094?w=600', caption: 'Lounge area', featured: false, date: '2026-09-11' },
  { id: 12, type: 'photo', category: 'COVER', url: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=600', caption: 'Event space', featured: false, date: '2026-09-12' },
  { id: 13, type: 'video', category: 'PRODUCT', url: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=600', caption: 'Product demo video', featured: false, date: '2026-09-13' },
  { id: 14, type: 'photo', category: 'TEAM', url: 'https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=600', caption: 'Team workshop 2026', featured: true, date: '2026-09-14' },
  { id: 15, type: 'photo', category: 'INTERIOR', url: 'https://images.unsplash.com/photo-1604328698692-f76ea9498e76?w=600', caption: 'Meeting pods', featured: false, date: '2026-09-15' },
  { id: 16, type: 'photo', category: 'EXTERIOR', url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=600', caption: 'Main entrance evening', featured: false, date: '2026-09-16' },
  { id: 17, type: 'photo', category: 'PRODUCT', url: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=600', caption: 'Dashboard screenshot', featured: false, date: '2026-09-17' },
  { id: 18, type: 'photo', category: 'PROFILE', url: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=600', caption: 'Leadership team photo', featured: true, date: '2026-09-18' },
  { id: 19, type: 'photo', category: 'INTERIOR', url: 'https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=600', caption: 'Lobby reception area', featured: false, date: '2026-09-19' },
  { id: 20, type: 'video', category: 'PRODUCT', url: 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=600', caption: 'Customer success story video', featured: false, date: '2026-09-20' },
  { id: 21, type: 'photo', category: 'TEAM', url: 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=600', caption: 'All hands meeting', featured: true, date: '2026-09-21' },
  { id: 22, type: 'photo', category: 'PRODUCT', url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=600', caption: 'AI chip hardware', featured: false, date: '2026-09-22' },
  { id: 23, type: 'photo', category: 'EXTERIOR', url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=600', caption: 'Parking area view', featured: false, date: '2026-09-23' },
  { id: 24, type: 'video', category: 'PROFILE', url: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=600', caption: 'Company overview video', featured: true, date: '2026-09-24' },
];

const mockWorkflows = [
  { id: 1, name: 'Auto-reply to Positive Reviews', trigger: 'review_positive', active: true, runCount: 234, lastRun: '2026-09-13T15:00:00Z', actions: ['auto_reply_review'], description: 'Automatically thank customers who leave 4-5 star reviews with a personalized message.', detailedDescription: 'This workflow triggers when a review with 4 or more stars is posted. It generates a warm, personalized thank-you reply referencing the reviewer by name and highlighting key positives.' },
  { id: 2, name: 'Escalate Negative Reviews', trigger: 'review_negative', active: true, runCount: 89, lastRun: '2026-09-12T09:00:00Z', actions: ['notify_team', 'create_task'], description: 'Alert the support team and create a follow-up task when a 1-2 star review is posted.', detailedDescription: 'When a negative review is detected, the workflow immediately notifies the support team via Slack and creates a follow-up task in the project management system with a 24-hour deadline.' },
  { id: 3, name: 'Answer New Questions', trigger: 'new_question', active: false, runCount: 56, lastRun: '2026-09-10T11:00:00Z', actions: ['auto_answer_question'], description: 'Auto-answer common business questions based on a knowledge base.', detailedDescription: 'This workflow uses our knowledge base to automatically answer frequently asked questions. Unrecognized questions are forwarded to the team for manual response.' },
  { id: 4, name: 'Save Reviews to CRM', trigger: 'new_review', active: true, runCount: 421, lastRun: '2026-09-13T16:00:00Z', actions: ['save_to_crm'], description: 'Sync all new reviews to the CRM system for centralized tracking and analytics.', detailedDescription: 'Every new review is automatically synced to the CRM as a contact record with the review content, rating, and sentiment analysis tagged for reporting.' },
  { id: 5, name: 'Team Alert on New Question', trigger: 'new_question', active: true, runCount: 34, lastRun: '2026-09-11T14:00:00Z', actions: ['notify_team'], description: 'Notify the team when a new question is asked that needs a manual response.', detailedDescription: 'Sends a notification to the designated team channel when a new question is posted. If the auto-answer workflow is enabled, it only alerts for questions the system cannot answer.' },
  { id: 6, name: 'Daily Performance Report', trigger: 'post_published', active: true, runCount: 156, lastRun: '2026-09-13T06:00:00Z', actions: ['save_to_crm', 'create_task'], description: 'Generate and distribute a daily performance summary after each post is published.', detailedDescription: 'Creates a daily report with view counts, engagement metrics, and comparative performance data. Stores in CRM and creates a review task if performance is below threshold.' },
];

const workflowHistory = [
  { id: 1, workflow: 'Auto-reply to Positive Reviews', triggeredAt: '2026-09-13T15:00:00Z', status: 'success', detail: 'Replied to review from Sarah Chen - "Thank you for the 5-star review!"' },
  { id: 2, workflow: 'Escalate Negative Reviews', triggeredAt: '2026-09-12T09:00:00Z', status: 'success', detail: 'Task created for review from Emily Watson - assigned to support team' },
  { id: 3, workflow: 'Save Reviews to CRM', triggeredAt: '2026-09-12T08:30:00Z', status: 'success', detail: 'Review synced from James Rodriguez to CRM contact record' },
  { id: 4, workflow: 'Auto-reply to Positive Reviews', triggeredAt: '2026-09-10T16:00:00Z', status: 'success', detail: 'Replied to review from Rachel Green - "Thank you for your kind words!"' },
  { id: 5, workflow: 'Daily Performance Report', triggeredAt: '2026-09-10T06:00:00Z', status: 'success', detail: 'Daily report generated with 847 total views across all posts' },
  { id: 6, workflow: 'Escalate Negative Reviews', triggeredAt: '2026-09-08T10:00:00Z', status: 'failed', detail: 'CRM connection timeout for David Kim review - retry scheduled' },
  { id: 7, workflow: 'Team Alert on New Question', triggeredAt: '2026-09-07T12:00:00Z', status: 'success', detail: 'Team notified about question from Dan Wilson in #support channel' },
  { id: 8, workflow: 'Answer New Questions', triggeredAt: '2026-09-06T14:00:00Z', status: 'success', detail: 'Auto-answered question from Anna Lee about remote consultations' },
  { id: 9, workflow: 'Daily Performance Report', triggeredAt: '2026-09-05T06:00:00Z', status: 'success', detail: 'Daily report generated with 723 total views across all posts' },
  { id: 10, workflow: 'Escalate Negative Reviews', triggeredAt: '2026-09-04T16:00:00Z', status: 'success', detail: 'Task created for review from Nathan Clark - assigned to billing team' },
  { id: 11, workflow: 'Save Reviews to CRM', triggeredAt: '2026-09-03T08:00:00Z', status: 'success', detail: 'Review synced from Olivia Brown to CRM contact record' },
  { id: 12, workflow: 'Auto-reply to Positive Reviews', triggeredAt: '2026-09-02T11:00:00Z', status: 'success', detail: 'Replied to review from Alex Morgan - "Thank you for your continued support!"' },
];

const categoryColors = {
  COVER: 'bg-indigo-100 text-indigo-700',
  PROFILE: 'bg-blue-100 text-blue-700',
  EXTERIOR: 'bg-green-100 text-green-700',
  INTERIOR: 'bg-amber-100 text-amber-700',
  PRODUCT: 'bg-purple-100 text-purple-700',
  TEAM: 'bg-rose-100 text-rose-700',
};

const NAV_ITEMS = [
  { key: 'overview', label: 'Overview', icon: '\u{1F4CA}' },
  { key: 'posts', label: 'Posts', icon: '\u{1F4DD}' },
  { key: 'reviews', label: 'Reviews', icon: '⭐' },
  { key: 'qa', label: 'Q&A', icon: '\u{1F4AC}' },
  { key: 'insights', label: 'Insights', icon: '\u{1F4C8}' },
  { key: 'media', label: 'Media', icon: '\u{1F5BC}️' },
  { key: 'workflows', label: 'Workflows', icon: '⚡' },
];

/* ── Main Component ────────────────────────────────────────────────── */

export default function GoogleBusinessPanel() {
  const [view, setView] = useState('overview');
  const [accounts, setAccounts] = useState([]);
  const [posts, setPosts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [insights, setInsights] = useState(null);
  const [media, setMedia] = useState([]);
  const [workflows, setWorkflows] = useState([]);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [connectOAuth, setConnectOAuth] = useState(false);
  const [replyForm, setReplyForm] = useState({});
  const [syncLoading, setSyncLoading] = useState(false);

  const [postType, setPostType] = useState('Update');
  const [postTopicType, setPostTopicType] = useState('');
  const [postSummary, setPostSummary] = useState('');
  const [postCta, setPostCta] = useState('');
  const [postUrl, setPostUrl] = useState('');
  const [postMediaUrls, setPostMediaUrls] = useState('');
  const [postScheduleDate, setPostScheduleDate] = useState('');
  const [postTab, setPostTab] = useState('published');
  const [bulkScheduleDate, setBulkScheduleDate] = useState('');
  const [selectedPosts, setSelectedPosts] = useState([]);
  const [bulkReplyMessage, setBulkReplyMessage] = useState('');
  const [bulkReplyReviews, setBulkReplyReviews] = useState([]);
  const [reviewRatingFilter, setReviewRatingFilter] = useState(0);
  const [reviewTab, setReviewTab] = useState('all');
  const [showAutoReplySettings, setShowAutoReplySettings] = useState(false);
  const [autoReplyEnabled, setAutoReplyEnabled] = useState(false);
  const [autoReplyTemplate, setAutoReplyTemplate] = useState('');
  const [questionTab, setQuestionTab] = useState('all');
  const [insightRange, setInsightRange] = useState('30d');
  const [newWorkflowName, setNewWorkflowName] = useState('');
  const [newWorkflowTrigger, setNewWorkflowTrigger] = useState('new_review');
  const [newWorkflowActions, setNewWorkflowActions] = useState([]);
  const [showCreateWorkflow, setShowCreateWorkflow] = useState(false);
  const [uploadForm, setUploadForm] = useState({ category: 'EXTERIOR', caption: '', featured: false });
  const [replyText, setReplyText] = useState('');
  const [activeReplyId, setActiveReplyId] = useState(null);
  const [answerText, setAnswerText] = useState('');
  const [activeAnswerId, setActiveAnswerId] = useState(null);
  const [activeBulkSelect, setActiveBulkSelect] = useState(false);
  const [selectedBulkReviews, setSelectedBulkReviews] = useState([]);
  const [selectedBulkQuestions, setSelectedBulkQuestions] = useState([]);
  const [newWorkflowDesc, setNewWorkflowDesc] = useState('');
  const [mediaDragIndex, setMediaDragIndex] = useState(null);
  const [aiReplySuggestion, setAiReplySuggestion] = useState('');
  const [showAccountDetail, setShowAccountDetail] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const fileInputRef = useRef(null);

  useEffect(() => {
    setAccounts(mockAccounts);
    setPosts(mockPosts);
    setReviews(mockReviews);
    setQuestions(mockQuestions);
    setInsights(mockInsights);
    setMedia(mockMedia);
    setWorkflows(mockWorkflows);
  }, []);

  const showToast = useCallback((message) => {
    setToastMessage(message);
    setTimeout(() => setToastMessage(''), 3000);
  }, []);

  const handleConnectOAuth = useCallback(() => {
    setConnectOAuth(true);
    setTimeout(() => {
      const newAccount = {
        id: Date.now(),
        name: 'New Business Location',
        address: 'Unknown address',
        reviewsCount: 0,
        avgRating: 0,
        phone: '',
        website: '',
        category: '',
        hours: '',
      };
      setAccounts(prev => [...prev, newAccount]);
      setSelectedAccount(newAccount);
      setConnectOAuth(false);
      showToast('Account connected successfully');
    }, 2000);
  }, [showToast]);

  const handleSync = useCallback(() => {
    setSyncLoading(true);
    setTimeout(() => {
      setSyncLoading(false);
      showToast('Data synced successfully');
    }, 2500);
  }, [showToast]);

  const handlePublishPost = useCallback(() => {
    if (!postSummary.trim()) {
      showToast('Please enter a post summary');
      return;
    }
    const newPost = {
      id: Date.now(),
      type: postType,
      status: postScheduleDate ? 'scheduled' : 'published',
      date: postScheduleDate ? new Date(postScheduleDate).toISOString() : new Date().toISOString(),
      summary: postSummary,
      views: postScheduleDate ? 0 : Math.floor(Math.random() * 5000),
      clicks: postScheduleDate ? 0 : Math.floor(Math.random() * 500),
      cta: postCta || 'Learn More',
      url: postUrl,
    };
    setPosts(prev => [newPost, ...prev]);
    setPostSummary('');
    setPostUrl('');
    setPostMediaUrls('');
    setPostScheduleDate('');
    setPostCta('');
    showToast(postScheduleDate ? 'Post scheduled successfully' : 'Post published successfully');
  }, [postType, postSummary, postCta, postUrl, postMediaUrls, postScheduleDate, showToast]);

  const handleSaveReply = useCallback((reviewId) => {
    const text = replyForm[reviewId];
    if (!text || !text.trim()) return;
    setReviews(prev => prev.map(r => r.id === reviewId ? { ...r, replied: true, reply: text } : r));
    setReplyForm(prev => {
      const next = { ...prev };
      delete next[reviewId];
      return next;
    });
    setActiveReplyId(null);
    showToast('Reply saved');
  }, [replyForm, showToast]);

  const handleBulkReply = useCallback(() => {
    if (!bulkReplyMessage.trim() || bulkReplyReviews.length === 0) return;
    setReviews(prev => prev.map(r => bulkReplyReviews.includes(r.id) ? { ...r, replied: true, reply: bulkReplyMessage } : r));
    setBulkReplyMessage('');
    setBulkReplyReviews([]);
    setActiveBulkSelect(false);
    showToast(`Bulk reply sent to ${bulkReplyReviews.length} reviews`);
  }, [bulkReplyMessage, bulkReplyReviews, showToast]);

  const handleAnswerQuestion = useCallback((questionId) => {
    if (!answerText.trim()) return;
    setQuestions(prev => prev.map(q => q.id === questionId ? { ...q, answered: true, answer: answerText } : q));
    setAnswerText('');
    setActiveAnswerId(null);
    showToast('Answer submitted');
  }, [answerText, showToast]);

  const handleBulkAnswer = useCallback(() => {
    if (!answerText.trim() || selectedBulkQuestions.length === 0) return;
    setQuestions(prev => prev.map(q => selectedBulkQuestions.includes(q.id) ? { ...q, answered: true, answer: answerText } : q));
    setSelectedBulkQuestions([]);
    setAnswerText('');
    showToast(`Bulk answer sent to ${selectedBulkQuestions.length} questions`);
  }, [answerText, selectedBulkQuestions, showToast]);

  const handleUploadMedia = useCallback(() => {
    if (!uploadForm.caption.trim()) {
      showToast('Please enter a caption');
      return;
    }
    const newMedia = {
      id: Date.now(),
      type: 'photo',
      category: uploadForm.category,
      url: `https://images.unsplash.com/photo-${Date.now().toString().slice(-8)}?w=600`,
      caption: uploadForm.caption,
      featured: uploadForm.featured,
      date: new Date().toISOString().split('T')[0],
    };
    setMedia(prev => [newMedia, ...prev]);
    setUploadForm({ category: 'EXTERIOR', caption: '', featured: false });
    showToast('Media uploaded successfully');
  }, [uploadForm, showToast]);

  const handleDragReorder = useCallback((fromIndex, toIndex) => {
    setMedia(prev => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  }, []);

  const handleCreateWorkflow = useCallback(() => {
    if (!newWorkflowName.trim()) {
      showToast('Please enter a workflow name');
      return;
    }
    const newWorkflow = {
      id: Date.now(),
      name: newWorkflowName,
      trigger: newWorkflowTrigger,
      active: true,
      runCount: 0,
      lastRun: null,
      actions: newWorkflowActions,
      description: newWorkflowDesc,
      detailedDescription: newWorkflowDesc,
    };
    setWorkflows(prev => [...prev, newWorkflow]);
    setNewWorkflowName('');
    setNewWorkflowTrigger('new_review');
    setNewWorkflowActions([]);
    setNewWorkflowDesc('');
    setShowCreateWorkflow(false);
    showToast('Workflow created successfully');
  }, [newWorkflowName, newWorkflowTrigger, newWorkflowActions, newWorkflowDesc, showToast]);

  const toggleWorkflowAction = useCallback((action) => {
    setNewWorkflowActions(prev =>
      prev.includes(action) ? prev.filter(a => a !== action) : [...prev, action]
    );
  }, []);

  const toggleWorkflow = useCallback((workflowId) => {
    setWorkflows(prev => prev.map(w => w.id === workflowId ? { ...w, active: !w.active } : w));
  }, []);

  const deleteWorkflow = useCallback((workflowId) => {
    setWorkflows(prev => prev.filter(w => w.id !== workflowId));
    showToast('Workflow deleted');
  }, [showToast]);

  const toggleSelectReview = useCallback((reviewId) => {
    setSelectedBulkReviews(prev =>
      prev.includes(reviewId) ? prev.filter(id => id !== reviewId) : [...prev, reviewId]
    );
  }, []);

  const toggleSelectQuestion = useCallback((questionId) => {
    setSelectedBulkQuestions(prev =>
      prev.includes(questionId) ? prev.filter(id => id !== questionId) : [...prev, questionId]
    );
  }, []);

  const handleSelectAllReviews = useCallback(() => {
    const filtered = reviewRatingFilter > 0 ? reviews.filter(r => r.rating === reviewRatingFilter) : reviews;
    const unanswered = reviewTab === 'unanswered' ? filtered.filter(r => !r.replied) : filtered;
    const allIds = unanswered.map(r => r.id);
    setSelectedBulkReviews(prev => prev.length === allIds.length ? [] : allIds);
  }, [reviews, reviewRatingFilter, reviewTab]);

  const handleSelectAllQuestions = useCallback(() => {
    const unanswered = questionTab === 'unanswered' ? questions.filter(q => !q.answered) : questions;
    const allIds = unanswered.map(q => q.id);
    setSelectedBulkQuestions(prev => prev.length === allIds.length ? [] : allIds);
  }, [questions, questionTab]);

  const getFilteredReviews = useCallback(() => {
    let filtered = reviews;
    if (reviewRatingFilter > 0) {
      filtered = filtered.filter(r => r.rating === reviewRatingFilter);
    }
    if (reviewTab === 'unanswered') {
      filtered = filtered.filter(r => !r.replied);
    }
    return filtered;
  }, [reviews, reviewRatingFilter, reviewTab]);

  const getFilteredQuestions = useCallback(() => {
    if (questionTab === 'unanswered') {
      return questions.filter(q => !q.answered);
    }
    return questions;
  }, [questions, questionTab]);

  const getFilteredPosts = useCallback(() => {
    return posts.filter(p => p.status === postTab);
  }, [posts, postTab]);

  const generateAiSuggestion = useCallback((review) => {
    const suggestions = {
      positive: `Thank you so much for your kind words, ${review.name.split(' ')[0]}! We are delighted that our service exceeded your expectations. We look forward to serving you again soon.`,
      neutral: `Thank you for your feedback, ${review.name.split(' ')[0]}. We appreciate you taking the time to share your experience. We would love to discuss how we can better meet your needs.`,
      negative: `We sincerely apologize for your experience, ${review.name.split(' ')[0]}. This is not the standard we hold ourselves to. Could you please reach out to our support team directly so we can make this right?`,
    };
    return suggestions[review.sentiment] || suggestions.neutral;
  }, []);

  const avgRating = reviews.length > 0 ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1) : '0.0';
  const totalPosts = posts.length;
  const totalReviews = reviews.length;
  const qaCount = questions.length;
  const publishedPosts = posts.filter(p => p.status === 'published').length;
  const scheduledPosts = posts.filter(p => p.status === 'scheduled').length;
  const draftPosts = posts.filter(p => p.status === 'draft').length;
  const unansweredReviews = reviews.filter(r => !r.replied).length;
  const unansweredQuestions = questions.filter(q => !q.answered).length;
  const positiveReviews = reviews.filter(r => r.sentiment === 'positive').length;
  const negativeReviews = reviews.filter(r => r.sentiment === 'negative').length;
  const neutralReviews = reviews.filter(r => r.sentiment === 'neutral').length;

  const renderOverview = () => (
    <div className="space-y-6">
      {selectedAccount ? (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-900">{selectedAccount.name}</h2>
              <p className="text-sm text-gray-500 mt-1">{selectedAccount.address}</p>
              <div className="flex items-center gap-4 mt-2">
                <span className="text-xs text-gray-400">{selectedAccount.category}</span>
                <span className="text-xs text-gray-400">{selectedAccount.hours}</span>
                <span className="text-xs text-gray-400">{selectedAccount.phone}</span>
              </div>
            </div>
            <button onClick={() => setShowAccountDetail(!showAccountDetail)} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition">
              {showAccountDetail ? 'Hide Details' : 'Show Details'}
            </button>
          </div>
          {showAccountDetail && (
            <div className="mt-4 pt-4 border-t border-gray-200 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-gray-500">Phone</p>
                <p className="text-sm font-medium text-gray-900">{selectedAccount.phone || 'Not set'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Website</p>
                <p className="text-sm font-medium text-blue-600">{selectedAccount.website || 'Not set'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Category</p>
                <p className="text-sm font-medium text-gray-900">{selectedAccount.category || 'Not set'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Hours</p>
                <p className="text-sm font-medium text-gray-900">{selectedAccount.hours || 'Not set'}</p>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-8 text-center">
          <p className="text-blue-800 font-medium mb-2">No account connected</p>
          <p className="text-blue-600 text-sm mb-4">Connect a Google Business Profile to get started.</p>
          <button onClick={handleConnectOAuth} disabled={connectOAuth} className="px-6 py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition disabled:opacity-50">
            {connectOAuth ? 'Connecting...' : 'Connect Account'}
          </button>
        </div>
      )}

      {accounts.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-900 mb-3">Connected Accounts</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {accounts.map(account => (
              <button
                key={account.id}
                onClick={() => setSelectedAccount(account)}
                className={`text-left p-3 rounded-lg border transition ${selectedAccount?.id === account.id ? 'border-blue-400 bg-blue-50' : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'}`}
              >
                <p className="font-medium text-sm text-gray-900">{account.name}</p>
                <p className="text-xs text-gray-500 truncate">{account.address}</p>
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="text-xs text-gray-400">{account.reviewsCount} reviews</span>
                  <span className="text-xs text-gray-400">&#183;</span>
                  <span className="text-xs text-yellow-600 font-medium">{account.avgRating} &#9733;</span>
                </div>
              </button>
            ))}
          </div>
          <button onClick={handleConnectOAuth} disabled={connectOAuth} className="mt-3 px-4 py-2 border-2 border-dashed border-gray-300 text-gray-500 rounded-lg text-sm font-medium hover:border-gray-400 hover:text-gray-700 transition w-full">
            {connectOAuth ? 'Connecting...' : '+ Connect Another Account'}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-gray-500">Total Reviews</p>
            <span className="text-2xl">&#x1F4AC;</span>
          </div>
          <p className="text-3xl font-bold text-gray-900">{totalReviews}</p>
          <p className="text-xs text-gray-400 mt-1">{unansweredReviews} unanswered</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-gray-500">Avg Rating</p>
            <span className="text-2xl">&#x2B50;</span>
          </div>
          <div className="flex items-center gap-3">
            <p className="text-3xl font-bold text-gray-900">{avgRating}</p>
            <StarDisplay rating={parseFloat(avgRating)} size="lg" />
          </div>
          <div className="flex gap-2 mt-2">
            <span className="text-xs text-green-600 font-medium">+{positiveReviews} positive</span>
            <span className="text-xs text-yellow-600 font-medium">{neutralReviews} neutral</span>
            <span className="text-xs text-red-600 font-medium">{negativeReviews} negative</span>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-gray-500">Total Posts</p>
            <span className="text-2xl">&#x1F4DD;</span>
          </div>
          <p className="text-3xl font-bold text-gray-900">{totalPosts}</p>
          <div className="flex gap-2 mt-2">
            <span className="text-xs text-green-600 font-medium">{publishedPosts} published</span>
            <span className="text-xs text-blue-600 font-medium">{scheduledPosts} scheduled</span>
            <span className="text-xs text-gray-500 font-medium">{draftPosts} drafts</span>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-gray-500">Q&amp;A Count</p>
            <span className="text-2xl">&#x1F4AC;</span>
          </div>
          <p className="text-3xl font-bold text-gray-900">{qaCount}</p>
          <p className="text-xs text-gray-400 mt-1">{unansweredQuestions} unanswered</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Reviews</h3>
          <div className="space-y-4">
            {reviews.slice(0, 5).map(review => (
              <div key={review.id} className="border-b border-gray-100 pb-3 last:border-0 last:pb-0">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center text-xs font-medium text-gray-600">
                      {review.name.split(' ').map(n => n[0]).join('')}
                    </div>
                    <div>
                      <span className="font-medium text-sm text-gray-900">{review.name}</span>
                      <StarDisplay rating={review.rating} />
                    </div>
                  </div>
                  <SentimentBadge sentiment={review.sentiment} />
                </div>
                <p className="text-sm text-gray-600 line-clamp-2 ml-10">{review.text}</p>
                <p className="text-xs text-gray-400 mt-1 ml-10">{review.date}</p>
                {!review.replied && (
                  <button onClick={() => setActiveReplyId(review.id)} className="text-xs text-blue-600 hover:text-blue-800 mt-2 ml-10 font-medium">Reply</button>
                )}
              </div>
            ))}
          </div>
          <button onClick={() => setView('reviews')} className="mt-4 text-sm text-blue-600 hover:text-blue-800 font-medium">View all reviews &rarr;</button>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Posts</h3>
          <div className="space-y-4">
            {posts.slice(0, 5).map(post => (
              <div key={post.id} className="border-b border-gray-100 pb-3 last:border-0 last:pb-0">
                <div className="flex items-center gap-2 mb-1">
                  <PostTypeBadge type={post.type} />
                  <StatusBadge status={post.status} />
                  <span className="text-xs text-gray-400 ml-auto">{new Date(post.date).toLocaleDateString()}</span>
                </div>
                <p className="text-sm text-gray-600 line-clamp-2">{post.summary}</p>
                <p className="text-xs text-gray-400 mt-1">
                  {post.views > 0 ? `${post.views.toLocaleString()} views` : 'Not yet published'}
                  {post.clicks > 0 && ` · ${post.clicks} clicks`}
                </p>
              </div>
            ))}
          </div>
          <button onClick={() => setView('posts')} className="mt-4 text-sm text-blue-600 hover:text-blue-800 font-medium">View all posts &rarr;</button>
        </div>
      </div>
    </div>
  );

  const renderPosts = () => {
    const filteredPosts = getFilteredPosts();
    return (
      <div className="space-y-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Create Post</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Post Type</label>
              <select value={postType} onChange={e => setPostType(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
                {['Update', 'Event', 'Offer', 'Product'].map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Call-to-Action</label>
              <select value={postCta} onChange={e => setPostCta(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
                <option value="">Select CTA</option>
                {['Learn More', 'Sign Up', 'Buy', 'Get Offer', 'Register', 'Watch Now', 'Contact'].map(cta => (
                  <option key={cta} value={cta}>{cta}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Summary</label>
              <textarea value={postSummary} onChange={e => setPostSummary(e.target.value)} rows={3} placeholder="Write your post summary..." className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">URL</label>
              <input type="url" value={postUrl} onChange={e => setPostUrl(e.target.value)} placeholder="https://..." className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Media URLs (comma separated)</label>
              <input type="text" value={postMediaUrls} onChange={e => setPostMediaUrls(e.target.value)} placeholder="https://img1.jpg, https://img2.jpg" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Schedule Date (optional)</label>
              <input type="datetime-local" value={postScheduleDate} onChange={e => setPostScheduleDate(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Topic Type</label>
              <input type="text" value={postTopicType} onChange={e => setPostTopicType(e.target.value)} placeholder="e.g., Product Update" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div className="sm:col-span-2 flex gap-3">
              <button onClick={handlePublishPost} className="px-5 py-2 bg-blue-600 text-white rounded-lg font-medium text-sm hover:bg-blue-700 transition">
                {postScheduleDate ? 'Schedule Post' : 'Publish Now'}
              </button>
              <button onClick={() => { setPostSummary(''); setPostUrl(''); setPostMediaUrls(''); setPostScheduleDate(''); setPostCta(''); setPostTopicType(''); }} className="px-5 py-2 bg-gray-100 text-gray-700 rounded-lg font-medium text-sm hover:bg-gray-200 transition">Clear</button>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">All Posts</h3>
            <div className="flex gap-2">
              {['published', 'scheduled', 'draft'].map(tab => (
                <button key={tab} onClick={() => setPostTab(tab)} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${postTab === tab ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                  {tab === 'published' ? `Published (${publishedPosts})` : tab === 'scheduled' ? `Scheduled (${scheduledPosts})` : `Drafts (${draftPosts})`}
                </button>
              ))}
            </div>
          </div>

          {postTab === 'published' && (
            <div className="mb-4 flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <input type="datetime-local" value={bulkScheduleDate} onChange={e => setBulkScheduleDate(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm" />
              <button onClick={() => {
                if (!bulkScheduleDate || selectedPosts.length === 0) return;
                setPosts(prev => prev.map(p => selectedPosts.includes(p.id) ? { ...p, status: 'scheduled', date: bulkScheduleDate } : p));
                setSelectedPosts([]);
                setBulkScheduleDate('');
                showToast(`Scheduled ${selectedPosts.length} posts`);
              }} disabled={selectedPosts.length === 0 || !bulkScheduleDate} className="px-4 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition disabled:opacity-50">
                Bulk Schedule ({selectedPosts.length})
              </button>
            </div>
          )}

          <div className="space-y-3">
            {filteredPosts.map(post => (
              <div key={post.id} className="border border-gray-200 rounded-lg p-4 hover:border-gray-300 transition">
                <div className="flex items-start justify-between">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <PostTypeBadge type={post.type} />
                    <StatusBadge status={post.status} />
                    <span className="text-xs text-gray-400">{new Date(post.date).toLocaleString()}</span>
                    {postTab === 'published' && (
                      <input type="checkbox" checked={selectedPosts.includes(post.id)} onChange={() => setSelectedPosts(prev => prev.includes(post.id) ? prev.filter(id => id !== post.id) : [...prev, post.id])} className="ml-1" />
                    )}
                  </div>
                </div>
                <p className="text-sm text-gray-700 mb-2">{post.summary}</p>
                <div className="flex items-center gap-3 text-xs text-gray-400">
                  <span>{post.views > 0 ? `${post.views.toLocaleString()} views` : '—'}</span>
                  {post.clicks > 0 && <span>· {post.clicks} clicks</span>}
                  {post.url && <a href={post.url} target="_blank" rel="noreferrer" className="text-blue-500 hover:underline">{post.url}</a>}
                </div>
              </div>
            ))}
            {filteredPosts.length === 0 && <p className="text-sm text-gray-500 text-center py-8">No posts in this category.</p>}
          </div>
        </div>
      </div>
    );
  };

  const renderReviews = () => {
    const filteredReviews = getFilteredReviews();
    return (
      <div className="space-y-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Review Management</h3>
            <div className="flex gap-2">
              {[
                { key: 'all', label: `All (${totalReviews})` },
                { key: 'unanswered', label: `Unanswered (${unansweredReviews})` },
              ].map(tab => (
                <button key={tab.key} onClick={() => setReviewTab(tab.key)} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${reviewTab === tab.key ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 mb-4">
            <span className="text-sm font-medium text-gray-700">Filter by rating:</span>
            {[1, 2, 3, 4, 5].map(star => (
              <button key={star} onClick={() => setReviewRatingFilter(reviewRatingFilter === star ? 0 : star)} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${reviewRatingFilter === star ? 'bg-yellow-100 text-yellow-700 border border-yellow-300' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                {star} &#9733;
              </button>
            ))}
            {reviewRatingFilter > 0 && <button onClick={() => setReviewRatingFilter(0)} className="text-xs text-gray-500 hover:text-gray-700">Clear</button>}
          </div>

          <div className="flex items-center gap-3 mb-4 p-3 bg-gray-50 rounded-lg">
            <span className="text-sm text-gray-600">Rating Distribution:</span>
            {insights?.ratingDistribution?.map(d => (
              <div key={d.stars} className="flex items-center gap-1">
                <span className="text-xs text-gray-500">{d.stars}&#9733;</span>
                <div className="w-16 bg-gray-200 rounded-full h-1.5">
                  <div className="bg-yellow-500 h-1.5 rounded-full" style={{ width: `${(d.count / Math.max(...insights.ratingDistribution.map(r => r.count))) * 100}%` }}></div>
                </div>
                <span className="text-xs text-gray-400">{d.count}</span>
              </div>
            ))}
          </div>

          {activeBulkSelect && (
            <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium text-blue-800">Bulk Reply Mode</p>
                <button onClick={() => { setActiveBulkSelect(false); setSelectedBulkReviews([]); }} className="text-sm text-blue-600 hover:text-blue-800">Cancel</button>
              </div>
              <p className="text-sm text-blue-700 mb-3">{selectedBulkReviews.length} reviews selected</p>
              <textarea value={bulkReplyMessage} onChange={e => setBulkReplyMessage(e.target.value)} rows={3} placeholder="Write a reply to send to all selected reviews..." className="w-full border border-blue-300 rounded-lg px-3 py-2 text-sm resize-none mb-3" />
              <button onClick={handleBulkReply} disabled={!bulkReplyMessage.trim() || selectedBulkReviews.length === 0} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition disabled:opacity-50">
                Send Bulk Reply
              </button>
            </div>
          )}

          <div className="space-y-4">
            {filteredReviews.map(review => (
              <div key={review.id} className={`border rounded-lg p-4 transition ${selectedBulkReviews.includes(review.id) ? 'border-blue-400 bg-blue-50' : 'border-gray-200'}`}>
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-3">
                    {activeBulkSelect && (
                      <input type="checkbox" checked={selectedBulkReviews.includes(review.id)} onChange={() => toggleSelectReview(review.id)} />
                    )}
                    <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center text-xs font-medium text-gray-600">
                      {review.name.split(' ').map(n => n[0]).join('')}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm text-gray-900">{review.name}</span>
                        <StarDisplay rating={review.rating} />
                        <SentimentBadge sentiment={review.sentiment} />
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5">{review.date}</p>
                    </div>
                  </div>
                </div>
                <p className="text-sm text-gray-700 mb-2">{review.text}</p>
                {review.replied && review.reply && (
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 mt-2">
                    <p className="text-xs font-medium text-gray-500 mb-1">Your Reply:</p>
                    <p className="text-sm text-gray-700">{review.reply}</p>
                  </div>
                )}
                {!review.replied && activeReplyId === review.id ? (
                  <div className="mt-3 space-y-2">
                    <textarea value={replyForm[review.id] || ''} onChange={e => setReplyForm(prev => ({ ...prev, [review.id]: e.target.value }))} rows={3} placeholder="Write your reply..." className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none" />
                    <div className="flex gap-2">
                      <button onClick={() => handleSaveReply(review.id)} className="px-4 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition">Save Reply</button>
                      <button onClick={() => { setActiveReplyId(null); setReplyForm(prev => { const n = { ...prev }; delete n[review.id]; return n; }); }} className="px-4 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition">Cancel</button>
                      <button onClick={() => { const suggestion = generateAiSuggestion(review); setAiReplySuggestion(suggestion); setReplyForm(prev => ({ ...prev, [review.id]: suggestion })); }} className="px-4 py-1.5 bg-purple-100 text-purple-700 rounded-lg text-sm font-medium hover:bg-purple-200 transition">&#x2728; AI Suggest</button>
                    </div>
                  </div>
                ) : !review.replied ? (
                  <button onClick={() => setActiveReplyId(review.id)} className="text-sm text-blue-600 hover:text-blue-800 mt-2 font-medium">Reply</button>
                ) : null}
              </div>
            ))}
            {filteredReviews.length === 0 && <p className="text-sm text-gray-500 text-center py-8">No reviews match the current filter.</p>}
          </div>

          <div className="flex gap-2 mt-4 pt-4 border-t border-gray-200">
            {!activeBulkSelect && reviewTab !== 'all' && (
              <button onClick={() => setActiveBulkSelect(true)} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition">Bulk Reply</button>
            )}
            <button onClick={() => setShowAutoReplySettings(!showAutoReplySettings)} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition">
              {showAutoReplySettings ? 'Hide' : 'Auto-Reply Settings'}
            </button>
          </div>

          {showAutoReplySettings && (
            <div className="mt-4 p-4 bg-gray-50 border border-gray-200 rounded-lg">
              <div className="flex items-center gap-3 mb-3">
                <ToggleSwitch enabled={autoReplyEnabled} onChange={() => setAutoReplyEnabled(!autoReplyEnabled)} />
                <span className="text-sm font-medium text-gray-700">Enable Auto-Reply</span>
              </div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Auto-Reply Template</label>
              <textarea value={autoReplyTemplate} onChange={e => setAutoReplyTemplate(e.target.value)} rows={3} placeholder="Thank you for your review, {name}! We appreciate your {sentiment} feedback..." className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none" />
              <p className="text-xs text-gray-500 mt-1">Supports variables: {'{name}'}, {'{rating}'}, {'{sentiment}'}</p>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderQa = () => {
    const filteredQuestions = getFilteredQuestions();
    return (
      <div className="space-y-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Questions &amp; Answers</h3>
            <div className="flex gap-2">
              {[
                { key: 'all', label: `All (${questions.length})` },
                { key: 'unanswered', label: `Unanswered (${questions.filter(q => !q.answered).length})` },
              ].map(tab => (
                <button key={tab.key} onClick={() => setQuestionTab(tab.key)} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${questionTab === tab.key ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {selectedBulkQuestions.length > 0 && questionTab === 'unanswered' && (
            <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium text-blue-800">{selectedBulkQuestions.length} questions selected for bulk answer</p>
                <button onClick={() => { setSelectedBulkQuestions([]); setAnswerText(''); }} className="text-sm text-blue-600 hover:text-blue-800">Cancel</button>
              </div>
              <textarea value={answerText} onChange={e => setAnswerText(e.target.value)} rows={3} placeholder="Write an answer for all selected questions..." className="w-full border border-blue-300 rounded-lg px-3 py-2 text-sm resize-none mb-3" />
              <button onClick={handleBulkAnswer} disabled={!answerText.trim() || selectedBulkQuestions.length === 0} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition disabled:opacity-50">Bulk Answer</button>
            </div>
          )}

          <div className="space-y-4">
            {filteredQuestions.map(question => (
              <div key={question.id} className={`border rounded-lg p-4 transition ${selectedBulkQuestions.includes(question.id) ? 'border-blue-400 bg-blue-50' : 'border-gray-200'}`}>
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    {questionTab === 'unanswered' && (
                      <input type="checkbox" checked={selectedBulkQuestions.includes(question.id)} onChange={() => toggleSelectQuestion(question.id)} />
                    )}
                    <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center text-xs font-medium text-gray-600">
                      {question.author.split(' ').map(n => n[0]).join('')}
                    </div>
                    <div>
                      <span className="font-medium text-sm text-gray-900">{question.author}</span>
                      <span className="text-xs text-gray-400 ml-2">{question.date}</span>
                    </div>
                  </div>
                  {question.answered ? (
                    <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded-full text-xs font-medium">Answered</span>
                  ) : (
                    <span className="px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded-full text-xs font-medium">Unanswered</span>
                  )}
                </div>
                <p className="text-sm text-gray-700 mb-2">{question.question}</p>
                {question.answered && question.answer ? (
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 mt-2">
                    <p className="text-xs font-medium text-gray-500 mb-1">Answer:</p>
                    <p className="text-sm text-gray-700">{question.answer}</p>
                  </div>
                ) : (
                  activeAnswerId === question.id ? (
                    <div className="mt-3 space-y-2">
                      <textarea value={answerText} onChange={e => setAnswerText(e.target.value)} rows={3} placeholder="Write your answer..." className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none" />
                      <div className="flex gap-2">
                        <button onClick={() => handleAnswerQuestion(question.id)} className="px-4 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition">Submit Answer</button>
                        <button onClick={() => { setActiveAnswerId(null); setAnswerText(''); }} className="px-4 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition">Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => setActiveAnswerId(question.id)} className="text-sm text-blue-600 hover:text-blue-800 mt-2 font-medium">Answer</button>
                  )
                )}
              </div>
            ))}
            {filteredQuestions.length === 0 && <p className="text-sm text-gray-500 text-center py-8">No unanswered questions.</p>}
          </div>
        </div>
      </div>
    );
  };

  const renderInsights = () => {
    if (!insights) return null;
    const rangeLabels = { '7d': 'Last 7 Days', '30d': 'Last 30 Days', '90d': 'Last 90 Days' };
    const maxView = Math.max(...insights.viewsByDay.map(d => d.views));
    const maxDOW = Math.max(...insights.dayOfWeek.map(d => d.views));
    const maxMonth = Math.max(...insights.reviewsPerMonth.map(d => d.count));
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Insights &amp; Analytics</h3>
          <div className="flex items-center gap-3">
            <div className="flex bg-gray-100 rounded-lg p-1">
              {['7d', '30d', '90d'].map(range => (
                <button key={range} onClick={() => setInsightRange(range)} className={`px-3 py-1.5 rounded-md text-sm font-medium transition ${insightRange === range ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-600 hover:text-gray-800'}`}>
                  {range.toUpperCase()}
                </button>
              ))}
            </div>
            <button onClick={handleSync} disabled={syncLoading} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition disabled:opacity-50">
              {syncLoading ? 'Syncing...' : 'Sync'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Views', value: insights.totalViews.toLocaleString(), change: '+8.3%', positive: true },
            { label: 'Phone Clicks', value: insights.phoneClicks.toLocaleString(), change: '+3.1%', positive: true },
            { label: 'Direction Requests', value: insights.directionRequests.toLocaleString(), change: '+5.7%', positive: true },
            { label: 'Website Clicks', value: insights.websiteClicks.toLocaleString(), change: '+11.2%', positive: true },
          ].map((metric, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-200 p-5">
              <p className="text-sm font-medium text-gray-500 mb-1">{metric.label}</p>
              <p className="text-2xl font-bold text-gray-900">{metric.value}</p>
              <p className="text-xs text-green-600 mt-1">{metric.change} vs previous period</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h4 className="text-sm font-semibold text-gray-900 mb-4">Views Over Time ({rangeLabels[insightRange]})</h4>
            <div className="flex items-end gap-1 h-40">
              {insights.viewsByDay.map((d, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full bg-blue-500 rounded-t hover:bg-blue-600 transition relative group" style={{ height: `${(d.views / maxView) * 100}%`, minHeight: '4px' }}>
                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition whitespace-nowrap z-10">
                      {d.views.toLocaleString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-between text-xs text-gray-400 mt-2">
              <span>{insights.viewsByDay[0]?.day}</span>
              <span>{insights.viewsByDay[insights.viewsByDay.length - 1]?.day}</span>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h4 className="text-sm font-semibold text-gray-900 mb-4">Day of Week Breakdown</h4>
            <div className="flex items-end gap-2 h-40">
              {insights.dayOfWeek.map((d, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full bg-teal-500 rounded-t hover:bg-teal-600 transition relative group" style={{ height: `${(d.views / maxDOW) * 100}%`, minHeight: '4px' }}>
                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition whitespace-nowrap z-10">
                      {d.views.toLocaleString()}
                    </div>
                  </div>
                  <span className="text-xs text-gray-500 truncate w-full text-center">{d.day.slice(0, 3)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h4 className="text-sm font-semibold text-gray-900 mb-4">Device Breakdown</h4>
            <div className="space-y-4">
              {insights.devices.map(device => (
                <div key={device.device}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-gray-700">{device.device}</span>
                    <span className="text-sm text-gray-500">{device.pct}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2.5">
                    <div className="bg-blue-600 h-2.5 rounded-full transition-all" style={{ width: `${device.pct}%` }}></div>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">{device.count.toLocaleString()} sessions</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h4 className="text-sm font-semibold text-gray-900 mb-4">Search Terms</h4>
            <table className="w-full">
              <thead>
                <tr className="text-left text-xs text-gray-500 border-b border-gray-200">
                  <th className="pb-2 font-medium">Term</th>
                  <th className="pb-2 font-medium text-right">Volume</th>
                  <th className="pb-2 font-medium text-right">Change</th>
                </tr>
              </thead>
              <tbody>
                {insights.searchTerms.map((term, i) => (
                  <tr key={i} className="border-b border-gray-100 last:border-0">
                    <td className="py-2 text-sm text-gray-700">{term.term}</td>
                    <td className="py-2 text-sm text-gray-500 text-right">{term.volume.toLocaleString()}</td>
                    <td className={`py-2 text-sm text-right ${term.change.startsWith('+') ? 'text-green-600' : 'text-red-600'}`}>{term.change}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h4 className="text-sm font-semibold text-gray-900 mb-4">Reviews per Month</h4>
            <div className="flex items-end gap-2 h-32">
              {insights.reviewsPerMonth.map((d, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full bg-emerald-500 rounded-t hover:bg-emerald-600 transition relative group" style={{ height: `${(d.count / maxMonth) * 100}%`, minHeight: '4px' }}>
                    <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs px-2 py-0.5 rounded opacity-0 group-hover:opacity-100 transition whitespace-nowrap z-10">
                      {d.count} reviews
                    </div>
                  </div>
                  <span className="text-xs text-gray-500">{d.month}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h4 className="text-sm font-semibold text-gray-900 mb-4">Customer Actions</h4>
            <div className="space-y-3">
              {insights.customerActions.map((action, i) => (
                <div key={i} className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">{action.action}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-gray-900">{action.count.toLocaleString()}</span>
                    <span className="text-xs text-green-600 font-medium">{action.change}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h4 className="text-sm font-semibold text-gray-900 mb-4">Period Comparison</h4>
          <table className="w-full">
            <thead>
              <tr className="text-left text-xs text-gray-500 border-b border-gray-200">
                <th className="pb-2 font-medium">Metric</th>
                <th className="pb-2 font-medium text-right">Current</th>
                <th className="pb-2 font-medium text-right">Previous</th>
                <th className="pb-2 font-medium text-right">Change</th>
              </tr>
            </thead>
            <tbody>
              {[
                { metric: 'Total Views', current: '187,420', previous: '173,100', change: '+8.3%', positive: true },
                { metric: 'Phone Calls', current: '3,842', previous: '3,726', change: '+3.1%', positive: true },
                { metric: 'Direction Requests', current: '2,190', previous: '2,071', change: '+5.7%', positive: true },
                { metric: 'Website Clicks', current: '15,670', previous: '14,090', change: '+11.2%', positive: true },
                { metric: 'Search Impressions', current: '284,500', previous: '301,200', change: '-5.5%', positive: false },
                { metric: 'Review Volume', current: '342', previous: '298', change: '+14.8%', positive: true },
              ].map((row, i) => (
                <tr key={i} className="border-b border-gray-100 last:border-0">
                  <td className="py-2 text-sm text-gray-700">{row.metric}</td>
                  <td className="py-2 text-sm text-gray-500 text-right">{row.current}</td>
                  <td className="py-2 text-sm text-gray-400 text-right">{row.previous}</td>
                  <td className={`py-2 text-sm text-right font-medium ${row.positive ? 'text-green-600' : 'text-red-600'}`}>{row.change}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderMedia = () => {
    const mediaByCategory = {};
    media.forEach(item => {
      if (!mediaByCategory[item.category]) mediaByCategory[item.category] = 0;
      mediaByCategory[item.category]++;
    });
    return (
      <div className="space-y-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Media Library</h3>
            <button onClick={() => fileInputRef.current?.click()} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition">
              Upload Media
            </button>
            <input ref={fileInputRef} type="file" accept="image/*,video/*" multiple className="hidden" onChange={e => {
              const files = Array.from(e.target.files);
              if (files.length > 0) {
                const newMedia = files.map((file, i) => ({
                  id: Date.now() + i,
                  type: file.type.startsWith('video') ? 'video' : 'photo',
                  category: uploadForm.category,
                  url: URL.createObjectURL(file),
                  caption: uploadForm.caption || file.name,
                  featured: uploadForm.featured,
                  date: new Date().toISOString().split('T')[0],
                }));
                setMedia(prev => [...newMedia, ...prev]);
                setUploadForm({ category: 'EXTERIOR', caption: '', featured: false });
                showToast(`Uploaded ${files.length} file(s)`);
              }
            }} />
          </div>

          <div className="flex flex-wrap gap-2 mb-4">
            {Object.entries(mediaByCategory).map(([cat, count]) => (
              <span key={cat} className={`px-3 py-1 rounded-full text-xs font-medium ${categoryColors[cat] || categoryColors.EXTERIOR}`}>
                {cat} ({count})
              </span>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {media.map((item, index) => (
              <div
                key={item.id}
                draggable
                onDragStart={() => setMediaDragIndex(index)}
                onDragOver={e => e.preventDefault()}
                onDrop={() => { if (mediaDragIndex !== null && mediaDragIndex !== index) { handleDragReorder(mediaDragIndex, index); showToast('Media order updated'); } setMediaDragIndex(null); }}
                className="border border-gray-200 rounded-lg overflow-hidden hover:border-gray-300 transition cursor-grab"
              >
                <div className="aspect-square bg-gray-100 relative group">
                  {item.type === 'photo' ? (
                    <img src={item.url} alt={item.caption} className="w-full h-full object-cover" loading="lazy" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gray-200">
                      <span className="text-2xl">&#127909;</span>
                    </div>
                  )}
                  {item.featured && (
                    <span className="absolute top-2 left-2 bg-yellow-400 text-yellow-900 text-xs font-bold px-2 py-0.5 rounded-full">FEATURED</span>
                  )}
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition flex items-center justify-center">
                    <span className="text-white opacity-0 group-hover:opacity-100 transition text-xs font-medium">Drag to reorder</span>
                  </div>
                </div>
                <div className="p-2">
                  <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${categoryColors[item.category] || categoryColors.EXTERIOR}`}>
                    {item.category}
                  </span>
                  <p className="text-xs text-gray-600 mt-1 truncate">{item.caption}</p>
                  <p className="text-xs text-gray-400">{item.date}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Upload New Media</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <select value={uploadForm.category} onChange={e => setUploadForm(prev => ({ ...prev, category: e.target.value }))} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
                {Object.keys(categoryColors).map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Caption</label>
              <input type="text" value={uploadForm.caption} onChange={e => setUploadForm(prev => ({ ...prev, caption: e.target.value }))} placeholder="Describe this media..." className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div className="sm:col-span-2 flex items-center gap-3">
              <ToggleSwitch enabled={uploadForm.featured} onChange={e => setUploadForm(prev => ({ ...prev, featured: e.target.checked }))} />
              <span className="text-sm font-medium text-gray-700">Make Featured</span>
            </div>
            <div className="sm:col-span-2 flex gap-3">
              <button onClick={handleUploadMedia} className="px-5 py-2 bg-blue-600 text-white rounded-lg font-medium text-sm hover:bg-blue-700 transition">Upload</button>
              <button onClick={() => setUploadForm({ category: 'EXTERIOR', caption: '', featured: false })} className="px-5 py-2 bg-gray-100 text-gray-700 rounded-lg font-medium text-sm hover:bg-gray-200 transition">Clear</button>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button onClick={handleSync} disabled={syncLoading} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition disabled:opacity-50">
            {syncLoading ? 'Syncing...' : 'Sync to Google'}
          </button>
        </div>
      </div>
    );
  };

  const renderWorkflows = () => {
    const actionLabels = {
      auto_reply_review: 'Auto-Reply Review',
      auto_answer_question: 'Auto-Answer Question',
      notify_team: 'Notify Team',
      save_to_crm: 'Save to CRM',
      create_task: 'Create Task',
    };
    return (
      <div className="space-y-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Automation Workflows</h3>
              <p className="text-sm text-gray-500 mt-0.5">{workflows.filter(w => w.active).length} active out of {workflows.length}</p>
            </div>
            <button onClick={() => setShowCreateWorkflow(!showCreateWorkflow)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition">
              {showCreateWorkflow ? 'Cancel' : 'Create Workflow'}
            </button>
          </div>

          {showCreateWorkflow && (
            <div className="mb-6 p-5 bg-gray-50 border border-gray-200 rounded-lg space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Workflow Name</label>
                <input type="text" value={newWorkflowName} onChange={e => setNewWorkflowName(e.target.value)} placeholder="e.g., Auto-reply to new reviews" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea value={newWorkflowDesc} onChange={e => setNewWorkflowDesc(e.target.value)} rows={2} placeholder="What does this workflow do?" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Trigger</label>
                <select value={newWorkflowTrigger} onChange={e => setNewWorkflowTrigger(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
                  {[
                    { value: 'new_review', label: 'New Review' },
                    { value: 'review_positive', label: 'Positive Review (4-5 stars)' },
                    { value: 'review_negative', label: 'Negative Review (1-2 stars)' },
                    { value: 'new_question', label: 'New Question' },
                    { value: 'post_published', label: 'Post Published' },
                  ].map(trigger => (
                    <option key={trigger.value} value={trigger.value}>{trigger.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Actions</label>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(actionLabels).map(([key, label]) => (
                    <button key={key} onClick={() => toggleWorkflowAction(key)} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${newWorkflowActions.includes(key) ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <button onClick={handleCreateWorkflow} disabled={!newWorkflowName.trim()} className="px-5 py-2 bg-blue-600 text-white rounded-lg font-medium text-sm hover:bg-blue-700 transition disabled:opacity-50">
                Create Workflow
              </button>
            </div>
          )}

          <div className="space-y-4">
            {workflows.map(workflow => (
              <div key={workflow.id} className="border border-gray-200 rounded-lg p-4 hover:border-gray-300 transition">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-medium text-sm text-gray-900">{workflow.name}</h4>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${workflow.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                        {workflow.active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mb-1">{workflow.description}</p>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-gray-400">
                      <span>Trigger: <span className="font-medium text-gray-600">{workflow.trigger.replace(/_/g, ' ')}</span></span>
                      <span>Runs: <span className="font-medium text-gray-600">{workflow.runCount}</span></span>
                      {workflow.lastRun && <span>Last: <span className="font-medium text-gray-600">{new Date(workflow.lastRun).toLocaleDateString()}</span></span>}
                    </div>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {workflow.actions.map(action => (
                        <span key={action} className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs">{actionLabels[action] || action.replace(/_/g, ' ')}</span>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-2 ml-3">
                    <button onClick={() => toggleWorkflow(workflow.id)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${workflow.active ? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200' : 'bg-green-100 text-green-700 hover:bg-green-200'}`}>
                      {workflow.active ? 'Disable' : 'Enable'}
                    </button>
                    <button onClick={() => deleteWorkflow(workflow.id)} className="px-3 py-1.5 bg-red-100 text-red-700 rounded-lg text-xs font-medium hover:bg-red-200 transition">Delete</button>
                  </div>
                </div>
              </div>
            ))}
            {workflows.length === 0 && <p className="text-sm text-gray-500 text-center py-8">No workflows configured yet.</p>}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Run History</h3>
          <div className="space-y-3">
            {workflowHistory.map(entry => (
              <div key={entry.id} className="flex items-center justify-between border-b border-gray-100 pb-3 last:border-0 last:pb-0">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{entry.workflow}</p>
                  <p className="text-xs text-gray-500 truncate">{entry.detail}</p>
                  <p className="text-xs text-gray-400">{new Date(entry.triggeredAt).toLocaleString()}</p>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ml-3 ${entry.status === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  {entry.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-6 border-b border-gray-200 bg-white sticky top-0 z-10 gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-lg">G</div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Google Business Profile</h1>
              <p className="text-sm text-gray-500">Manage your GBP presence across locations</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {accounts.length > 0 && (
              <select value={selectedAccount?.id || ''} onChange={e => {
                const account = accounts.find(a => a.id === parseInt(e.target.value));
                setSelectedAccount(account);
              }} className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white">
                <option value="">Select Account</option>
                {accounts.map(account => (
                  <option key={account.id} value={account.id}>{account.name}</option>
                ))}
              </select>
            )}
            <button onClick={handleSync} disabled={syncLoading} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition disabled:opacity-50">
              {syncLoading ? 'Syncing...' : 'Sync'}
            </button>
          </div>
        </div>

        <div className="flex border-b border-gray-200 bg-white overflow-x-auto">
          {NAV_ITEMS.map(item => (
            <button
              key={item.key}
              onClick={() => setView(item.key)}
              className={`flex items-center gap-1.5 px-4 py-3 text-sm font-medium whitespace-nowrap transition border-b-2 ${
                view === item.key
                  ? 'border-blue-600 text-blue-700 bg-blue-50'
                  : 'border-transparent text-gray-600 hover:text-gray-800 hover:bg-gray-50'
              }`}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        <div className="p-6">
          {view === 'overview' && renderOverview()}
          {view === 'posts' && renderPosts()}
          {view === 'reviews' && renderReviews()}
          {view === 'qa' && renderQa()}
          {view === 'insights' && renderInsights()}
          {view === 'media' && renderMedia()}
          {view === 'workflows' && renderWorkflows()}
        </div>
      </div>

      {toastMessage && (
        <div className="fixed bottom-6 right-6 bg-gray-900 text-white px-4 py-3 rounded-lg shadow-lg text-sm font-medium z-50 animate-pulse">
          {toastMessage}
        </div>
      )}

      <footer className="text-center py-6 text-xs text-gray-400 border-t border-gray-200 bg-white mt-4">
        <p>Google Business Profile Management &middot; Powered by BOS AI</p>
        <p className="mt-1">Review management, post scheduling, insights, and automation workflows</p>
      </footer>
    </div>
  );
}
