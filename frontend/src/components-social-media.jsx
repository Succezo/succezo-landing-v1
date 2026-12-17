import { useState, useEffect, useCallback, useRef, useMemo } from 'react';

const PLATFORMS = [
  { key: 'facebook', name: 'Facebook', icon: '📘', color: '#1877F2' },
  { key: 'instagram', name: 'Instagram', icon: '📷', color: '#E4405F' },
  { key: 'linkedin', name: 'LinkedIn', icon: '💼', color: '#0A66C2' },
  { key: 'youtube', name: 'YouTube', icon: '▶️', color: '#FF0000' },
  { key: 'twitter', name: 'Twitter / X', icon: '🐦', color: '#1DA1F2' },
  { key: 'pinterest', name: 'Pinterest', icon: '📌', color: '#BD081C' },
  { key: 'tiktok', name: 'TikTok', icon: '🎵', color: '#000000' },
  { key: 'whatsapp', name: 'WhatsApp Business', icon: '💬', color: '#25D366' },
];

const POST_TYPES = ['Post', 'Story', 'Reel/Short', 'Carousel', 'Poll', 'Video', 'Live', 'Article'];

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function getIndustryBestTimes(industryKey) {
  const bestTimes = {
    general: [
      { day: 'Wednesday', time: '11:00 AM', engagement: '8.4%' },
      { day: 'Friday', time: '1:00 PM', engagement: '7.9%' },
      { day: 'Tuesday', time: '10:00 AM', engagement: '7.5%' },
    ],
    retail: [
      { day: 'Saturday', time: '12:00 PM', engagement: '9.2%' },
      { day: 'Sunday', time: '2:00 PM', engagement: '8.8%' },
      { day: 'Friday', time: '6:00 PM', engagement: '8.1%' },
    ],
    b2b: [
      { day: 'Wednesday', time: '9:00 AM', engagement: '6.7%' },
      { day: 'Tuesday', time: '11:00 AM', engagement: '6.4%' },
      { day: 'Thursday', time: '10:00 AM', engagement: '6.1%' },
    ],
    media: [
      { day: 'Monday', time: '9:00 AM', engagement: '10.1%' },
      { day: 'Wednesday', time: '12:00 PM', engagement: '9.5%' },
      { day: 'Friday', time: '3:00 PM', engagement: '9.0%' },
    ],
    food: [
      { day: 'Sunday', time: '11:00 AM', engagement: '11.3%' },
      { day: 'Saturday', time: '7:00 PM', engagement: '10.6%' },
      { day: 'Wednesday', time: '5:00 PM', engagement: '9.8%' },
    ],
    tech: [
      { day: 'Tuesday', time: '2:00 PM', engagement: '7.8%' },
      { day: 'Thursday', time: '1:00 PM', engagement: '7.3%' },
      { day: 'Monday', time: '10:00 AM', engagement: '7.0%' },
    ],
  };
  return bestTimes[industryKey] || bestTimes.general;
}

const MOCK_CONNECTED_ACCOUNTS = [
  { platform: 'facebook', name: 'BookMe Official', handle: '@bookmeofficial', followers: 125430, engagementRate: 4.8, status: 'connected', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=bookme' },
  { platform: 'instagram', name: 'BookMe Daily', handle: '@bookmedaily', followers: 89200, engagementRate: 6.2, status: 'connected', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=bookme2' },
  { platform: 'linkedin', name: 'BookMe Business', handle: '@bookmebusiness', followers: 34500, engagementRate: 3.1, status: 'connected', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=bookme3' },
  { platform: 'twitter', name: 'BookMe Support', handle: '@bookmesupport', followers: 67800, engagementRate: 2.9, status: 'connected', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=bookme4' },
  { platform: 'youtube', name: 'BookMe Channel', handle: '@BookMeTV', followers: 45600, engagementRate: 5.4, status: 'connected', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=bookme5' },
  { platform: 'tiktok', name: 'BookMe Shorts', handle: '@bookmeshorts', followers: 156000, engagementRate: 8.7, status: 'connected', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=bookme6' },
  { platform: 'pinterest', name: 'BookMe Pins', handle: '@bookmepins', followers: 22300, engagementRate: 3.8, status: 'connected', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=bookme7' },
  { platform: 'whatsapp', name: 'BookMe Business', handle: '+1 (555) 0123', followers: 8900, engagementRate: 12.5, status: 'connected', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=bookme8' },
];

const MOCK_POSTS = [
  { id: 1, content: 'Excited to announce our new booking feature! Now you can schedule appointments with just one tap. #BookMe #Innovation', platforms: ['facebook', 'twitter', 'linkedin'], status: 'published', date: '2026-09-20T10:00:00Z', engagement: { likes: 342, comments: 56, shares: 89 }, mediaType: 'image' },
  { id: 2, content: 'Behind the scenes of our team working on the next big update. Stay tuned! #BehindTheScenes #TeamWork', platforms: ['instagram', 'tiktok'], status: 'published', date: '2026-09-19T14:30:00Z', engagement: { likes: 1205, comments: 234, shares: 45 }, mediaType: 'reel' },
  { id: 3, content: '5 Tips for Better Time Management - Our latest blog post covers everything you need to know.', platforms: ['linkedin', 'facebook'], status: 'scheduled', date: '2026-09-25T09:00:00Z', engagement: { likes: 0, comments: 0, shares: 0 }, mediaType: 'article' },
  { id: 4, content: 'Customer Spotlight: See how @TechCo increased productivity by 40% using BookMe.', platforms: ['twitter', 'linkedin'], status: 'draft', date: '2026-09-26T11:00:00Z', engagement: { likes: 0, comments: 0, shares: 0 }, mediaType: 'carousel' },
  { id: 5, content: 'Happy Friday! Drop a comment below with your weekend plans.', platforms: ['instagram', 'facebook', 'tiktok'], status: 'published', date: '2026-09-18T16:00:00Z', engagement: { likes: 892, comments: 445, shares: 23 }, mediaType: 'story' },
  { id: 6, content: 'New tutorial: How to set up automated reminders in BookMe. Watch now!', platforms: ['youtube'], status: 'published', date: '2026-09-17T08:00:00Z', engagement: { likes: 567, comments: 123, shares: 67 }, mediaType: 'video' },
  { id: 7, content: 'Join our webinar next week on "The Future of Scheduling". Register now!', platforms: ['linkedin', 'facebook', 'twitter'], status: 'scheduled', date: '2026-09-24T13:00:00Z', engagement: { likes: 0, comments: 0, shares: 0 }, mediaType: 'post' },
  { id: 8, content: 'Weekend Special: Get 30% off on premium plans. Limited time offer!', platforms: ['instagram', 'facebook', 'whatsapp'], status: 'published', date: '2026-09-16T10:00:00Z', engagement: { likes: 2341, comments: 567, shares: 234 }, mediaType: 'post' },
  { id: 9, content: 'Poll: What feature would you like to see next? A) Dark Mode B) Team Scheduling C) Mobile App', platforms: ['instagram', 'twitter'], status: 'published', date: '2026-09-15T11:00:00Z', engagement: { likes: 456, comments: 789, shares: 12 }, mediaType: 'poll' },
  { id: 10, content: 'Thank you for 100K downloads! Here is a special surprise for our community.', platforms: ['facebook', 'twitter', 'instagram', 'tiktok'], status: 'published', date: '2026-09-14T09:00:00Z', engagement: { likes: 5678, comments: 1234, shares: 890 }, mediaType: 'post' },
  { id: 11, content: 'BookMe Tips & Tricks: Volume 3 - Master the calendar view.', platforms: ['youtube', 'facebook'], status: 'draft', date: '2026-09-27T15:00:00Z', engagement: { likes: 0, comments: 0, shares: 0 }, mediaType: 'video' },
  { id: 12, content: 'Infographic: 10 Industries That Benefit Most from Scheduling Software.', platforms: ['pinterest', 'linkedin'], status: 'scheduled', date: '2026-09-28T08:00:00Z', engagement: { likes: 0, comments: 0, shares: 0 }, mediaType: 'carousel' },
];

const MOCK_CAMPAIGNS = [
  { id: 1, name: 'Summer Launch 2026', objective: 'Brand Awareness', budget: 15000, spent: 12450, platforms: ['facebook', 'instagram', 'twitter'], status: 'active', startDate: '2026-09-01', endDate: '2026-09-30', reach: 450000, engagement: 34500, conversions: 1200 },
  { id: 2, name: 'Product Hunt Launch', objective: 'Lead Generation', budget: 8000, spent: 3200, platforms: ['linkedin', 'twitter'], status: 'active', startDate: '2026-09-15', endDate: '2026-10-15', reach: 120000, engagement: 8900, conversions: 567 },
  { id: 3, name: 'Customer Appreciation Week', objective: 'Engagement', budget: 5000, spent: 5000, platforms: ['instagram', 'facebook', 'whatsapp'], status: 'completed', startDate: '2026-09-08', endDate: '2026-09-14', reach: 230000, engagement: 45000, conversions: 890 },
  { id: 4, name: 'Back to School Promo', objective: 'Conversions', budget: 10000, spent: 7800, platforms: ['instagram', 'tiktok', 'facebook'], status: 'paused', startDate: '2026-08-25', endDate: '2026-09-10', reach: 340000, engagement: 28900, conversions: 1567 },
];

const MOCK_COMPETITORS = [
  { id: 1, name: 'SchedulePro', handle: '@schedulepro', platform: 'twitter', followers: 95000, engagementRate: 3.2, weeklyPosts: 14, topContent: 'Enterprise scheduling solutions for teams' },
  { id: 2, name: 'TimeBlock', handle: '@timeblockapp', platform: 'linkedin', followers: 67000, engagementRate: 4.1, weeklyPosts: 8, topContent: 'Time management reinvented' },
  { id: 3, name: 'CalFlow', handle: '@calflow', platform: 'instagram', followers: 134000, engagementRate: 5.8, weeklyPosts: 21, topContent: 'Beautiful scheduling that people love' },
  { id: 4, name: 'AppointEase', handle: '@appointease', platform: 'facebook', followers: 45000, engagementRate: 2.9, weeklyPosts: 10, topContent: 'Simple booking for small business' },
];

const MOCK_KEYWORDS = [
  { id: 1, keyword: 'BookMe', mentions: 234, sentiment: 78, trend: 'up', volume: 'high' },
  { id: 2, keyword: 'scheduling software', mentions: 189, sentiment: 65, trend: 'up', volume: 'high' },
  { id: 3, keyword: 'appointment booking', mentions: 156, sentiment: 72, trend: 'stable', volume: 'medium' },
  { id: 4, keyword: 'time management', mentions: 312, sentiment: 70, trend: 'up', volume: 'high' },
  { id: 5, keyword: 'calendar app', mentions: 98, sentiment: 58, trend: 'down', volume: 'low' },
  { id: 6, keyword: 'meeting scheduler', mentions: 145, sentiment: 81, trend: 'up', volume: 'medium' },
];

const MOCK_ANALYTICS = {
  overview: {
    totalReach: 2450000,
    impressions: 3890000,
    engagement: 156000,
    clicks: 89000,
    conversions: 5230,
    engagementRate: 6.4,
  },
  platformBreakdown: [
    { platform: 'facebook', reach: 560000, impressions: 890000, engagement: 28000, clicks: 12000 },
    { platform: 'instagram', reach: 720000, impressions: 1100000, engagement: 56000, clicks: 22000 },
    { platform: 'twitter', reach: 340000, impressions: 520000, engagement: 15600, clicks: 8900 },
    { platform: 'linkedin', reach: 280000, impressions: 450000, engagement: 14000, clicks: 11500 },
    { platform: 'youtube', reach: 190000, impressions: 380000, engagement: 9500, clicks: 6700 },
    { platform: 'tiktok', reach: 210000, impressions: 410000, engagement: 21000, clicks: 9800 },
    { platform: 'pinterest', reach: 95000, impressions: 170000, engagement: 5700, clicks: 3400 },
    { platform: 'whatsapp', reach: 120000, impressions: 980000, engagement: 6000, clicks: 9700 },
  ],
  demographics: [
    { label: '18-24', percentage: 22, color: '#8B5CF6' },
    { label: '25-34', percentage: 38, color: '#3B82F6' },
    { label: '35-44', percentage: 21, color: '#10B981' },
    { label: '45-54', percentage: 11, color: '#F59E0B' },
    { label: '55+', percentage: 8, color: '#EF4444' },
  ],
  topPosts: [
    { rank: 1, content: 'Thank you for 100K downloads! Here is a special surprise...', platform: 'facebook', engagement: 7802, reach: 156000 },
    { rank: 2, content: 'Weekend Special: Get 30% off on premium plans...', platform: 'instagram', engagement: 3142, reach: 89000 },
    { rank: 3, content: 'Behind the scenes of our team...', platform: 'tiktok', engagement: 1484, reach: 67000 },
  ],
};

function formatNumber(num) {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
}

function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getPlatform(key) {
  return PLATFORMS.find(p => p.key === key) || PLATFORMS[0];
}

function getTotalEngagement(eng) {
  return (eng?.likes || 0) + (eng?.comments || 0) + (eng?.shares || 0);
}

function StatusBadge({ status }) {
  const styles = {
    draft: 'bg-gray-100 text-gray-600',
    scheduled: 'bg-blue-100 text-blue-700',
    published: 'bg-green-100 text-green-700',
    active: 'bg-green-100 text-green-700',
    completed: 'bg-purple-100 text-purple-700',
    paused: 'bg-yellow-100 text-yellow-700',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[status] || styles.draft}`}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

function NavButton({ label, viewKey, currentView, onClick }) {
  const isActive = currentView === viewKey;
  return (
    <button
      onClick={() => onClick(viewKey)}
      className={`w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-3 ${
        isActive
          ? 'bg-white text-gray-900 shadow-md'
          : 'text-gray-300 hover:bg-gray-800 hover:text-white'
      }`}
    >
      <span>{label}</span>
    </button>
  );
}

function Sidebar({ currentView, onNavigate }) {
  const navItems = [
    { label: 'Dashboard', key: 'dashboard', icon: '📊' },
    { label: 'Calendar', key: 'calendar', icon: '📅' },
    { label: 'Create Post', key: 'create-post', icon: '✍️' },
    { label: 'Analytics', key: 'analytics', icon: '📈' },
    { label: 'Campaigns', key: 'campaigns', icon: '🚀' },
    { label: 'Competitors', key: 'competitors', icon: '🔍' },
    { label: 'Listening', key: 'listening', icon: '👂' },
  ];
  return (
    <div className="w-64 bg-gray-900 text-white flex flex-col h-full flex-shrink-0">
      <div className="p-5 border-b border-gray-800">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <span className="text-2xl">📱</span>
          SocialHub
        </h1>
        <p className="text-gray-400 text-xs mt-1">Social Media Management</p>
      </div>
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map(item => (
          <NavButton key={item.key} label={item.icon + ' ' + item.label} viewKey={item.key} currentView={currentView} onClick={onNavigate} />
        ))}
      </nav>
      <div className="p-4 border-t border-gray-800">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-sm font-bold">JM</div>
          <div>
            <p className="text-sm font-medium">John Manager</p>
            <p className="text-xs text-gray-400">Pro Plan</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function ConnectedAccounts({ accounts }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
      <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">Connected Accounts</h3>
      <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
        {accounts.map(account => {
          const platform = getPlatform(account.platform);
          return (
            <div key={account.platform} className="flex-shrink-0 w-48 bg-gray-50 rounded-xl p-4 border border-gray-100 hover:shadow-md transition-shadow cursor-pointer">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full flex items-center justify-center text-lg" style={{ backgroundColor: platform.color + '20' }}>
                  {platform.icon}
                </div>
                <div className="w-2.5 h-2.5 bg-green-400 rounded-full animate-pulse"></div>
              </div>
              <p className="font-semibold text-sm text-gray-900 truncate">{account.name}</p>
              <p className="text-xs text-gray-500 mb-2">{account.handle}</p>
              <p className="text-lg font-bold text-gray-900">{formatNumber(account.followers)}</p>
              <p className="text-xs text-gray-500">Followers</p>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-xs font-medium text-green-600">{account.engagementRate}% engagement</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function QuickStats({ accounts }) {
  const totalFollowers = accounts.reduce((sum, a) => sum + a.followers, 0);
  const avgEngagement = (accounts.reduce((sum, a) => sum + a.engagementRate, 0) / accounts.length).toFixed(1);
  const topPlatform = [...accounts].sort((a, b) => b.engagementRate - a.engagementRate)[0];
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-gray-500 font-medium">Total Followers</span>
          <span className="text-2xl">👥</span>
        </div>
        <p className="text-2xl font-bold text-gray-900">{formatNumber(totalFollowers)}</p>
        <p className="text-xs text-green-600 mt-1">+12.5% from last month</p>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-gray-500 font-medium">Posts This Week</span>
          <span className="text-2xl">📝</span>
        </div>
        <p className="text-2xl font-bold text-gray-900">24</p>
        <p className="text-xs text-green-600 mt-1">+8% from last week</p>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-gray-500 font-medium">Avg Engagement</span>
          <span className="text-2xl">💬</span>
        </div>
        <p className="text-2xl font-bold text-gray-900">{avgEngagement}%</p>
        <p className="text-xs text-green-600 mt-1">+0.8% improvement</p>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-gray-500 font-medium">Top Platform</span>
          <span className="text-2xl">🏆</span>
        </div>
        <p className="text-2xl font-bold text-gray-900">{getPlatform(topPlatform.platform).icon} {getPlatform(topPlatform.platform).name}</p>
        <p className="text-xs text-gray-500 mt-1">{topPlatform.engagementRate}% engagement rate</p>
      </div>
    </div>
  );
}

function RecentPostsTable({ posts }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-100">
        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Recent Posts</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">Content</th>
              <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">Platform</th>
              <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">Date</th>
              <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">Engagement</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {posts.slice(0, 8).map(post => {
              const totalEng = getTotalEngagement(post.engagement);
              return (
                <tr key={post.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-5 py-3">
                    <p className="text-gray-900 font-medium truncate max-w-xs">{post.content}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{post.mediaType}</p>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex gap-1">
                      {post.platforms.slice(0, 3).map(p => (
                        <span key={p} className="text-base" title={getPlatform(p).name}>{getPlatform(p).icon}</span>
                      ))}
                      {post.platforms.length > 3 && <span className="text-xs text-gray-400 ml-1">+{post.platforms.length - 3}</span>}
                    </div>
                  </td>
                  <td className="px-5 py-3"><StatusBadge status={post.status} /></td>
                  <td className="px-5 py-3 text-gray-600">{formatDate(post.date)}</td>
                  <td className="px-5 py-3">
                    {totalEng > 0 ? (
                      <div>
                        <p className="font-semibold text-gray-900">{formatNumber(totalEng)}</p>
                        <p className="text-xs text-gray-400">{post.engagement.likes} ❤️ {post.engagement.comments} 💬 {post.engagement.shares} 🔁</p>
                      </div>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function UpcomingScheduled({ posts }) {
  const upcoming = posts.filter(p => p.status === 'scheduled').slice(0, 4);
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
      <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">Upcoming Scheduled</h3>
      <div className="flex gap-4 overflow-x-auto pb-2">
        {upcoming.map(post => (
          <div key={post.id} className="flex-shrink-0 w-64 bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl p-4 border border-blue-100">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-medium text-blue-600 bg-blue-100 px-2 py-0.5 rounded-full">{formatDate(post.date)}</span>
              <div className="flex gap-0.5">
                {post.platforms.slice(0, 2).map(p => <span key={p}>{getPlatform(p).icon}</span>)}
              </div>
            </div>
            <p className="text-sm text-gray-700 line-clamp-3">{post.content}</p>
            <p className="text-xs text-gray-400 mt-2 capitalize">{post.mediaType}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function BestPerforming({ posts }) {
  const topPosts = [...posts]
    .filter(p => p.status === 'published')
    .sort((a, b) => getTotalEngagement(b.engagement) - getTotalEngagement(a.engagement))
    .slice(0, 3);
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
      <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">Best Performing Posts</h3>
      <div className="space-y-3">
        {topPosts.map((post, idx) => {
          const totalEng = getTotalEngagement(post.engagement);
          const primaryPlatform = post.platforms[0];
          const platform = getPlatform(primaryPlatform);
          return (
            <div key={post.id} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center text-white font-bold text-sm">#{idx + 1}</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-800 font-medium line-clamp-2">{post.content}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ backgroundColor: platform.color + '20', color: platform.color }}>
                    {platform.icon} {platform.name}
                  </span>
                  <span className="text-xs text-gray-500">{formatDate(post.date)}</span>
                </div>
              </div>
              <div className="flex-shrink-0 text-right">
                <p className="text-sm font-bold text-gray-900">{formatNumber(totalEng)}</p>
                <p className="text-xs text-gray-400">eng.</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DashboardView({ posts, accounts }) {
  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-3 mb-1">
          <h2 className="text-2xl font-bold text-gray-900">Social Media Hub</h2>
          <span className="bg-gray-900 text-white text-xs px-2.5 py-1 rounded-full font-medium">{accounts.length} Connected</span>
        </div>
        <p className="text-gray-500 text-sm">Overview of your social media performance</p>
      </div>
      <ConnectedAccounts accounts={accounts} />
      <QuickStats accounts={accounts} />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RecentPostsTable posts={posts} />
        <BestPerforming posts={posts} />
      </div>
      <UpcomingScheduled posts={posts} />
    </div>
  );
}

function CalendarView({ posts, onAddPost }) {
  const [currentDate, setCurrentDate] = useState(new Date(2026, 8, 1));
  const [selectedDate, setSelectedDate] = useState(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevDays = new Date(year, month, 0).getDate();

  const cells = [];
  for (let i = firstDay - 1; i >= 0; i--) {
    cells.push({ day: prevDays - i, current: false, month: month - 1 });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, current: true, month });
  }
  const remaining = 42 - cells.length;
  for (let d = 1; d <= remaining; d++) {
    cells.push({ day: d, current: false, month: month + 1 });
  }

  const getPostsForDay = (day) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return posts.filter(p => p.date.startsWith(dateStr));
  };

  const weekRows = [];
  for (let i = 0; i < cells.length; i += 7) {
    weekRows.push(cells.slice(i, i + 7));
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Content Calendar</h2>
          <p className="text-gray-500 text-sm">Plan and schedule your content</p>
        </div>
        <button onClick={onAddPost} className="bg-gray-900 text-white px-4 py-2 rounded-lg hover:bg-gray-800 transition-colors text-sm font-medium flex items-center gap-2">
          <span>+</span> Add Post
        </button>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
        <div className="flex items-center justify-between mb-6">
          <button onClick={() => setCurrentDate(new Date(year, month - 1, 1))} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <span className="text-lg">◀</span>
          </button>
          <h3 className="text-lg font-bold text-gray-900">{MONTHS[month]} {year}</h3>
          <button onClick={() => setCurrentDate(new Date(year, month + 1, 1))} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <span className="text-lg">▶</span>
          </button>
        </div>
        <div className="grid grid-cols-7 gap-px bg-gray-100 rounded-xl overflow-hidden">
          {DAYS.map(d => (
            <div key={d} className="bg-gray-50 p-2 text-center text-xs font-semibold text-gray-500 uppercase">{d}</div>
          ))}
          {cells.map((cell, i) => {
            const dayPosts = cell.current ? getPostsForDay(cell.day) : [];
            const isSelected = selectedDate && cell.current && selectedDate.day === cell.day && selectedDate.month === month;
            return (
              <div
                key={i}
                onClick={() => cell.current && setSelectedDate({ day: cell.day, month })}
                className={`min-h-[80px] p-1.5 transition-all cursor-pointer ${
                  cell.current ? 'bg-white hover:bg-gray-50' : 'bg-gray-100 text-gray-400'
                } ${isSelected ? 'ring-2 ring-blue-500 bg-blue-50' : ''}`}
              >
                <span className={`text-xs font-medium ${cell.current ? 'text-gray-900' : 'text-gray-400'}`}>{cell.day}</span>
                <div className="flex flex-wrap gap-0.5 mt-1">
                  {dayPosts.slice(0, 3).map(post => (
                    <div key={post.id} className="w-2 h-2 rounded-full" style={{ backgroundColor: getPlatform(post.platforms[0]).color }} title={getPlatform(post.platforms[0]).name}></div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {selectedDate && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h4 className="font-semibold text-gray-900 mb-3">Posts for {MONTHS[selectedDate.month]} {selectedDate.day}</h4>
          {(() => {
            const dayPosts = getPostsForDay(selectedDate.day);
            if (dayPosts.length === 0) return <p className="text-sm text-gray-400">No posts scheduled for this day.</p>;
            return (
              <div className="space-y-2">
                {dayPosts.map(post => (
                  <div key={post.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <div className="flex gap-1">
                      {post.platforms.slice(0, 3).map(p => <span key={p}>{getPlatform(p).icon}</span>)}
                    </div>
                    <p className="flex-1 text-sm text-gray-700 line-clamp-1">{post.content}</p>
                    <StatusBadge status={post.status} />
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}

function CreatePostView({ onSave, connectedAccounts }) {
  const [content, setContent] = useState('');
  const [selectedPlatforms, setSelectedPlatforms] = useState([]);
  const [postType, setPostType] = useState('Post');
  const [scheduledAt, setScheduledAt] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [mediaPreview, setMediaPreview] = useState([]);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);

  const togglePlatform = (key) => {
    setSelectedPlatforms(prev => prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]);
  };

  const handleContentChange = (e) => {
    setContent(e.target.value);
  };

  const handleMediaUpload = (e) => {
    const files = Array.from(e.target.files || []);
    const previews = files.map(f => URL.createObjectURL(f));
    setMediaPreview(prev => [...prev, ...previews]);
  };

  const handleSave = (status) => {
    if (selectedPlatforms.length === 0) {
      alert('Please select at least one platform.');
      return;
    }
    if (!content.trim()) {
      alert('Please enter some content.');
      return;
    }
    onSave({
      content: content.trim(),
      platforms: [...selectedPlatforms],
      scheduledAt: scheduledAt || new Date().toISOString(),
      postType,
      status,
      media: mediaPreview,
      link: linkUrl,
    });
    setContent('');
    setSelectedPlatforms([]);
    setPostType('Post');
    setScheduledAt('');
    setLinkUrl('');
    setMediaPreview([]);
  };

  const charLimit = 2200;
  const charCount = content.length;
  const charPercent = (charCount / charLimit) * 100;
  const charColor = charPercent > 90 ? 'text-red-500' : charPercent > 75 ? 'text-yellow-500' : 'text-gray-400';

  const hashtags = content.match(/#\w+/g) || [];
  const mentions = content.match(/@\w+/g) || [];

  const renderContent = () => {
    if (!content) return null;
    const parts = content.split(/(#\w+|@\w+)/g);
    return parts.map((part, i) => {
      if (part.startsWith('#')) return <span key={i} className="text-blue-500 font-medium">{part}</span>;
      if (part.startsWith('@')) return <span key={i} className="text-purple-500 font-medium">{part}</span>;
      return <span key={i}>{part}</span>;
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Create Post</h2>
        <p className="text-gray-500 text-sm">Compose and publish content across your platforms</p>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 space-y-5">
        <div>
          <label className="text-sm font-medium text-gray-700 block mb-2">Platforms</label>
          <div className="flex flex-wrap gap-2">
            {PLATFORMS.map(platform => (
              <button
                key={platform.key}
                onClick={() => togglePlatform(platform.key)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all border ${
                  selectedPlatforms.includes(platform.key)
                    ? 'border-current shadow-sm'
                    : 'border-gray-200 bg-white hover:bg-gray-50'
                }`}
                style={selectedPlatforms.includes(platform.key) ? { borderColor: platform.color, backgroundColor: platform.color + '10', color: platform.color } : { color: '#6B7280' }}
              >
                <span>{platform.icon}</span>
                <span>{platform.name}</span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium text-gray-700">Post Type</label>
          </div>
          <select value={postType} onChange={e => setPostType(e.target.value)} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 bg-white">
            {POST_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label className="text-sm font-medium text-gray-700 block mb-2">Content</label>
          <div className="relative">
            <textarea
              ref={textareaRef}
              value={content}
              onChange={handleContentChange}
              rows={5}
              className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm resize-y focus:outline-none focus:ring-2 focus:ring-gray-900"
              placeholder="What's on your mind? Use #hashtags and @mentions..."
            />
          </div>
          {content && (
            <div className="mt-3 p-3 bg-gray-50 rounded-lg border border-gray-100">
              <p className="text-xs text-gray-400 mb-1">Preview:</p>
              <p className="text-sm text-gray-800 leading-relaxed">{renderContent()}</p>
            </div>
          )}
          <div className="flex items-center justify-between mt-2">
            <div className="flex gap-3 text-xs text-gray-400">
              {hashtags.length > 0 && <span className="text-blue-500">{hashtags.length} hashtags</span>}
              {mentions.length > 0 && <span className="text-purple-500">{mentions.length} mentions</span>}
            </div>
            <span className={`text-xs font-medium ${charColor}`}>{charCount}/{charLimit}</span>
          </div>
        </div>
        <div>
          <label className="text-sm font-medium text-gray-700 block mb-2">Media</label>
          <div className="flex items-center gap-3">
            <button onClick={() => fileInputRef.current?.click()} className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium transition-colors">
              Upload Media
            </button>
            <input ref={fileInputRef} type="file" multiple accept="image/*,video/*" onChange={handleMediaUpload} className="hidden" />
            <span className="text-xs text-gray-400">Images, videos accepted</span>
          </div>
          {mediaPreview.length > 0 && (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mt-3">
              {mediaPreview.map((url, i) => (
                <div key={i} className="aspect-square bg-gray-100 rounded-lg overflow-hidden relative">
                  <img src={url} alt={`Media ${i + 1}`} className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>
        <div>
          <label className="text-sm font-medium text-gray-700 block mb-2">Link</label>
          <input
            type="url"
            value={linkUrl}
            onChange={e => setLinkUrl(e.target.value)}
            placeholder="https://example.com"
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
          />
          {linkUrl && (
            <div className="mt-3 p-3 bg-gray-50 rounded-lg border border-gray-100 flex items-center gap-3">
              <div className="w-10 h-10 bg-gray-200 rounded-lg flex items-center justify-center text-gray-400 text-xs">IMG</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{linkUrl}</p>
                <p className="text-xs text-gray-400">Link preview</p>
              </div>
            </div>
          )}
        </div>
        <div>
          <label className="text-sm font-medium text-gray-700 block mb-2">Schedule</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input type="date" value={scheduledAt ? scheduledAt.split('T')[0] : ''} onChange={e => setScheduledAt(e.target.value + 'T09:00:00Z')} className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900" />
            <input type="time" className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900" />
          </div>
          <div className="mt-3">
            <p className="text-xs text-gray-500 font-medium mb-2">Best times to post (General):</p>
            <div className="flex flex-wrap gap-2">
              {getIndustryBestTimes('general').map((bt, i) => (
                <span key={i} className="text-xs bg-green-50 text-green-700 px-2 py-1 rounded-full border border-green-200">
                  {bt.day} at {bt.time}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3 pt-2">
          <button onClick={() => handleSave('draft')} className="px-5 py-2.5 border border-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">
            Save Draft
          </button>
          {scheduledAt && (
            <button onClick={() => handleSave('scheduled')} className="px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
              Schedule Post
            </button>
          )}
          <button onClick={() => handleSave('published')} className="px-5 py-2.5 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-gray-800 transition-colors">
            Publish Now
          </button>
        </div>
      </div>
    </div>
  );
}

function AnalyticsView({ analytics }) {
  const overview = analytics.overview;
  const platformData = analytics.platformBreakdown;
  const topEngagement = [...platformData].sort((a, b) => b.engagement - a.engagement);
  const maxEngagement = Math.max(...platformData.map(p => p.engagement));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Analytics</h2>
        <p className="text-gray-500 text-sm">Performance metrics across all platforms</p>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Reach', value: formatNumber(overview.totalReach), change: '+15.2%', icon: '🌍' },
          { label: 'Impressions', value: formatNumber(overview.impressions), change: '+18.7%', icon: '👁️' },
          { label: 'Engagement', value: formatNumber(overview.engagement), change: '+22.3%', icon: '💬' },
          { label: 'Clicks', value: formatNumber(overview.clicks), change: '+8.5%', icon: '🖱️' },
          { label: 'Conversions', value: formatNumber(overview.conversions), change: '+31.2%', icon: '🎯' },
        ].map(stat => (
          <div key={stat.label} className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-gray-500 font-medium">{stat.label}</span>
              <span className="text-lg">{stat.icon}</span>
            </div>
            <p className="text-xl font-bold text-gray-900">{stat.value}</p>
            <p className="text-xs text-green-600 mt-1 font-medium">{stat.change}</p>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">Engagement by Platform</h3>
          <div className="space-y-3">
            {topEngagement.map(p => {
              const platform = getPlatform(p.platform);
              const pct = (p.engagement / maxEngagement) * 100;
              return (
                <div key={p.platform}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span>{platform.icon}</span>
                      <span className="text-sm font-medium text-gray-700">{platform.name}</span>
                    </div>
                    <span className="text-sm font-semibold text-gray-900">{formatNumber(p.engagement)}</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2.5">
                    <div className="h-2.5 rounded-full transition-all duration-500" style={{ width: pct + '%', backgroundColor: platform.color }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">Top Performing Posts</h3>
          <div className="space-y-3">
            {analytics.topPosts.map(post => {
              const platform = getPlatform(post.platform);
              return (
                <div key={post.rank} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center text-white font-bold text-sm">#{post.rank}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-800 line-clamp-1">{post.content}</p>
                    <span className="text-xs" style={{ color: platform.color }}>{platform.icon} {platform.name}</span>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-bold text-gray-900">{formatNumber(post.engagement)}</p>
                    <p className="text-xs text-gray-400">engagement</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">Audience Demographics</h3>
        <div className="space-y-3">
          {analytics.demographics.map(demo => (
            <div key={demo.label}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-gray-700">{demo.label}</span>
                <span className="text-sm font-semibold text-gray-900">{demo.percentage}%</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-3">
                <div className="h-3 rounded-full transition-all duration-500" style={{ width: demo.percentage + '%', backgroundColor: demo.color }}></div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">Per-Platform Performance</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left px-3 py-2 text-xs font-medium text-gray-500">Platform</th>
                <th className="text-right px-3 py-2 text-xs font-medium text-gray-500">Reach</th>
                <th className="text-right px-3 py-2 text-xs font-medium text-gray-500">Impressions</th>
                <th className="text-right px-3 py-2 text-xs font-medium text-gray-500">Engagement</th>
                <th className="text-right px-3 py-2 text-xs font-medium text-gray-500">Clicks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {platformData.map(p => {
                const platform = getPlatform(p.platform);
                return (
                  <tr key={p.platform} className="hover:bg-gray-50">
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <span>{platform.icon}</span>
                        <span className="font-medium text-gray-900">{platform.name}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right text-gray-600">{formatNumber(p.reach)}</td>
                    <td className="px-3 py-2.5 text-right text-gray-600">{formatNumber(p.impressions)}</td>
                    <td className="px-3 py-2.5 text-right text-gray-600">{formatNumber(p.engagement)}</td>
                    <td className="px-3 py-2.5 text-right text-gray-600">{formatNumber(p.clicks)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function CampaignsView({ campaigns, onCreateCampaign }) {
  const [showForm, setShowForm] = useState(false);
  const [newCampaign, setNewCampaign] = useState({ name: '', objective: 'Brand Awareness', budget: '', platforms: [], startDate: '', endDate: '' });
  const statusColors = {
    active: 'bg-green-100 text-green-700',
    completed: 'bg-purple-100 text-purple-700',
    paused: 'bg-yellow-100 text-yellow-700',
  };

  const handleCreate = () => {
    if (!newCampaign.name || !newCampaign.budget || newCampaign.platforms.length === 0) {
      alert('Please fill in all required fields and select at least one platform.');
      return;
    }
    onCreateCampaign({
      ...newCampaign,
      budget: parseFloat(newCampaign.budget),
      spent: 0,
      reach: 0,
      engagement: 0,
      conversions: 0,
      status: 'active',
    });
    setNewCampaign({ name: '', objective: 'Brand Awareness', budget: '', platforms: [], startDate: '', endDate: '' });
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Campaigns</h2>
          <p className="text-gray-500 text-sm">Manage and track your marketing campaigns</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="bg-gray-900 text-white px-4 py-2 rounded-lg hover:bg-gray-800 transition-colors text-sm font-medium">
          {showForm ? 'Cancel' : '+ New Campaign'}
        </button>
      </div>
      {showForm && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 space-y-4">
          <h3 className="font-semibold text-gray-900">Create New Campaign</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">Campaign Name</label>
              <input type="text" value={newCampaign.name} onChange={e => setNewCampaign({ ...newCampaign, name: e.target.value })} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900" placeholder="Enter campaign name" />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">Objective</label>
              <select value={newCampaign.objective} onChange={e => setNewCampaign({ ...newCampaign, objective: e.target.value })} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 bg-white">
                <option>Brand Awareness</option>
                <option>Lead Generation</option>
                <option>Engagement</option>
                <option>Conversions</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">Budget ($)</label>
              <input type="number" value={newCampaign.budget} onChange={e => setNewCampaign({ ...newCampaign, budget: e.target.value })} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900" placeholder="5000" />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">Start Date</label>
              <input type="date" value={newCampaign.startDate} onChange={e => setNewCampaign({ ...newCampaign, startDate: e.target.value })} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900" />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">End Date</label>
              <input type="date" value={newCampaign.endDate} onChange={e => setNewCampaign({ ...newCampaign, endDate: e.target.value })} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900" />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">Platforms</label>
              <div className="flex flex-wrap gap-2">
                {PLATFORMS.map(platform => (
                  <button
                    key={platform.key}
                    onClick={() => setNewCampaign(prev => ({
                      ...prev,
                      platforms: prev.platforms.includes(platform.key) ? prev.platforms.filter(k => k !== platform.key) : [...prev.platforms, platform.key]
                    }))}
                    className={`text-xs px-2 py-1 rounded-full border transition-all ${
                      newCampaign.platforms.includes(platform.key) ? 'bg-gray-900 text-white border-gray-900' : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {platform.icon} {platform.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <button onClick={handleCreate} className="bg-gray-900 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-gray-800 transition-colors">
            Create Campaign
          </button>
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {campaigns.map(campaign => {
          const roi = campaign.budget > 0 ? ((campaign.conversions * 50 - campaign.spent) / campaign.spent * 100).toFixed(0) : 0;
          return (
            <div key={campaign.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-semibold text-gray-900">{campaign.name}</h4>
                <StatusBadge status={campaign.status} />
              </div>
              <p className="text-xs text-gray-500 mb-3">{campaign.objective} | {formatDate(campaign.startDate)} - {formatDate(campaign.endDate)}</p>
              <div className="flex flex-wrap gap-1 mb-4">
                {campaign.platforms.map(p => (
                  <span key={p} className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">{getPlatform(p).icon} {getPlatform(p).name}</span>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500">Spend</p>
                  <p className="text-sm font-bold text-gray-900">${formatNumber(campaign.spent)}</p>
                  <div className="w-full bg-gray-200 rounded-full h-1.5 mt-1">
                    <div className="h-1.5 rounded-full bg-gray-900" style={{ width: (campaign.spent / campaign.budget * 100) + '%' }}></div>
                  </div>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500">Budget</p>
                  <p className="text-sm font-bold text-gray-900">${formatNumber(campaign.budget)}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500">Reach</p>
                  <p className="text-sm font-bold text-gray-900">{formatNumber(campaign.reach)}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500">ROI</p>
                  <p className={`text-sm font-bold ${roi > 0 ? 'text-green-600' : 'text-gray-600'}`}>{roi > 0 ? '+' + roi + '%' : 'N/A'}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500">Engagement</p>
                  <p className="text-sm font-bold text-gray-900">{formatNumber(campaign.engagement)}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500">Conversions</p>
                  <p className="text-sm font-bold text-gray-900">{formatNumber(campaign.conversions)}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CompetitorsView({ competitors }) {
  const [newCompetitor, setNewCompetitor] = useState({ name: '', handle: '', platform: 'twitter' });

  const handleAdd = () => {
    if (!newCompetitor.name.trim()) {
      alert('Please enter a competitor name.');
      return;
    }
    competitors.push({
      id: Date.now(),
      ...newCompetitor,
      followers: Math.floor(Math.random() * 100000) + 10000,
      engagementRate: (Math.random() * 5 + 1).toFixed(1),
      weeklyPosts: Math.floor(Math.random() * 20) + 5,
      topContent: 'Sample competitor content',
    });
    setNewCompetitor({ name: '', handle: '', platform: 'twitter' });
  };

  const totalOurFollowers = 520430;
  const avgOurEngagement = 5.2;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Competitor Analysis</h2>
        <p className="text-gray-500 text-sm">Track and compare your social performance against competitors</p>
      </div>
      <div className="bg-gradient-to-r from-gray-900 to-gray-700 rounded-xl p-5 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-300 mb-1">Your Overall Position</p>
            <p className="text-3xl font-bold">Strong</p>
            <p className="text-sm text-gray-300 mt-1">You outperform {Math.floor(Math.random() * 2 + 2)} of {competitors.length} competitors</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-300">Total Followers</p>
            <p className="text-2xl font-bold">{formatNumber(totalOurFollowers)}</p>
            <p className="text-sm text-green-300 mt-1">Avg Engagement: {avgOurEngagement}%</p>
          </div>
        </div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">Add Competitor</h3>
        <div className="flex flex-wrap gap-3">
          <input type="text" value={newCompetitor.name} onChange={e => setNewCompetitor({ ...newCompetitor, name: e.target.value })} placeholder="Competitor name" className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900" />
          <input type="text" value={newCompetitor.handle} onChange={e => setNewCompetitor({ ...newCompetitor, handle: e.target.value })} placeholder="@handle" className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 w-40" />
          <select value={newCompetitor.platform} onChange={e => setNewCompetitor({ ...newCompetitor, platform: e.target.value })} className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 bg-white">
            {PLATFORMS.map(p => <option key={p.key} value={p.key}>{p.name}</option>)}
          </select>
          <button onClick={handleAdd} className="bg-gray-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-800 transition-colors">Add</button>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {competitors.map(competitor => {
          const platform = getPlatform(competitor.platform);
          return (
            <div key={competitor.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center text-2xl">{platform.icon}</div>
                <div>
                  <h4 className="font-semibold text-gray-900">{competitor.name}</h4>
                  <p className="text-xs text-gray-500">{competitor.handle} on {platform.name}</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <p className="text-xs text-gray-500">Followers</p>
                  <p className="text-sm font-bold text-gray-900">{formatNumber(competitor.followers)}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <p className="text-xs text-gray-500">Engagement</p>
                  <p className="text-sm font-bold text-gray-900">{competitor.engagementRate}%</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <p className="text-xs text-gray-500">Weekly Posts</p>
                  <p className="text-sm font-bold text-gray-900">{competitor.weeklyPosts}</p>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-gray-100">
                <p className="text-xs text-gray-500">Top Content Strategy:</p>
                <p className="text-sm text-gray-700 mt-1">{competitor.topContent}</p>
              </div>
            </div>
          );
        })}
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">Comparison Metrics</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left px-3 py-2 text-xs font-medium text-gray-500">Competitor</th>
                <th className="text-right px-3 py-2 text-xs font-medium text-gray-500">Followers</th>
                <th className="text-right px-3 py-2 text-xs font-medium text-gray-500">Eng. Rate</th>
                <th className="text-right px-3 py-2 text-xs font-medium text-gray-500">Posts/Week</th>
                <th className="text-left px-3 py-2 text-xs font-medium text-gray-500">Platform</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              <tr className="bg-blue-50">
                <td className="px-3 py-2.5 font-medium text-blue-900">You (BookMe)</td>
                <td className="px-3 py-2.5 text-right font-semibold text-blue-900">{formatNumber(totalOurFollowers)}</td>
                <td className="px-3 py-2.5 text-right font-semibold text-blue-900">{avgOurEngagement}%</td>
                <td className="px-3 py-2.5 text-right text-blue-900">24</td>
                <td className="px-3 py-2.5 text-blue-900">All Platforms</td>
              </tr>
              {competitors.map(c => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="px-3 py-2.5 font-medium text-gray-900">{c.name}</td>
                  <td className="px-3 py-2.5 text-right text-gray-600">{formatNumber(c.followers)}</td>
                  <td className="px-3 py-2.5 text-right text-gray-600">{c.engagementRate}%</td>
                  <td className="px-3 py-2.5 text-right text-gray-600">{c.weeklyPosts}</td>
                  <td className="px-3 py-2.5 text-gray-600">{getPlatform(c.platform).icon}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function ListeningView({ keywords }) {
  const [newKeyword, setNewKeyword] = useState('');

  const handleAdd = () => {
    if (!newKeyword.trim()) return;
    keywords.push({
      id: Date.now(),
      keyword: newKeyword.trim(),
      mentions: Math.floor(Math.random() * 100),
      sentiment: Math.floor(Math.random() * 40) + 50,
      trend: Math.random() > 0.5 ? 'up' : 'stable',
      volume: Math.random() > 0.7 ? 'high' : 'medium',
    });
    setNewKeyword('');
  };

  const mockMentions = [
    { author: '@sarahtech', text: 'Just discovered BookMe and it is a game changer for my clinic!', time: '2m ago', platform: 'twitter', sentiment: 'positive' },
    { author: '@marketingpro', text: 'Comparing scheduling tools - BookMe vs SchedulePro thoughts?', time: '15m ago', platform: 'linkedin', sentiment: 'neutral' },
    { author: '@smallbizowner', text: 'BookMe saved me hours every week on appointment management', time: '1h ago', platform: 'facebook', sentiment: 'positive' },
    { author: '@techreviewer', text: 'BookMe interface is clean but missing some advanced features', time: '2h ago', platform: 'twitter', sentiment: 'neutral' },
    { author: '@restaurant_manager', text: 'Best booking system for restaurants - highly recommend BookMe', time: '3h ago', platform: 'instagram', sentiment: 'positive' },
    { author: '@devteamlead', text: 'BookMe API documentation could be improved', time: '5h ago', platform: 'linkedin', sentiment: 'neutral' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Social Listening</h2>
        <p className="text-gray-500 text-sm">Monitor brand mentions, keywords, and sentiment across platforms</p>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Tracked Keywords</h3>
          <div className="flex gap-2">
            <input type="text" value={newKeyword} onChange={e => setNewKeyword(e.target.value)} placeholder="Add keyword..." className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900" onKeyDown={e => e.key === 'Enter' && handleAdd()} />
            <button onClick={handleAdd} className="bg-gray-900 text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-gray-800 transition-colors">Add</button>
          </div>
        </div>
        <div className="space-y-3">
          {keywords.map(kw => (
            <div key={kw.id} className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-gray-900">#{kw.keyword}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${kw.trend === 'up' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{kw.trend === 'up' ? '↑ Trending Up' : '→ Stable'}</span>
                </div>
                <p className="text-xs text-gray-500 mt-0.5">{kw.mentions} mentions</p>
              </div>
              <div className="w-24">
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-xs text-gray-500">Sentiment</span>
                  <span className="text-xs font-medium text-gray-700">{kw.sentiment}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-1.5">
                  <div className="h-1.5 rounded-full bg-green-500" style={{ width: kw.sentiment + '%' }}></div>
                </div>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full ${kw.volume === 'high' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>{kw.volume}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">Recent Mentions</h3>
        <div className="space-y-3">
          {mockMentions.map((mention, i) => (
            <div key={i} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-sm font-medium text-gray-600">
                  {mention.author[1].toUpperCase()}
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-gray-900">{mention.author}</span>
                  <span className="text-xs text-gray-400">{mention.time}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${mention.sentiment === 'positive' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{mention.sentiment}</span>
                </div>
                <p className="text-sm text-gray-700 mt-1">{mention.text}</p>
                <p className="text-xs text-gray-400 mt-1">{getPlatform(mention.platform).icon} {getPlatform(mention.platform).name}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function SocialMediaHub() {
  const [view, setView] = useState('dashboard');
  const [posts, setPosts] = useState(MOCK_POSTS);
  const [connectedAccounts, setConnectedAccounts] = useState(MOCK_CONNECTED_ACCOUNTS);
  const [campaigns, setCampaigns] = useState(MOCK_CAMPAIGNS);
  const [competitors, setCompetitors] = useState(MOCK_COMPETITORS);
  const [keywords, setKeywords] = useState(MOCK_KEYWORDS);
  const [showScheduler, setShowScheduler] = useState(false);
  const [postDraft, setPostDraft] = useState({ content: '', platforms: [], scheduledAt: '', postType: 'Post' });
  const [selectedPlatforms, setSelectedPlatforms] = useState([]);
  const mockAnalytics = MOCK_ANALYTICS;

  const handleNewPost = useCallback((newPost) => {
    setPosts(prev => [{
      id: Date.now(),
      ...newPost,
      engagement: { likes: 0, comments: 0, shares: 0 },
    }, ...prev]);
    setView('dashboard');
  }, []);

  const handleNewCampaign = useCallback((newCampaign) => {
    setCampaigns(prev => [...prev, { id: Date.now(), ...newCampaign }]);
  }, []);

  const renderView = () => {
    switch (view) {
      case 'dashboard':
        return <DashboardView posts={posts} accounts={connectedAccounts} />;
      case 'calendar':
        return <CalendarView posts={posts} onAddPost={() => setView('create-post')} />;
      case 'create-post':
        return <CreatePostView onSave={handleNewPost} connectedAccounts={connectedAccounts} />;
      case 'analytics':
        return <AnalyticsView analytics={mockAnalytics} />;
      case 'campaigns':
        return <CampaignsView campaigns={campaigns} onCreateCampaign={handleNewCampaign} />;
      case 'competitors':
        return <CompetitorsView competitors={competitors} />;
      case 'listening':
        return <ListeningView keywords={keywords} />;
      default:
        return <DashboardView posts={posts} accounts={connectedAccounts} />;
    }
  };

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">
      <Sidebar currentView={view} onNavigate={setView} />
      <main className="flex-1 overflow-y-auto p-6">
        {renderView()}
      </main>
    </div>
  );
}
