import { useState, useEffect, useCallback, useRef, useMemo } from 'react';

const DATE_RANGES = [
  { key: '7d', label: 'Last 7 Days' },
  { key: '30d', label: 'Last 30 Days' },
  { key: '90d', label: 'Last 90 Days' },
  { key: '1y', label: 'Last Year' },
  { key: 'custom', label: 'Custom' },
];

const PLATFORMS = [
  { key: 'website', label: 'Website', icon: '🌐', color: 'blue' },
  { key: 'social', label: 'Social Media', icon: '📱', color: 'purple' },
  { key: 'ecommerce', label: 'E-Commerce', icon: '🛒', color: 'green' },
  { key: 'crm', label: 'CRM', icon: '👥', color: 'orange' },
  { key: 'seo', label: 'SEO', icon: '🔍', color: 'indigo' },
  { key: 'sales', label: 'Sales Pipeline', icon: '💰', color: 'emerald' },
  { key: 'booking', label: 'Booking', icon: '📅', color: 'teal' },
  { key: 'marketing', label: 'Marketing', icon: '📢', color: 'pink' },
];

const INDUSTRIES = [
  { key: 'ecommerce_retail', label: 'E-Commerce & Retail', icon: '🛒' },
  { key: 'healthcare_pharma', label: 'Healthcare & Pharma', icon: '🏥' },
  { key: 'real_estate', label: 'Real Estate', icon: '🏢' },
  { key: 'education_edtech', label: 'Education & EdTech', icon: '🎓' },
  { key: 'hospitality_hotels', label: 'Hospitality & Hotels', icon: '🏨' },
  { key: 'automotive', label: 'Automotive', icon: '🚗' },
  { key: 'food_beverage', label: 'Food & Beverage', icon: '🍕' },
];

const PLATFORM_COLOR_MAP = {
  blue: { bg: 'bg-blue-500', light: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', hex: '#3b82f6' },
  purple: { bg: 'bg-purple-500', light: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200', hex: '#a855f7' },
  green: { bg: 'bg-green-500', light: 'bg-green-50', text: 'text-green-700', border: 'border-green-200', hex: '#22c55e' },
  orange: { bg: 'bg-orange-500', light: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200', hex: '#f97316' },
  indigo: { bg: 'bg-indigo-500', light: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200', hex: '#6366f1' },
  emerald: { bg: 'bg-emerald-500', light: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', hex: '#10b981' },
  teal: { bg: 'bg-teal-500', light: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200', hex: '#14b8a6' },
  pink: { bg: 'bg-pink-500', light: 'bg-pink-50', text: 'text-pink-700', border: 'border-pink-200', hex: '#ec4899' },
};

function getIndustryKPIs(industryKey) {
  const kpis = {
    ecommerce_retail: [
      { name: 'Revenue', icon: '💰', unit: 'INR' },
      { name: 'Orders', icon: '📦', unit: 'count' },
      { name: 'AOV', icon: '🛒', unit: 'INR' },
      { name: 'Conversion', icon: '📈', unit: 'percent' },
    ],
    healthcare_pharma: [
      { name: 'Patients', icon: '🏥', unit: 'count' },
      { name: 'Appointments', icon: '📅', unit: 'count' },
      { name: 'Revenue', icon: '💰', unit: 'INR' },
      { name: 'Occupancy', icon: '🏨', unit: 'percent' },
    ],
    real_estate: [
      { name: 'Leads', icon: '📋', unit: 'count' },
      { name: 'Site Visits', icon: '🏢', unit: 'count' },
      { name: 'Bookings', icon: '✅', unit: 'count' },
      { name: 'Revenue', icon: '💰', unit: 'INR' },
    ],
    education_edtech: [
      { name: 'Enrollments', icon: '🎓', unit: 'count' },
      { name: 'Placements', icon: '💼', unit: 'count' },
      { name: 'Revenue', icon: '💰', unit: 'INR' },
      { name: 'NPS', icon: '⭐', unit: 'score' },
    ],
    hospitality_hotels: [
      { name: 'Bookings', icon: '🛏️', unit: 'count' },
      { name: 'Occupancy', icon: '📊', unit: 'percent' },
      { name: 'ADR', icon: '💰', unit: 'INR' },
      { name: 'RevPAR', icon: '📈', unit: 'INR' },
    ],
    automotive: [
      { name: 'Test Drives', icon: '🚗', unit: 'count' },
      { name: 'Sales', icon: '💰', unit: 'count' },
      { name: 'Service Revenue', icon: '🔧', unit: 'INR' },
      { name: 'CSI', icon: '⭐', unit: 'score' },
    ],
    food_beverage: [
      { name: 'Orders', icon: '🍕', unit: 'count' },
      { name: 'Revenue', icon: '💰', unit: 'INR' },
      { name: 'AOV', icon: '🛒', unit: 'INR' },
      { name: 'Repeat Rate', icon: '🔄', unit: 'percent' },
    ],
  };
  return kpis[industryKey] || kpis.ecommerce_retail;
}

function formatINR(value) {
  if (value >= 10000000) return `₹${(value / 10000000).toFixed(2)}Cr`;
  if (value >= 100000) return `₹${(value / 100000).toFixed(2)}L`;
  if (value >= 1000) return `₹${(value / 1000).toFixed(1)}K`;
  return `₹${value.toFixed(0)}`;
}

function formatNumber(value) {
  if (value >= 10000000) return `${(value / 10000000).toFixed(2)}Cr`;
  if (value >= 100000) return `${(value / 100000).toFixed(2)}L`;
  if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
  return value.toLocaleString('en-IN');
}

function generateSparkline(seed = 42, count = 7) {
  let s = seed;
  const arr = [];
  for (let i = 0; i < count; i++) {
    s = (s * 9301 + 49297) % 233280;
    arr.push(30 + (s / 233280) * 70);
  }
  return arr;
}

function generateTrendData(seed = 7, count = 30) {
  let s = seed;
  const arr = [];
  let val = 50000 + (s % 30000);
  for (let i = 0; i < count; i++) {
    s = (s * 9301 + 49297) % 233280;
    const noise = (s / 233280 - 0.5) * 15000;
    val = Math.max(10000, val + noise);
    arr.push(Math.round(val));
  }
  return arr;
}

function generateMultiSeriesData(seed = 5, count = 12) {
  let s = seed;
  const series1 = [], series2 = [];
  let v1 = 10000 + (s % 20000), v2 = 5000 + (s % 10000);
  for (let i = 0; i < count; i++) {
    s = (s * 9301 + 49297) % 233280;
    v1 = Math.max(5000, v1 + (s / 233280 - 0.5) * 4000);
    s = (s * 9301 + 49297) % 233280;
    v2 = Math.max(2000, v2 + (s / 233280 - 0.5) * 2000);
    series1.push(Math.round(v1));
    series2.push(Math.round(v2));
  }
  return { series1, series2 };
}

function KPICard({ title, value, change, icon, sparkline, format = 'number', unit = '' }) {
  const isPositive = change >= 0;
  const formatted = format === 'inr'
    ? formatINR(value)
    : format === 'percent'
      ? `${value}%`
      : formatNumber(value);
  const maxSpark = sparkline ? Math.max(...sparkline) : 1;
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{title}</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{formatted}{unit}</p>
        </div>
        <span className="text-2xl">{icon}</span>
      </div>
      <div className="flex items-center justify-between">
        <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full ${isPositive ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
          <span>{isPositive ? '▲' : '▼'}</span>
          {Math.abs(change).toFixed(1)}%
        </span>
        {sparkline && (
          <div className="flex items-end gap-0.5 h-8">
            {sparkline.map((v, i) => (
              <div key={i} className={`w-1.5 rounded-t ${isPositive ? 'bg-green-400' : 'bg-red-400'}`} style={{ height: `${(v / maxSpark) * 100}%` }} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function BarChart({ data, height = 200, color = 'blue' }) {
  if (!data || data.length === 0) return <div className="text-slate-400 text-sm py-8 text-center">No data available</div>;
  const max = Math.max(...data.map(d => d.value || 0));
  const buckets = 12;
  const bucketSize = Math.ceil(data.length / buckets);
  const aggregated = [];
  for (let i = 0; i < buckets; i++) {
    const slice = data.slice(i * bucketSize, (i + 1) * bucketSize);
    const sum = slice.reduce((acc, d) => acc + (d.value || 0), 0);
    aggregated.push({ label: slice[0]?.label || '', value: sum });
  }
  const colorClass = {
    blue: 'bg-blue-500', green: 'bg-green-500', purple: 'bg-purple-500',
    orange: 'bg-orange-500', emerald: 'bg-emerald-500', pink: 'bg-pink-500',
    indigo: 'bg-indigo-500', teal: 'bg-teal-500',
  }[color] || 'bg-blue-500';
  return (
    <div className="w-full" style={{ height: `${height}px` }}>
      <div className="flex items-end justify-between gap-1 h-full pb-6">
        {aggregated.map((d, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-1">
            <div className={`${colorClass} rounded-t w-full transition-all hover:opacity-80`} style={{ height: `${(d.value / max) * 80}%`, minHeight: '4px' }} />
            <span className="text-[10px] text-slate-500 truncate w-full text-center">{d.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function LineChart({ data, height = 200, color = '#3b82f6', label = 'Value' }) {
  if (!data || data.length === 0) return <div className="text-slate-400 text-sm py-8 text-center">No data available</div>;
  const width = 600;
  const padding = 30;
  const max = Math.max(...data) * 1.1;
  const min = Math.min(...data) * 0.9;
  const range = max - min || 1;
  const points = data.map((v, i) => {
    const x = padding + (i / (data.length - 1)) * (width - padding * 2);
    const y = padding + (1 - (v - min) / range) * (height - padding * 2);
    return { x, y, v };
  });
  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaD = `${pathD} L ${points[points.length - 1].x} ${height - padding} L ${points[0].x} ${height - padding} Z`;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ height: `${height}px` }}>
      <defs>
        <linearGradient id={`grad-${color.replace('#', '')}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <path d={areaD} fill={`url(#grad-${color.replace('#', '')})`} />
      <path d={pathD} stroke={color} strokeWidth="2" fill="none" />
      {points.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="2.5" fill={color} />
      ))}
      <text x={padding} y={height - 5} fontSize="10" fill="#64748b">{label}</text>
    </svg>
  );
}

function DualLineChart({ data1, data2, height = 200 }) {
  if (!data1 || !data2) return <div className="text-slate-400 text-sm py-8 text-center">No data available</div>;
  const all = [...data1, ...data2];
  const max = Math.max(...all) * 1.1;
  const min = Math.min(...all) * 0.9;
  const range = max - min || 1;
  const width = 600;
  const padding = 30;
  const len = data1.length;
  const points1 = data1.map((v, i) => ({
    x: padding + (i / (len - 1)) * (width - padding * 2),
    y: padding + (1 - (v - min) / range) * (height - padding * 2),
  }));
  const points2 = data2.map((v, i) => ({
    x: padding + (i / (len - 1)) * (width - padding * 2),
    y: padding + (1 - (v - min) / range) * (height - padding * 2),
  }));
  const pathD1 = points1.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const pathD2 = points2.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ height: `${height}px` }}>
      <path d={pathD1} stroke="#3b82f6" strokeWidth="2.5" fill="none" />
      <path d={pathD2} stroke="#a855f7" strokeWidth="2.5" fill="none" strokeDasharray="6,4" />
      {points1.map((p, i) => <circle key={`a-${i}`} cx={p.x} cy={p.y} r="2" fill="#3b82f6" />)}
      {points2.map((p, i) => <circle key={`b-${i}`} cx={p.x} cy={p.y} r="2" fill="#a855f7" />)}
      <text x={padding} y={height - 5} fontSize="10" fill="#64748b">— Revenue (solid) · Orders (dashed)</text>
    </svg>
  );
}

function DonutChart({ data, size = 180 }) {
  if (!data || data.length === 0) return <div className="text-slate-400 text-sm py-8 text-center">No data available</div>;
  const total = data.reduce((acc, d) => acc + d.value, 0);
  const radius = size / 2 - 10;
  const cx = size / 2;
  const cy = size / 2;
  const innerR = radius * 0.6;
  const colors = ['#3b82f6', '#a855f7', '#22c55e', '#f97316', '#6366f1', '#10b981', '#ec4899', '#ef4444'];
  let cumulative = 0;
  const slices = data.map((d, i) => {
    const startAngle = (cumulative / total) * 2 * Math.PI;
    cumulative += d.value;
    const endAngle = (cumulative / total) * 2 * Math.PI;
    const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;
    const x1 = cx + radius * Math.sin(startAngle);
    const y1 = cy - radius * Math.cos(startAngle);
    const x2 = cx + radius * Math.sin(endAngle);
    const y2 = cy - radius * Math.cos(endAngle);
    const x3 = cx + innerR * Math.sin(endAngle);
    const y3 = cy - innerR * Math.cos(endAngle);
    const x4 = cx + innerR * Math.sin(startAngle);
    const y4 = cy - innerR * Math.cos(startAngle);
    const path = `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} L ${x3} ${y3} A ${innerR} ${innerR} 0 ${largeArc} 0 ${x4} ${y4} Z`;
    return { path, color: colors[i % colors.length], label: d.label, value: d.value, pct: ((d.value / total) * 100).toFixed(1) };
  });
  return (
    <div className="flex items-center gap-6">
      <svg viewBox={`0 0 ${size} ${size}`} className="flex-shrink-0" style={{ width: size, height: size }}>
        {slices.map((s, i) => (
          <path key={i} d={s.path} fill={s.color} stroke="white" strokeWidth="1" />
        ))}
        <text x={cx} y={cy - 5} textAnchor="middle" fontSize="14" fontWeight="600" fill="#1e293b">{total.toLocaleString('en-IN')}</text>
        <text x={cx} y={cy + 12} textAnchor="middle" fontSize="10" fill="#64748b">Total</text>
      </svg>
      <div className="flex-1 space-y-1.5">
        {slices.map((s, i) => (
          <div key={i} className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: s.color }} />
              <span className="text-slate-700">{s.label}</span>
            </div>
            <span className="font-semibold text-slate-900">{s.pct}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function PipelineStage({ name, count, value, conversionRate, color }) {
  return (
    <div className={`flex-1 bg-gradient-to-b ${color} rounded-lg p-3 text-white shadow-sm min-w-[120px]`}>
      <p className="text-xs font-medium uppercase opacity-90">{name}</p>
      <p className="text-2xl font-bold mt-1">{count}</p>
      <p className="text-xs opacity-90 mt-1">{formatINR(value)}</p>
      <p className="text-[10px] opacity-80 mt-1">{conversionRate}% conv</p>
    </div>
  );
}

function FunnelStep({ label, value, dropOff, isLast }) {
  const widthPct = Math.max(20, 100 - dropOff * 0.8);
  return (
    <div className="relative">
      <div className="mx-auto bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg p-3 shadow-sm" style={{ width: `${widthPct}%` }}>
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold">{label}</span>
          <span className="text-sm font-bold">{formatNumber(value)}</span>
        </div>
      </div>
      {!isLast && (
        <div className="text-center text-xs text-slate-500 my-1">
          ↓ {dropOff}% drop-off
        </div>
      )}
    </div>
  );
}

function ReportCard({ title, type, dateRange, description, generated }) {
  return (
    <div className="bg-white rounded-lg border border-slate-200 p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-2">
        <div>
          <h4 className="font-semibold text-slate-900">{title}</h4>
          <p className="text-xs text-slate-500 mt-0.5">{type}</p>
        </div>
        <span className="text-2xl">📄</span>
      </div>
      <p className="text-xs text-slate-600 mb-3">{description}</p>
      <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
        <span>📅 {dateRange}</span>
        {generated && <span className="text-green-600">✓ Generated</span>}
      </div>
      <button className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium py-2 rounded-md transition-colors">
        {generated ? 'Re-generate' : 'Generate Report'}
      </button>
    </div>
  );
}

function PlatformBadge({ platform }) {
  const p = PLATFORMS.find(pl => pl.key === platform);
  if (!p) return null;
  const colors = PLATFORM_COLOR_MAP[p.color];
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${colors.light} ${colors.text} border ${colors.border}`}>
      <span>{p.icon}</span>
      <span>{p.label}</span>
    </span>
  );
}

function MultiKPIOverview({ industryKey }) {
  const iKPIs = getIndustryKPIs(industryKey);
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {iKPIs.map((k, i) => {
        const val = k.unit === 'INR' ? 1000000 + i * 2500000 : k.unit === 'percent' ? 3.2 + i * 1.4 : 1000 + i * 500;
        const chg = 8.4 + i * 2.1;
        return (
          <div key={i} className="bg-gradient-to-br from-slate-50 to-slate-100 border border-slate-200 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-lg">{k.icon}</span>
              <span className="text-xs font-medium text-slate-600">{k.name}</span>
            </div>
            <p className="text-lg font-bold text-slate-900">
              {k.unit === 'INR' ? formatINR(val) : k.unit === 'percent' ? `${val}%` : formatNumber(val)}
            </p>
            <span className={`text-xs font-semibold ${chg >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {chg >= 0 ? '▲' : '▼'} {Math.abs(chg).toFixed(1)}%
            </span>
          </div>
        );
      })}
    </div>
  );
}

function MiniSparkline({ data, color = '#3b82f6' }) {
  const max = Math.max(...data);
  const width = 100;
  const height = 30;
  const step = width / (data.length - 1);
  const path = data.map((v, i) => `${i === 0 ? 'M' : 'L'} ${i * step} ${height - (v / max) * height}`).join(' ');
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-8">
      <path d={path} stroke={color} strokeWidth="1.5" fill="none" />
    </svg>
  );
}

function ActivityHeatmap() {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const hours = Array.from({ length: 12 }, (_, i) => i + 8);
  let s = 42;
  const cells = [];
  for (const d of days) {
    for (const h of hours) {
      s = (s * 9301 + 49297) % 233280;
      const intensity = s / 233280;
      const label = `${d} ${h}:00`;
      cells.push({ label, intensity });
    }
  }
  const getColor = (intensity) => {
    if (intensity > 0.7) return 'bg-blue-600';
    if (intensity > 0.5) return 'bg-blue-400';
    if (intensity > 0.3) return 'bg-blue-200';
    return 'bg-slate-100';
  };
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <h3 className="text-sm font-semibold text-slate-900 mb-3">Activity Heatmap (Daily)</h3>
      <div className="overflow-x-auto">
        <div className="inline-flex gap-0.5">
          {hours.map(h => (
            <div key={h} className="text-[10px] text-slate-500 w-6 text-center">{h}</div>
          ))}
        </div>
        {days.map((d, di) => (
          <div key={d} className="flex items-center gap-0.5 mt-0.5">
            <span className="text-[10px] text-slate-600 w-8 text-right">{d}</span>
            {hours.map((h, hi) => {
              const idx = di * hours.length + hi;
              return (
                <div key={h} className={`w-6 h-4 rounded-sm ${getColor(cells[idx].intensity)}`} title={cells[idx].label} />
              );
            })}
          </div>
        ))}
      </div>
      <div className="flex items-center justify-end gap-1 mt-2">
        <span className="text-[10px] text-slate-500">Less</span>
        {['bg-slate-100', 'bg-blue-200', 'bg-blue-400', 'bg-blue-600'].map((c, i) => (
          <div key={i} className={`w-3 h-3 rounded-sm ${c}`} />
        ))}
        <span className="text-[10px] text-slate-500">More</span>
      </div>
    </div>
  );
}

function UnifiedDashboard({ industryKey, selectedPlatforms, togglePlatform, kpis, pipelineData, platformMetrics }) {
  const revenueTrend = useMemo(() => generateTrendData(11, 30), []);
  const { series1: revenueSeries, series2: orderSeries } = useMemo(() => generateMultiSeriesData(31, 12), []);
  const trafficSources = useMemo(() => [
    { label: 'Organic Search', value: 4280 },
    { label: 'Direct', value: 3140 },
    { label: 'Social', value: 2150 },
    { label: 'Paid', value: 1820 },
    { label: 'Referral', value: 960 },
  ], []);
  const topPages = useMemo(() => [
    { label: '/', value: 8420 },
    { label: '/products', value: 5240 },
    { label: '/pricing', value: 3120 },
    { label: '/blog', value: 2980 },
    { label: '/about', value: 1840 },
    { label: '/contact', value: 1240 },
  ], []);

  return (
    <div className="space-y-6">
      <MultiKPIOverview industryKey={industryKey} />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k, i) => (
          <KPICard
            key={i}
            title={k.name}
            value={k.value}
            change={k.change}
            icon={k.icon}
            sparkline={k.sparkline}
            format={k.format}
          />
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-3">Active Platforms</h3>
        <div className="flex flex-wrap gap-2">
          {PLATFORMS.map(p => (
            <button
              key={p.key}
              onClick={() => togglePlatform(p.key)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                selectedPlatforms.includes(p.key)
                  ? `${PLATFORM_COLOR_MAP[p.color].bg} text-white border-transparent`
                  : 'bg-white text-slate-600 border-slate-300 hover:border-slate-400'
              }`}
            >
              <span>{p.icon}</span>
              <span>{p.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5 lg:col-span-2">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Revenue Trend (Last 30 Days)</h3>
          <LineChart data={revenueTrend} color="#3b82f6" label="Revenue (₹)" />
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Traffic by Source</h3>
          <DonutChart data={trafficSources} size={160} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Revenue vs Orders</h3>
          <DualLineChart data1={revenueSeries} data2={orderSeries} height={200} />
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Top Pages</h3>
          <BarChart data={topPages} height={200} color="indigo" />
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Activity</h3>
          <MiniSparkline data={generateSparkline(99, 12)} color="#14b8a6" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Sales Pipeline</h3>
          <div className="flex gap-2 overflow-x-auto pb-2">
            {pipelineData.map((stage, i) => {
              const colors = ['from-slate-400 to-slate-500', 'from-blue-500 to-blue-600', 'from-purple-500 to-purple-600', 'from-orange-500 to-orange-600', 'from-green-500 to-green-600'];
              return <PipelineStage key={i} {...stage} color={colors[i] || colors[0]} />;
            })}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Platform Performance</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {platformMetrics.map((pm, i) => (
              <div key={i} className="border border-slate-200 rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                  <PlatformBadge platform={pm.key} />
                  <span className={`text-xs font-semibold ${pm.change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {pm.change >= 0 ? '↑' : '↓'} {Math.abs(pm.change).toFixed(1)}%
                  </span>
                </div>
                <p className="text-lg font-bold text-slate-900">{formatNumber(pm.value)}</p>
                <p className="text-xs text-slate-500">{pm.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <ActivityHeatmap />
    </div>
  );
}

function WebsiteAnalytics() {
  const trafficSources = [
    { label: 'Direct', value: 4280 },
    { label: 'Organic', value: 5240 },
    { label: 'Referral', value: 1820 },
    { label: 'Social', value: 2960 },
    { label: 'Paid', value: 1480 },
  ];
  const topPages = [
    { url: '/', views: 18420, unique: 12480, bounce: 32, avgTime: '3:24' },
    { url: '/products', views: 12480, unique: 8920, bounce: 28, avgTime: '4:12' },
    { url: '/pricing', views: 8420, unique: 6140, bounce: 42, avgTime: '2:48' },
    { url: '/blog/india-retail-guide', views: 6240, unique: 5180, bounce: 22, avgTime: '5:36' },
    { url: '/about-us', views: 4180, unique: 3840, bounce: 38, avgTime: '2:14' },
    { url: '/contact', views: 3120, unique: 2980, bounce: 48, avgTime: '1:52' },
    { url: '/blog/marketing-trends-2026', views: 2980, unique: 2640, bounce: 25, avgTime: '6:18' },
    { url: '/careers', views: 1840, unique: 1620, bounce: 51, avgTime: '1:42' },
    { url: '/blog/digital-marketing', views: 1640, unique: 1480, bounce: 30, avgTime: '4:05' },
    { url: '/faq', views: 980, unique: 920, bounce: 44, avgTime: '2:10' },
  ];
  const devices = [
    { label: 'Mobile', value: 58 },
    { label: 'Desktop', value: 32 },
    { label: 'Tablet', value: 10 },
  ];
  const cities = [
    { city: 'Mumbai', visitors: 8420, pct: 24 },
    { city: 'Delhi', visitors: 6180, pct: 18 },
    { city: 'Bangalore', visitors: 5240, pct: 15 },
    { city: 'Hyderabad', visitors: 4180, pct: 12 },
    { city: 'Chennai', visitors: 3420, pct: 10 },
    { city: 'Pune', visitors: 2980, pct: 8 },
    { city: 'Kolkata', visitors: 2640, pct: 7 },
    { city: 'Ahmedabad', visitors: 1820, pct: 5 },
  ];
  const sessionTrend = useMemo(() => generateTrendData(201, 14), []);
  const exitPages = useMemo(() => [
    { label: '/checkout', value: 2840 },
    { label: '/pricing', value: 2140 },
    { label: '/contact', value: 1480 },
    { label: '/careers', value: 980 },
    { label: '/blog', value: 640 },
  ], []);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KPICard title="Visitors" value={34820} change={12.4} icon="👥" sparkline={generateSparkline(7)} />
        <KPICard title="Page Views" value={124580} change={8.2} icon="📄" sparkline={generateSparkline(13)} />
        <KPICard title="Bounce Rate" value={36.8} change={-2.1} icon="↩️" sparkline={generateSparkline(21)} format="percent" />
        <KPICard title="Avg Session" value="3:42" change={5.6} icon="⏱️" sparkline={generateSparkline(29)} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Traffic Sources</h3>
          <BarChart data={trafficSources} height={220} color="blue" />
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Device Breakdown</h3>
          <DonutChart data={devices} size={180} />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">Session Trend (2 Weeks)</h3>
        <LineChart data={sessionTrend} color="#3b82f6" label="Sessions" />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">Top Pages</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr className="text-left text-xs font-semibold text-slate-600 uppercase">
                <th className="px-4 py-3">URL</th>
                <th className="px-4 py-3">Views</th>
                <th className="px-4 py-3">Unique</th>
                <th className="px-4 py-3">Bounce</th>
                <th className="px-4 py-3">Avg Time</th>
              </tr>
            </thead>
            <tbody>
              {topPages.map((p, i) => (
                <tr key={i} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-3 text-slate-900 font-mono text-xs">{p.url}</td>
                  <td className="px-4 py-3 font-semibold">{p.views.toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3 text-slate-600">{p.unique.toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded text-xs ${p.bounce > 40 ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
                      {p.bounce}%
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{p.avgTime}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">Top Locations (India)</h3>
        <div className="space-y-2">
          {cities.map((c, i) => (
            <div key={i} className="flex items-center gap-3">
              <span className="text-xs text-slate-600 w-24">{c.city}</span>
              <div className="flex-1 bg-slate-100 rounded-full h-4 overflow-hidden">
                <div className="bg-blue-500 h-full rounded-full" style={{ width: `${c.pct * 4}%` }} />
              </div>
              <span className="text-xs font-semibold text-slate-900 w-16 text-right">{c.visitors.toLocaleString('en-IN')}</span>
              <span className="text-xs text-slate-500 w-10 text-right">{c.pct}%</span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">Top Exit Pages</h3>
        <BarChart data={exitPages} height={180} color="red" />
      </div>
    </div>
  );
}

function SocialMedia() {
  const accounts = [
    { platform: 'Instagram', handle: '@brand.in', followers: 124800, change: 4.2, engagement: 5.4 },
    { platform: 'Facebook', handle: '/BrandIndia', followers: 86400, change: 1.8, engagement: 3.8 },
    { platform: 'Twitter/X', handle: '@brand_in', followers: 42100, change: 2.6, engagement: 4.2 },
    { platform: 'LinkedIn', handle: '/company/brand', followers: 38400, change: 6.4, engagement: 6.8 },
    { platform: 'YouTube', handle: '@BrandIndiaOfficial', followers: 248000, change: 8.2, engagement: 7.4 },
    { platform: 'Pinterest', handle: '@brandin', followers: 12800, change: 3.1, engagement: 2.8 },
  ];
  const engagementData = [
    { day: 'Mon', value: 1240 }, { day: 'Tue', value: 1820 }, { day: 'Wed', value: 2140 },
    { day: 'Thu', value: 1680 }, { day: 'Fri', value: 2240 }, { day: 'Sat', value: 3120 },
    { day: 'Sun', value: 2860 },
  ];
  const followerTrend = useMemo(() => generateTrendData(331, 14), []);
  const bestTimes = [
    { day: 'Mon', times: ['10:00 AM', '8:00 PM'] },
    { day: 'Tue', times: ['9:00 AM', '7:30 PM'] },
    { day: 'Wed', times: ['11:00 AM', '8:30 PM'] },
    { day: 'Thu', times: ['10:30 AM', '9:00 PM'] },
    { day: 'Fri', times: ['9:30 AM', '7:00 PM'] },
    { day: 'Sat', times: ['11:30 AM', '10:00 PM'] },
    { day: 'Sun', times: ['12:00 PM', '9:30 PM'] },
  ];
  const topPosts = [
    { platform: 'Instagram', content: 'New Collection Launch', likes: 4280, comments: 284, shares: 420 },
    { platform: 'LinkedIn', content: 'Q3 Results Announcement', likes: 1240, comments: 480, shares: 820 },
    { platform: 'Twitter/X', content: 'Flash Sale Alert', likes: 2180, comments: 340, shares: 1240 },
    { platform: 'YouTube', content: 'Product Review', likes: 3420, comments: 680, shares: 280 },
    { platform: 'Facebook', content: 'Customer Testimonial', likes: 1840, comments: 220, shares: 340 },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KPICard title="Total Posts" value={428} change={18.4} icon="📝" sparkline={generateSparkline(33)} />
        <KPICard title="Total Engagement" value={84200} change={24.6} icon="❤️" sparkline={generateSparkline(41)} />
        <KPICard title="Total Followers" value={528500} change={5.2} icon="👥" sparkline={generateSparkline(47)} />
        <KPICard title="Avg Engagement Rate" value={4.8} change={0.6} icon="📊" sparkline={generateSparkline(53)} format="percent" />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">Connected Accounts</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr className="text-left text-xs font-semibold text-slate-600 uppercase">
                <th className="px-4 py-3">Platform</th>
                <th className="px-4 py-3">Handle</th>
                <th className="px-4 py-3">Followers</th>
                <th className="px-4 py-3">Engagement</th>
                <th className="px-4 py-3">Change (30d)</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((a, i) => (
                <tr key={i} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-900">{a.platform}</td>
                  <td className="px-4 py-3 text-slate-600">{a.handle}</td>
                  <td className="px-4 py-3 font-semibold">{a.followers.toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3 text-slate-600">{a.engagement}%</td>
                  <td className="px-4 py-3 text-green-600">↑ {a.change}%</td>
                  <td className="px-4 py-3"><span className="px-2 py-0.5 rounded-full text-xs bg-green-50 text-green-700">Connected</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Engagement Trend (Weekly)</h3>
          <BarChart data={engagementData} height={220} color="purple" />
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Follower Growth (2 Weeks)</h3>
          <LineChart data={followerTrend} color="#a855f7" label="Followers" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Best Posting Times</h3>
          <div className="space-y-2">
            {bestTimes.map((bt, i) => (
              <div key={i} className="flex items-center gap-3 py-2 border-b border-slate-100 last:border-0">
                <span className="text-xs font-semibold text-slate-700 w-12">{bt.day}</span>
                <div className="flex flex-wrap gap-1.5">
                  {bt.times.map((t, j) => (
                    <span key={j} className="px-2 py-0.5 bg-purple-50 text-purple-700 text-xs rounded-full">{t}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Top Performing Posts</h3>
          <div className="space-y-2">
            {topPosts.map((p, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-900">{p.content}</p>
                  <p className="text-xs text-slate-500">{p.platform} · ❤️ {p.likes.toLocaleString('en-IN')} · 💬 {p.comments} · 🔁 {p.shares}</p>
                </div>
                <span className="text-xs bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full ml-2">Top</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function EcommerceAnalytics() {
  const topProducts = [
    { name: 'Smartphone XYZ Pro', category: 'Electronics', revenue: 4280000, units: 142, stock: 320 },
    { name: 'Cotton Kurta Set', category: 'Apparel', revenue: 1840000, units: 412, stock: 180 },
    { name: 'Wireless Earbuds', category: 'Electronics', revenue: 1240000, units: 528, stock: 240 },
    { name: 'Brass Pooja Thali Set', category: 'Home & Kitchen', revenue: 980000, units: 1240, stock: 480 },
    { name: 'Organic Honey 1kg', category: 'Grocery', revenue: 720000, units: 842, stock: 1200 },
    { name: 'Yoga Mat Premium', category: 'Fitness', revenue: 540000, units: 380, stock: 220 },
    { name: 'LED Bulb 9W (Pack of 4)', category: 'Electronics', revenue: 420000, units: 1240, stock: 680 },
    { name: 'Lehenga Choli Set', category: 'Apparel', revenue: 380000, units: 84, stock: 48 },
    { name: 'Pure Silver Anklet', category: 'Jewellery', revenue: 320000, units: 48, stock: 24 },
    { name: 'Spice Box 7-in-1', category: 'Home & Kitchen', revenue: 280000, units: 680, stock: 520 },
  ];
  const categories = [
    { label: 'Electronics', value: 6520000 },
    { label: 'Apparel', value: 4180000 },
    { label: 'Home & Kitchen', value: 2840000 },
    { label: 'Grocery', value: 2120000 },
    { label: 'Fitness', value: 1240000 },
    { label: 'Beauty', value: 980000 },
    { label: 'Jewellery', value: 720000 },
  ];
  const paymentMethods = [
    { label: 'UPI', value: 4280 },
    { label: 'Credit Card', value: 1240 },
    { label: 'Debit Card', value: 980 },
    { label: 'COD', value: 2180 },
    { label: 'Net Banking', value: 540 },
    { label: 'Wallet', value: 420 },
  ];
  const orderStatus = [
    { label: 'Delivered', value: 6240 },
    { label: 'Shipped', value: 1840 },
    { label: 'Processing', value: 1240 },
    { label: 'Pending', value: 480 },
    { label: 'Cancelled', value: 280 },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KPICard title="Revenue" value={17880000} change={22.4} icon="💰" sparkline={generateSparkline(61)} format="inr" />
        <KPICard title="Orders" value={9840} change={14.2} icon="📦" sparkline={generateSparkline(67)} />
        <KPICard title="Avg Order Value" value={1818} change={6.8} icon="🛒" sparkline={generateSparkline(73)} format="inr" />
        <KPICard title="Conversion Rate" value={3.4} change={0.4} icon="📈" sparkline={generateSparkline(79)} format="percent" />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">Sales Trend (30 Days)</h3>
        <LineChart data={generateTrendData(83, 30)} color="#22c55e" label="Sales (₹)" />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">Top Products</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr className="text-left text-xs font-semibold text-slate-600 uppercase">
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Revenue</th>
                <th className="px-4 py-3">Units Sold</th>
                <th className="px-4 py-3">Stock</th>
              </tr>
            </thead>
            <tbody>
              {topProducts.map((p, i) => (
                <tr key={i} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-900">{p.name}</td>
                  <td className="px-4 py-3 text-slate-600">{p.category}</td>
                  <td className="px-4 py-3 font-semibold text-green-700">{formatINR(p.revenue)}</td>
                  <td className="px-4 py-3">{p.units}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded text-xs ${p.stock < 100 ? 'bg-red-50 text-red-700' : p.stock < 300 ? 'bg-yellow-50 text-yellow-700' : 'bg-green-50 text-green-700'}`}>
                      {p.stock} units
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Category Revenue</h3>
          <DonutChart data={categories} size={170} />
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Payment Methods</h3>
          <DonutChart data={paymentMethods} size={170} />
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Order Status</h3>
          <DonutChart data={orderStatus} size={170} />
        </div>
      </div>
    </div>
  );
}

function CRMAnalytics() {
  const leadSources = [
    { label: 'Website Forms', value: 428 },
    { label: 'Landing Pages', value: 312 },
    { label: 'Referrals', value: 184 },
    { label: 'Social Media', value: 268 },
    { label: 'Paid Ads', value: 142 },
    { label: 'Events', value: 84 },
  ];
  const conversionTrend = useMemo(() => generateTrendData(113, 12).map(v => Math.round(v / 1000)), []);
  const reps = [
    { name: 'Aarav Mehta', deals: 42, revenue: 8400000, winRate: 68, leads: 128 },
    { name: 'Priya Sharma', deals: 38, revenue: 7240000, winRate: 64, leads: 112 },
    { name: 'Rohan Patel', deals: 36, revenue: 6820000, winRate: 61, leads: 98 },
    { name: 'Ananya Iyer', deals: 32, revenue: 5840000, winRate: 58, leads: 84 },
    { name: 'Vikram Reddy', deals: 28, revenue: 4920000, winRate: 54, leads: 76 },
    { name: 'Sneha Kapoor', deals: 26, revenue: 4280000, winRate: 51, leads: 64 },
  ];
  const recentLeads = [
    { name: 'Rahul Verma', source: 'Website', email: 'rahul@example.com', phone: '+91 98765 43210', status: 'Qualified', date: '2025-01-15' },
    { name: 'Priyanka Joshi', source: 'LinkedIn', email: 'priyanka@example.com', phone: '+91 87654 32109', status: 'New', date: '2025-01-14' },
    { name: 'Amit Singh', source: 'Referral', email: 'amit@example.com', phone: '+91 76543 21098', status: 'Contacted', date: '2025-01-14' },
    { name: 'Kavita Rao', source: 'Facebook', email: 'kavita@example.com', phone: '+91 65432 10987', status: 'Qualified', date: '2025-01-13' },
    { name: 'Deepak Sharma', source: 'Website', email: 'deepak@example.com', phone: '+91 54321 09876', status: 'New', date: '2025-01-13' },
    { name: 'Meena Kapoor', source: 'Google Ads', email: 'meena@example.com', phone: '+91 43210 98765', status: 'Negotiation', date: '2025-01-12' },
    { name: 'Suresh Nair', source: 'Referral', email: 'suresh@example.com', phone: '+91 32109 87654', status: 'Won', date: '2025-01-12' },
    { name: 'Lakshmi Iyer', source: 'Website', email: 'lakshmi@example.com', phone: '+91 21098 76543', status: 'Contacted', date: '2025-01-11' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KPICard title="New Leads" value={1428} change={18.6} icon="📋" sparkline={generateSparkline(89)} />
        <KPICard title="Deals Won" value={184} change={12.4} icon="🏆" sparkline={generateSparkline(97)} />
        <KPICard title="Deals Lost" value={82} change={-4.2} icon="❌" sparkline={generateSparkline(101)} />
        <KPICard title="Pipeline Value" value={24800000} change={22.8} icon="💼" sparkline={generateSparkline(107)} format="inr" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Lead Sources</h3>
          <DonutChart data={leadSources} size={180} />
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Conversion Rate Trend (Yearly)</h3>
          <BarChart data={['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m, i) => ({
            label: m, value: 25 + (i % 5) * 5 + Math.random() * 8,
          }))} height={220} color="orange" />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">Top Performing Reps</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr className="text-left text-xs font-semibold text-slate-600 uppercase">
                <th className="px-4 py-3">Rep Name</th>
                <th className="px-4 py-3">Leads</th>
                <th className="px-4 py-3">Deals</th>
                <th className="px-4 py-3">Revenue</th>
                <th className="px-4 py-3">Win Rate</th>
              </tr>
            </thead>
            <tbody>
              {reps.map((r, i) => (
                <tr key={i} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-900">{r.name}</td>
                  <td className="px-4 py-3">{r.leads}</td>
                  <td className="px-4 py-3">{r.deals}</td>
                  <td className="px-4 py-3 font-semibold text-orange-700">{formatINR(r.revenue)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-slate-100 rounded-full h-2 max-w-[100px]">
                        <div className="bg-orange-500 h-full rounded-full" style={{ width: `${r.winRate}%` }} />
                      </div>
                      <span className="text-xs font-semibold">{r.winRate}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">Recent Leads</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr className="text-left text-xs font-semibold text-slate-600 uppercase">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody>
              {recentLeads.map((r, i) => (
                <tr key={i} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-900">{r.name}</td>
                  <td className="px-4 py-3 text-slate-600">{r.source}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{r.email}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{r.phone}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded text-xs ${
                      r.status === 'Won' ? 'bg-green-50 text-green-700' :
                      r.status === 'Qualified' ? 'bg-blue-50 text-blue-700' :
                      r.status === 'Negotiation' ? 'bg-orange-50 text-orange-700' :
                      r.status === 'Contacted' ? 'bg-yellow-50 text-yellow-700' :
                      'bg-slate-100 text-slate-700'
                    }`}>{r.status}</span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">{r.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl border border-orange-200 p-5">
          <p className="text-xs text-orange-700 font-medium uppercase">Customer Acquisition Cost</p>
          <p className="text-3xl font-bold text-orange-900 mt-2">₹1,840</p>
          <p className="text-xs text-orange-600 mt-2">↓ 12.4% from last month</p>
          <div className="mt-3 bg-white/60 rounded-full h-2 overflow-hidden">
            <div className="bg-orange-500 h-full rounded-full" style={{ width: '62%' }} />
          </div>
        </div>
        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl border border-green-200 p-5">
          <p className="text-xs text-green-700 font-medium uppercase">Customer Lifetime Value</p>
          <p className="text-3xl font-bold text-green-900 mt-2">₹24,800</p>
          <p className="text-xs text-green-600 mt-2">↑ 8.2% from last month</p>
          <div className="mt-3 bg-white/60 rounded-full h-2 overflow-hidden">
            <div className="bg-green-500 h-full rounded-full" style={{ width: '78%' }} />
          </div>
        </div>
      </div>
    </div>
  );
}

function SEOAnalytics() {
  const keywords = [
    { keyword: 'buy smartphones online india', pos: 3, prev: 5, vol: 18400, clicks: 4280 },
    { keyword: 'best laptop under 50000', pos: 7, prev: 9, vol: 12400, clicks: 2180 },
    { keyword: 'organic grocery delivery mumbai', pos: 2, prev: 2, vol: 8400, clicks: 3120 },
    { keyword: 'kurti online shopping', pos: 5, prev: 8, vol: 22800, clicks: 5240 },
    { keyword: 'yoga mat premium india', pos: 4, prev: 6, vol: 6200, clicks: 1840 },
    { keyword: 'brass pooja items', pos: 6, prev: 4, vol: 4800, clicks: 1240 },
    { keyword: 'wireless earbuds under 2000', pos: 8, prev: 12, vol: 14800, clicks: 3120 },
    { keyword: 'lehenga choli online', pos: 9, prev: 11, vol: 9800, clicks: 1840 },
    { keyword: 'best led bulbs for home', pos: 4, prev: 7, vol: 7200, clicks: 1480 },
    { keyword: 'silver jewellery online', pos: 11, prev: 14, vol: 5600, clicks: 840 },
  ];
  const landingPages = [
    { url: '/products/smartphone-xyz-pro', clicks: 4280, impressions: 84200, ctr: 5.1, pos: 2.4 },
    { url: '/blog/best-laptops-2026', clicks: 3120, impressions: 68400, ctr: 4.6, pos: 3.8 },
    { url: '/category/electronics', clicks: 2840, impressions: 124800, ctr: 2.3, pos: 5.2 },
    { url: '/', clicks: 2420, impressions: 184200, ctr: 1.3, pos: 8.4 },
    { url: '/products/cotton-kurta', clicks: 2180, impressions: 42100, ctr: 5.2, pos: 4.1 },
    { url: '/blog/kurti-styling-guide', clicks: 1840, impressions: 38400, ctr: 4.8, pos: 6.2 },
    { url: '/category/apparel', clicks: 1640, impressions: 52400, ctr: 3.1, pos: 7.8 },
    { url: '/products/wireless-earbuds', clicks: 1480, impressions: 48200, ctr: 3.1, pos: 9.4 },
  ];
  const backlinkTrend = useMemo(() => [120, 148, 184, 220, 268, 312, 358, 402, 448, 524, 612, 720], []);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KPICard title="Organic Visitors" value={52480} change={32.4} icon="🌿" sparkline={generateSparkline(127)} />
        <KPICard title="Avg Position" value={5.8} change={-1.2} icon="📍" sparkline={generateSparkline(131)} />
        <KPICard title="Total Keywords" value={4280} change={18.6} icon="🔑" sparkline={generateSparkline(137)} />
        <KPICard title="GSC Clicks" value={84200} change={24.8} icon="🖱️" sparkline={generateSparkline(143)} />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">Top Keyword Rankings</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr className="text-left text-xs font-semibold text-slate-600 uppercase">
                <th className="px-4 py-3">Keyword</th>
                <th className="px-4 py-3">Position</th>
                <th className="px-4 py-3">Change</th>
                <th className="px-4 py-3">Search Vol</th>
                <th className="px-4 py-3">Clicks</th>
              </tr>
            </thead>
            <tbody>
              {keywords.map((k, i) => {
                const diff = k.prev - k.pos;
                return (
                  <tr key={i} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">{k.keyword}</td>
                    <td className="px-4 py-3 font-bold text-indigo-700">#{k.pos}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-semibold ${diff > 0 ? 'text-green-600' : diff < 0 ? 'text-red-600' : 'text-slate-500'}`}>
                        {diff > 0 ? `↑ ${diff}` : diff < 0 ? `↓ ${Math.abs(diff)}` : '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3">{k.vol.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 font-semibold">{k.clicks.toLocaleString('en-IN')}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Backlink Growth (12 Months)</h3>
          <LineChart data={backlinkTrend} color="#6366f1" label="Backlinks" />
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Top Organic Landing Pages</h3>
          <div className="space-y-2">
            {landingPages.map((lp, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-mono text-slate-900 truncate">{lp.url}</p>
                  <p className="text-[10px] text-slate-500">{lp.impressions.toLocaleString('en-IN')} imp · CTR {lp.ctr}% · Pos #{lp.pos}</p>
                </div>
                <span className="text-xs font-semibold text-indigo-700 ml-2">{lp.clicks.toLocaleString('en-IN')}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">Keyword Position Distribution</h3>
        <BarChart data={[
          { label: 'Top 3', value: 84 },
          { label: 'Top 10', value: 248 },
          { label: 'Top 20', value: 420 },
          { label: 'Top 50', value: 680 },
          { label: 'Top 100', value: 1024 },
          { label: '100+', value: 1824 },
        ]} height={180} color="indigo" />
      </div>
    </div>
  );
}

function SalesPipeline() {
  const stages = [
    { name: 'Lead', count: 428, value: 18400000, conversionRate: 100 },
    { name: 'Qualified', count: 268, value: 12400000, conversionRate: 62 },
    { name: 'Proposal', count: 184, value: 9800000, conversionRate: 68 },
    { name: 'Negotiation', count: 124, value: 7200000, conversionRate: 67 },
    { name: 'Won', count: 84, value: 4800000, conversionRate: 67 },
  ];
  const funnelData = [
    { label: 'Visitors', value: 48200, dropOff: 0 },
    { label: 'Leads', value: 4280, dropOff: 91 },
    { label: 'MQL', value: 1840, dropOff: 57 },
    { label: 'SQL', value: 840, dropOff: 54 },
    { label: 'Opportunity', value: 420, dropOff: 50 },
    { label: 'Customer', value: 124, dropOff: 70 },
  ];
  const dealSources = [
    { label: 'Inbound', value: 84 },
    { label: 'Outbound', value: 48 },
    { label: 'Referral', value: 28 },
    { label: 'Partner', value: 18 },
    { label: 'Event', value: 8 },
  ];
  const dealSizes = [
    { range: '₹0-1L', count: 84, value: 420000 },
    { range: '₹1L-5L', count: 124, value: 2480000 },
    { range: '₹5L-10L', count: 82, value: 5620000 },
    { range: '₹10L-50L', count: 42, value: 8400000 },
    { range: '₹50L+', count: 12, value: 8400000 },
  ];
  const reps = [
    { name: 'Aarav Mehta', pipeline: 8400000, closed: 2480000, deals: 28 },
    { name: 'Priya Sharma', pipeline: 7240000, closed: 1840000, deals: 24 },
    { name: 'Rohan Patel', pipeline: 6820000, closed: 1620000, deals: 22 },
    { name: 'Ananya Iyer', pipeline: 5840000, closed: 1240000, deals: 18 },
    { name: 'Vikram Reddy', pipeline: 4920000, closed: 980000, deals: 16 },
    { name: 'Sneha Kapoor', pipeline: 4280000, closed: 860000, deals: 14 },
  ];
  const winRateTrend = useMemo(() => generateTrendData(451, 12).map(v => Math.round(v / 100000)), []);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KPICard title="Total Deals" value={428} change={14.6} icon="📋" sparkline={generateSparkline(149)} />
        <KPICard title="Pipeline Value" value={52400000} change={18.4} icon="💰" sparkline={generateSparkline(151)} format="inr" />
        <KPICard title="Win Rate" value={42.8} change={2.6} icon="🏆" sparkline={generateSparkline(157)} format="percent" />
        <KPICard title="Avg Deal Size" value={1240000} change={8.4} icon="💵" sparkline={generateSparkline(163)} format="inr" />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">Pipeline Stages</h3>
        <div className="flex gap-3 overflow-x-auto pb-2">
          {stages.map((stage, i) => {
            const colors = ['from-slate-400 to-slate-500', 'from-blue-500 to-blue-600', 'from-purple-500 to-purple-600', 'from-orange-500 to-orange-600', 'from-green-500 to-green-600'];
            return <PipelineStage key={i} {...stage} color={colors[i]} />;
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Conversion Funnel</h3>
          <div className="space-y-2">
            {funnelData.map((f, i) => (
              <FunnelStep key={i} {...f} isLast={i === funnelData.length - 1} />
            ))}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Deals by Source</h3>
          <DonutChart data={dealSources} size={180} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Win Rate Trend</h3>
          <LineChart data={winRateTrend} color="#10b981" label="Win Rate %" />
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Deal Size Distribution</h3>
          <BarChart data={dealSizes} height={200} color="emerald" />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">Sales Rep Performance</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr className="text-left text-xs font-semibold text-slate-600 uppercase">
                <th className="px-4 py-3">Rep</th>
                <th className="px-4 py-3">Pipeline</th>
                <th className="px-4 py-3">Closed</th>
                <th className="px-4 py-3">Deals</th>
              </tr>
            </thead>
            <tbody>
              {reps.map((r, i) => (
                <tr key={i} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-900">{r.name}</td>
                  <td className="px-4 py-3">{formatINR(r.pipeline)}</td>
                  <td className="px-4 py-3 text-emerald-700 font-semibold">{formatINR(r.closed)}</td>
                  <td className="px-4 py-3">{r.deals}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function BookingAnalytics() {
  const bookingTrend = generateTrendData(167, 30).map(v => Math.round(v / 50));
  const topServices = [
    { service: 'Premium Consultation', bookings: 428, revenue: 2140000 },
    { service: 'Standard Checkup', bookings: 1240, revenue: 1240000 },
    { service: 'Home Visit', bookings: 284, revenue: 1420000 },
    { service: 'Group Session', bookings: 184, revenue: 920000 },
    { service: 'Express Service', bookings: 840, revenue: 840000 },
    { service: 'Add-on Package', bookings: 320, revenue: 480000 },
  ];
  const bookingStatus = [
    { label: 'Confirmed', value: 1840 },
    { label: 'Completed', value: 4280 },
    { label: 'Pending', value: 240 },
    { label: 'Cancelled', value: 184 },
    { label: 'No-show', value: 84 },
  ];
  const staffPerformance = [
    { name: 'Dr. Sharma', bookings: 428, rating: 4.8, specialty: 'General' },
    { name: 'Dr. Patel', bookings: 384, rating: 4.7, specialty: 'Cardiology' },
    { name: 'Dr. Gupta', bookings: 324, rating: 4.6, specialty: 'Orthopedics' },
    { name: 'Dr. Joshi', bookings: 284, rating: 4.9, specialty: 'Dermatology' },
    { name: 'Dr. Reddy', bookings: 242, rating: 4.5, specialty: 'Neurology' },
  ];
  const hourlyTrend = useMemo(() => {
    const data = [];
    for (let h = 8; h <= 20; h++) {
      data.push({ label: `${h}:00`, value: 20 + Math.random() * 180 });
    }
    return data;
  }, []);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KPICard title="Total Bookings" value={6628} change={16.4} icon="📅" sparkline={generateSparkline(173)} />
        <KPICard title="Confirmed" value={1840} change={12.8} icon="✅" sparkline={generateSparkline(179)} />
        <KPICard title="Cancelled" value={184} change={-4.2} icon="❌" sparkline={generateSparkline(181)} />
        <KPICard title="No-shows" value={84} change={-8.6} icon="⚠️" sparkline={generateSparkline(187)} />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">Booking Trend (30 Days)</h3>
        <LineChart data={bookingTrend} color="#14b8a6" label="Bookings" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Top Services</h3>
          <div className="space-y-2">
            {topServices.map((s, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{s.service}</p>
                  <p className="text-xs text-slate-500">{s.bookings} bookings</p>
                </div>
                <span className="text-sm font-bold text-teal-700">{formatINR(s.revenue)}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Booking Status</h3>
          <DonutChart data={bookingStatus} size={180} />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">Hourly Booking Volume</h3>
        <BarChart data={hourlyTrend} height={200} color="teal" />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">Staff Performance</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr className="text-left text-xs font-semibold text-slate-600 uppercase">
                <th className="px-4 py-3">Staff</th>
                <th className="px-4 py-3">Specialty</th>
                <th className="px-4 py-3">Bookings</th>
                <th className="px-4 py-3">Rating</th>
              </tr>
            </thead>
            <tbody>
              {staffPerformance.map((s, i) => (
                <tr key={i} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-900">{s.name}</td>
                  <td className="px-4 py-3 text-slate-600">{s.specialty}</td>
                  <td className="px-4 py-3">{s.bookings}</td>
                  <td className="px-4 py-3">
                    <span className="text-yellow-600">{'★'.repeat(Math.round(s.rating))}</span>
                    <span className="text-slate-400 ml-1">{s.rating}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-gradient-to-br from-teal-50 to-teal-100 rounded-xl border border-teal-200 p-5">
          <p className="text-xs text-teal-700 font-medium uppercase">Utilization Rate</p>
          <p className="text-3xl font-bold text-teal-900 mt-2">78.4%</p>
          <p className="text-xs text-teal-600 mt-2">↑ 4.2% from last month</p>
        </div>
        <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-xl border border-emerald-200 p-5">
          <p className="text-xs text-emerald-700 font-medium uppercase">Avg Booking Value</p>
          <p className="text-3xl font-bold text-emerald-900 mt-2">₹1,180</p>
          <p className="text-xs text-emerald-600 mt-2">↑ 6.8% from last month</p>
        </div>
      </div>
    </div>
  );
}

function Reports() {
  const reports = [
    { title: 'Monthly Sales Report', type: 'Sales', description: 'Revenue, deals, pipeline, win rate analysis' },
    { title: 'Marketing Campaign Report', type: 'Marketing', description: 'Campaign performance, ROI, channel breakdown' },
    { title: 'SEO Performance Report', type: 'SEO', description: 'Keyword rankings, organic traffic, backlinks' },
    { title: 'Social Media Report', type: 'Social', description: 'Engagement, follower growth, top posts' },
    { title: 'E-Commerce Sales Report', type: 'E-Commerce', description: 'Orders, AOV, top products, conversion' },
    { title: 'Customer Acquisition Report', type: 'CRM', description: 'CAC, LTV, lead sources, conversion funnels' },
    { title: 'Website Analytics Report', type: 'Website', description: 'Traffic, bounce, top pages, devices' },
    { title: 'Custom Report', type: 'Custom', description: 'Build your own report with custom metrics' },
  ];
  const [scheduled, setScheduled] = useState({ freq: 'weekly', recipients: 'team@brand.in', format: 'pdf' });
  const reportHistory = [
    { title: 'January Sales Report', date: '2025-01-31', type: 'PDF', size: '2.4 MB' },
    { title: 'Q4 Marketing Report', date: '2024-12-31', type: 'PDF', size: '3.1 MB' },
    { title: 'December SEO Report', date: '2024-12-01', type: 'CSV', size: '1.2 MB' },
    { title: 'Social Media December', date: '2024-12-31', type: 'PDF', size: '1.8 MB' },
    { title: 'Annual E-Commerce Report', date: '2024-12-31', type: 'PDF', size: '4.2 MB' },
    { title: 'Q3 CRM Report', date: '2024-09-30', type: 'CSV', size: '0.9 MB' },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">Report Templates</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {reports.map((r, i) => (
            <ReportCard key={i} {...r} dateRange="Last 30 Days" generated={i < 3} />
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">Report History</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr className="text-left text-xs font-semibold text-slate-600 uppercase">
                <th className="px-4 py-3">Report</th>
                <th className="px-4 py-3">Generated</th>
                <th className="px-4 py-3">Format</th>
                <th className="px-4 py-3">Size</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {reportHistory.map((h, i) => (
                <tr key={i} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-900">{h.title}</td>
                  <td className="px-4 py-3 text-slate-600">{h.date}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 bg-blue-50 text-blue-700 text-xs rounded font-medium">{h.type}</span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{h.size}</td>
                  <td className="px-4 py-3">
                    <button className="text-xs text-blue-600 hover:text-blue-800 font-medium">Download</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Schedule Recurring Report</h3>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">Frequency</label>
              <select
                value={scheduled.freq}
                onChange={(e) => setScheduled({ ...scheduled, freq: e.target.value })}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">Recipients</label>
              <input
                type="email"
                value={scheduled.recipients}
                onChange={(e) => setScheduled({ ...scheduled, recipients: e.target.value })}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">Format</label>
              <select
                value={scheduled.format}
                onChange={(e) => setScheduled({ ...scheduled, format: e.target.value })}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              >
                <option value="pdf">PDF</option>
                <option value="csv">CSV</option>
                <option value="email">Email Summary</option>
              </select>
            </div>
            <button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 rounded-md transition-colors">
              Schedule Report
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Quick Export</h3>
          <div className="space-y-2">
            {['Full Analytics Export', 'Sales Pipeline CSV', 'Customer List', 'Order History', 'Lead Database', 'Revenue Report'].map((label, i) => (
              <button key={i} className="w-full flex items-center justify-between border border-slate-200 rounded-md px-4 py-3 hover:bg-slate-50 transition-colors">
                <div className="flex items-center gap-3">
                  <span className="text-lg">📥</span>
                  <span className="text-sm font-medium text-slate-900">{label}</span>
                </div>
                <span className="text-xs text-slate-500">CSV / PDF</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function MarketingAnalytics() {
  const campaigns = [
    { name: 'Diwali Mega Sale', channel: 'Google Ads', status: 'Active', spend: 420000, revenue: 1840000, roi: 338, ctr: 4.2 },
    { name: 'Republic Day Campaign', channel: 'Meta Ads', status: 'Active', spend: 380000, revenue: 1240000, roi: 226, ctr: 3.8 },
    { name: 'New Arrivals - Apparel', channel: 'Instagram', status: 'Active', spend: 240000, revenue: 980000, roi: 308, ctr: 5.4 },
    { name: 'Email Newsletter', channel: 'Email', status: 'Active', spend: 18000, revenue: 420000, roi: 2233, ctr: 18.4 },
    { name: 'Influencer Collab', channel: 'YouTube', status: 'Paused', spend: 540000, revenue: 1240000, roi: 130, ctr: 2.8 },
    { name: 'Retargeting', channel: 'Google Ads', status: 'Active', spend: 148000, revenue: 720000, roi: 386, ctr: 6.2 },
    { name: 'WhatsApp Broadcast', channel: 'WhatsApp', status: 'Active', spend: 8400, revenue: 184000, roi: 2090, ctr: 28.4 },
    { name: 'Holi Special', channel: 'Meta Ads', status: 'Completed', spend: 280000, revenue: 920000, roi: 229, ctr: 4.1 },
    { name: 'BBD Sale', channel: 'Multi-channel', status: 'Completed', spend: 720000, revenue: 2840000, roi: 294, ctr: 3.6 },
    { name: 'Loyalty Program Push', channel: 'Email + SMS', status: 'Active', spend: 32000, revenue: 280000, roi: 775, ctr: 12.4 },
    { name: 'Summer Sale 2026', channel: 'Google Ads + Meta', status: 'Active', spend: 580000, revenue: 2140000, roi: 269, ctr: 4.8 },
    { name: 'Referral Program', channel: 'Email + Push', status: 'Active', spend: 12000, revenue: 340000, roi: 2733, ctr: 22.4 },
  ];
  const channelPerf = useMemo(() => [
    { label: 'Google Ads', value: 4280 },
    { label: 'Meta Ads', value: 3640 },
    { label: 'Email', value: 2840 },
    { label: 'Organic', value: 2240 },
    { label: 'YouTube', value: 1480 },
    { label: 'WhatsApp', value: 840 },
    { label: 'SEO', value: 2120 },
    { label: 'Direct', value: 1840 },
  ], []);
  const spendTrend = useMemo(() => generateTrendData(531, 14), []);
  const utmBreakdown = [
    { source: 'google', medium: 'cpc', campaign: 'diwali-mega', sessions: 4280, conversions: 184 },
    { source: 'facebook', medium: 'social', campaign: 'republic-day', sessions: 3640, conversions: 142 },
    { source: 'instagram', medium: 'social', campaign: 'new-arrivals', sessions: 2240, conversions: 98 },
    { source: 'newsletter', medium: 'email', campaign: 'weekly-digest', sessions: 1840, conversions: 240 },
    { source: 'youtube', medium: 'video', campaign: 'influencer-collab', sessions: 1480, conversions: 42 },
    { source: 'whatsapp', medium: 'messaging', campaign: 'flash-sale', sessions: 1240, conversions: 184 },
    { source: 'direct', medium: 'none', campaign: 'none', sessions: 4280, conversions: 68 },
    { source: 'google', medium: 'organic', campaign: 'seo-content', sessions: 6120, conversions: 124 },
    { source: 'linkedin', medium: 'social', campaign: 'b2b-outreach', sessions: 840, conversions: 28 },
  ];
  const audienceSegments = [
    { name: 'High-Intent Shoppers', size: 8420, convRate: 8.4, label: 'High' },
    { name: 'Cart Abandoners', size: 4280, convRate: 12.8, label: 'High' },
    { name: 'Newsletter Subs', size: 12480, convRate: 4.2, label: 'Med' },
    { name: 'Lapsed Customers', size: 6240, convRate: 6.8, label: 'High' },
    { name: 'New Visitors', size: 18420, convRate: 1.4, label: 'Low' },
    { name: 'Loyalty Members', size: 3840, convRate: 18.4, label: 'High' },
    { name: 'Premium Buyers', size: 1820, convRate: 24.6, label: 'High' },
    { name: 'Discount Seekers', size: 6840, convRate: 9.8, label: 'Med' },
    { name: 'Repeat Buyers', size: 6240, convRate: 22.4, label: 'High' },
    { name: 'B2B Leads', size: 1240, convRate: 14.8, label: 'High' },
  ];
  const attributionTrend = useMemo(() => generateTrendData(601, 7), []);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KPICard title="Total Spend" value={2780000} change={12.4} icon="💸" sparkline={generateSparkline(521)} format="inr" />
        <KPICard title="Total Revenue" value={9960000} change={28.6} icon="💰" sparkline={generateSparkline(527)} format="inr" />
        <KPICard title="Avg ROI" value={258} change={18.4} icon="📈" sparkline={generateSparkline(541)} format="percent" />
        <KPICard title="Total Conversions" value={1842} change={22.8} icon="🎯" sparkline={generateSparkline(547)} />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">Active Campaigns</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr className="text-left text-xs font-semibold text-slate-600 uppercase">
                <th className="px-4 py-3">Campaign</th>
                <th className="px-4 py-3">Channel</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Spend</th>
                <th className="px-4 py-3">Revenue</th>
                <th className="px-4 py-3">ROI</th>
                <th className="px-4 py-3">CTR</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map((c, i) => (
                <tr key={i} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-900">{c.name}</td>
                  <td className="px-4 py-3 text-slate-600">{c.channel}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded text-xs ${c.status === 'Active' ? 'bg-green-50 text-green-700' : c.status === 'Paused' ? 'bg-yellow-50 text-yellow-700' : 'bg-slate-100 text-slate-700'}`}>
                      {c.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">{formatINR(c.spend)}</td>
                  <td className="px-4 py-3 font-semibold text-green-700">{formatINR(c.revenue)}</td>
                  <td className="px-4 py-3">
                    <span className={`font-semibold ${c.roi > 300 ? 'text-green-600' : c.roi > 200 ? 'text-blue-600' : 'text-slate-700'}`}>{c.roi}%</span>
                  </td>
                  <td className="px-4 py-3">{c.ctr}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Spend Trend (2 Weeks)</h3>
          <LineChart data={spendTrend} color="#ec4899" label="Spend (₹)" />
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Channel Performance</h3>
          <BarChart data={channelPerf} height={220} color="pink" />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">UTM Source / Medium Breakdown</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr className="text-left text-xs font-semibold text-slate-600 uppercase">
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Medium</th>
                <th className="px-4 py-3">Campaign</th>
                <th className="px-4 py-3">Sessions</th>
                <th className="px-4 py-3">Conversions</th>
                <th className="px-4 py-3">Conv Rate</th>
              </tr>
            </thead>
            <tbody>
              {utmBreakdown.map((u, i) => (
                <tr key={i} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-3 text-slate-900 font-mono text-xs">{u.source}</td>
                  <td className="px-4 py-3 text-slate-600 font-mono text-xs">{u.medium}</td>
                  <td className="px-4 py-3 text-slate-600 font-mono text-xs">{u.campaign}</td>
                  <td className="px-4 py-3 font-semibold">{u.sessions.toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3">{u.conversions}</td>
                  <td className="px-4 py-3">
                    <span className="text-pink-700 font-medium">{((u.conversions / u.sessions) * 100).toFixed(1)}%</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">Audience Segments</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr className="text-left text-xs font-semibold text-slate-600 uppercase">
                <th className="px-4 py-3">Segment</th>
                <th className="px-4 py-3">Size</th>
                <th className="px-4 py-3">Conv Rate</th>
                <th className="px-4 py-3">Priority</th>
              </tr>
            </thead>
            <tbody>
              {audienceSegments.map((s, i) => (
                <tr key={i} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-900">{s.name}</td>
                  <td className="px-4 py-3">{s.size.toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3 text-pink-700 font-medium">{s.convRate}%</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded text-xs ${s.label === 'High' ? 'bg-green-50 text-green-700' : s.label === 'Med' ? 'bg-yellow-50 text-yellow-700' : 'bg-slate-100 text-slate-700'}`}>
                      {s.label}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">Marketing Attribution (Weekly)</h3>
        <LineChart data={attributionTrend} color="#ec4899" label="Attributed Conversions" />
      </div>
    </div>
  );
}

function LegacyPipelinesView() {
  const [selectedPipeline, setSelectedPipeline] = useState('sales');
  const pipelines = {
    sales: { name: 'Sales Pipeline', stages: ['Lead', 'Qualified', 'Proposal', 'Negotiation', 'Won'], deals: 428, icon: '💰' },
    marketing: { name: 'Marketing Funnel', stages: ['Awareness', 'Interest', 'Consideration', 'Intent', 'Purchase'], deals: 2840, icon: '📢' },
    support: { name: 'Support Tickets', stages: ['New', 'Assigned', 'In Progress', 'Resolved', 'Closed'], deals: 1240, icon: '🎫' },
    ecommerce: { name: 'Order Pipeline', stages: ['Cart', 'Checkout', 'Payment', 'Fulfillment', 'Delivered'], deals: 9840, icon: '🛒' },
    booking: { name: 'Booking Flow', stages: ['Inquiry', 'Quoted', 'Booked', 'Confirmed', 'Completed'], deals: 6628, icon: '📅' },
    onboarding: { name: 'User Onboarding', stages: ['Signup', 'Profile', 'First Action', 'Activated', 'Retained'], deals: 3280, icon: '🚀' },
  };
  const current = pipelines[selectedPipeline];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex flex-wrap gap-2 mb-4">
          {Object.entries(pipelines).map(([key, p]) => (
            <button
              key={key}
              onClick={() => setSelectedPipeline(key)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                selectedPipeline === key ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <span className="mr-1">{p.icon}</span>
              {p.name}
            </button>
          ))}
        </div>
        <h3 className="text-lg font-semibold text-slate-900">{current.icon} {current.name}</h3>
        <p className="text-sm text-slate-500">{current.deals.toLocaleString('en-IN')} items in pipeline</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h4 className="text-sm font-semibold text-slate-900 mb-4">Funnel Visualization</h4>
        <div className="space-y-3">
          {current.stages.map((stage, i) => {
            const items = Math.round(current.deals * (1 - i * 0.18));
            const dropOff = i === 0 ? 0 : Math.round((1 - items / current.deals) * 100);
            return <FunnelStep key={i} label={stage} value={items} dropOff={dropOff} isLast={i === current.stages.length - 1} />;
          })}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h4 className="text-sm font-semibold text-slate-900 mb-4">Stage Comparison</h4>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {current.stages.map((stage, i) => {
            const items = Math.round(current.deals * (1 - i * 0.18));
            const pct = ((1 - i * 0.18) * 100).toFixed(0);
            return (
              <div key={i} className="bg-slate-50 rounded-lg p-3 text-center">
                <p className="text-xs text-slate-500 font-medium">{stage}</p>
                <p className="text-xl font-bold text-slate-900 mt-1">{formatNumber(items)}</p>
                <p className="text-xs text-slate-500">{pct}% of total</p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h4 className="text-sm font-semibold text-slate-900 mb-4">Stage Velocity</h4>
        <BarChart data={current.stages.map((s, i) => ({
          label: s, value: Math.round(current.deals * (1 - i * 0.18) * (0.8 + Math.random() * 0.4)),
        }))} height={200} color="blue" />
      </div>

      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl border border-blue-200 p-6">
        <h4 className="text-sm font-semibold text-slate-900 mb-3">Pipeline Health Score</h4>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <p className="text-xs text-slate-600">Velocity Score</p>
            <p className="text-2xl font-bold text-blue-700">87<span className="text-sm text-slate-500">/100</span></p>
            <div className="mt-1 bg-white/70 rounded-full h-2">
              <div className="bg-blue-500 h-full rounded-full" style={{ width: '87%' }} />
            </div>
          </div>
          <div>
            <p className="text-xs text-slate-600">Conversion Health</p>
            <p className="text-2xl font-bold text-indigo-700">92<span className="text-sm text-slate-500">/100</span></p>
            <div className="mt-1 bg-white/70 rounded-full h-2">
              <div className="bg-indigo-500 h-full rounded-full" style={{ width: '92%' }} />
            </div>
          </div>
          <div>
            <p className="text-xs text-slate-600">Coverage Ratio</p>
            <p className="text-2xl font-bold text-purple-700">3.2<span className="text-sm text-slate-500">x</span></p>
            <div className="mt-1 bg-white/70 rounded-full h-2">
              <div className="bg-purple-500 h-full rounded-full" style={{ width: '64%' }} />
            </div>
          </div>
        </div>
        <p className="text-xs text-slate-500 mt-3">Healthy pipeline: coverage ratio &gt; 3x, velocity score improving.</p>
      </div>
    </div>
  );
}

function PipelinesView() {
  const [selectedPipeline, setSelectedPipeline] = useState('sales');
  const pipelines = {
    sales: { name: 'Sales Pipeline', stages: ['Lead', 'Qualified', 'Proposal', 'Negotiation', 'Won'], deals: 428, icon: '💰' },
    marketing: { name: 'Marketing Funnel', stages: ['Awareness', 'Interest', 'Consideration', 'Intent', 'Purchase'], deals: 2840, icon: '📢' },
    support: { name: 'Support Tickets', stages: ['New', 'Assigned', 'In Progress', 'Resolved', 'Closed'], deals: 1240, icon: '🎫' },
    ecommerce: { name: 'Order Pipeline', stages: ['Cart', 'Checkout', 'Payment', 'Fulfillment', 'Delivered'], deals: 9840, icon: '🛒' },
    booking: { name: 'Booking Flow', stages: ['Inquiry', 'Quoted', 'Booked', 'Confirmed', 'Completed'], deals: 6628, icon: '📅' },
  };
  const current = pipelines[selectedPipeline];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex flex-wrap gap-2 mb-4">
          {Object.entries(pipelines).map(([key, p]) => (
            <button
              key={key}
              onClick={() => setSelectedPipeline(key)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                selectedPipeline === key ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <span className="mr-1">{p.icon}</span>
              {p.name}
            </button>
          ))}
        </div>
        <h3 className="text-lg font-semibold text-slate-900">{current.icon} {current.name}</h3>
        <p className="text-sm text-slate-500">{current.deals.toLocaleString('en-IN')} items in pipeline</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h4 className="text-sm font-semibold text-slate-900 mb-4">Funnel Visualization</h4>
        <div className="space-y-3">
          {current.stages.map((stage, i) => {
            const items = Math.round(current.deals * (1 - i * 0.18));
            const dropOff = i === 0 ? 0 : Math.round((1 - items / current.deals) * 100);
            return <FunnelStep key={i} label={stage} value={items} dropOff={dropOff} isLast={i === current.stages.length - 1} />;
          })}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h4 className="text-sm font-semibold text-slate-900 mb-4">Stage Comparison</h4>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {current.stages.map((stage, i) => {
            const items = Math.round(current.deals * (1 - i * 0.18));
            const pct = ((1 - i * 0.18) * 100).toFixed(0);
            return (
              <div key={i} className="bg-slate-50 rounded-lg p-3 text-center">
                <p className="text-xs text-slate-500 font-medium">{stage}</p>
                <p className="text-xl font-bold text-slate-900 mt-1">{formatNumber(items)}</p>
                <p className="text-xs text-slate-500">{pct}% of total</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function AnalyticsDashboard() {
  const [view, setView] = useState('unified');
  const [dateRange, setDateRange] = useState('30d');
  const [industryKey, setIndustryKey] = useState('ecommerce_retail');
  const [selectedPlatforms, setSelectedPlatforms] = useState(['website', 'social', 'ecommerce', 'crm']);
  const [refreshing, setRefreshing] = useState(false);

  const togglePlatform = useCallback((key) => {
    setSelectedPlatforms(prev => prev.includes(key) ? prev.filter(p => p !== key) : [...prev, key]);
  }, []);

  const industryKPIs = useMemo(() => getIndustryKPIs(industryKey), [industryKey]);
  const kpis = useMemo(() => industryKPIs.map((k, i) => ({
    ...k,
    value: k.unit === 'INR' ? 1000000 + i * 2500000 : k.unit === 'percent' ? 3.2 + i * 1.4 : 1000 + i * 500,
    change: 8.4 + i * 2.1,
    sparkline: generateSparkline(10 + i * 7),
    format: k.unit === 'INR' ? 'inr' : k.unit === 'percent' ? 'percent' : 'number',
  })), [industryKPIs]);

  const pipelineData = useMemo(() => [
    { name: 'Lead', count: 428, value: 18400000, conversionRate: 100 },
    { name: 'Qualified', count: 268, value: 12400000, conversionRate: 62 },
    { name: 'Proposal', count: 184, value: 9800000, conversionRate: 68 },
    { name: 'Negotiation', count: 124, value: 7200000, conversionRate: 67 },
    { name: 'Won', count: 84, value: 4800000, conversionRate: 67 },
  ], []);

  const platformMetrics = useMemo(() => PLATFORMS.map((p, i) => ({
    key: p.key,
    label: `${p.label} activity`,
    value: [4280, 18420, 9840, 1428, 52480, 24800, 6628, 12480][i],
    change: [12.4, 8.6, 22.4, 18.4, 32.4, 14.6, 16.4, 24.8][i],
  })), []);

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1200);
  };

  const tabs = [
    { key: 'unified', label: 'Unified Dashboard', icon: '🎯' },
    { key: 'website', label: 'Website', icon: '🌐' },
    { key: 'social', label: 'Social', icon: '📱' },
    { key: 'ecommerce', label: 'E-Commerce', icon: '🛒' },
    { key: 'crm', label: 'CRM', icon: '👥' },
    { key: 'seo', label: 'SEO', icon: '🔍' },
    { key: 'sales', label: 'Sales Pipeline', icon: '💰' },
    { key: 'booking', label: 'Booking', icon: '📅' },
    { key: 'pipelines', label: 'Pipelines', icon: '🔄' },
    { key: 'reports', label: 'Reports', icon: '📋' },
    { key: 'marketing', label: 'Marketing', icon: '📢' },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Analytics</h1>
            <p className="text-sm text-slate-500 mt-0.5">Unified insights across all platforms</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={industryKey}
              onChange={(e) => setIndustryKey(e.target.value)}
              className="border border-slate-300 rounded-md px-3 py-2 text-sm bg-white"
            >
              {INDUSTRIES.map(ind => (
                <option key={ind.key} value={ind.key}>{ind.icon} {ind.label}</option>
              ))}
            </select>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="border border-slate-300 rounded-md px-3 py-2 text-sm bg-white"
            >
              {DATE_RANGES.map(dr => (
                <option key={dr.key} value={dr.key}>{dr.label}</option>
              ))}
            </select>
            <button
              onClick={handleRefresh}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-2"
            >
              <span className={refreshing ? 'animate-spin' : ''}>↻</span>
              Refresh
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-1 mb-6 overflow-x-auto">
          <div className="flex gap-1 min-w-max">
            {tabs.map(tab => (
              <button
                key={tab.key}
                onClick={() => setView(tab.key)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                  view === tab.key ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          {view === 'unified' && (
            <UnifiedDashboard
              industryKey={industryKey}
              selectedPlatforms={selectedPlatforms}
              togglePlatform={togglePlatform}
              kpis={kpis}
              pipelineData={pipelineData}
              platformMetrics={platformMetrics}
            />
          )}
          {view === 'website' && <WebsiteAnalytics />}
          {view === 'social' && <SocialMedia />}
          {view === 'ecommerce' && <EcommerceAnalytics />}
          {view === 'crm' && <CRMAnalytics />}
          {view === 'seo' && <SEOAnalytics />}
          {view === 'sales' && <SalesPipeline />}
          {view === 'booking' && <BookingAnalytics />}
          {view === 'pipelines' && <PipelinesView />}
          {view === 'reports' && <Reports />}
        </div>
      </div>
    </div>
  );
}
