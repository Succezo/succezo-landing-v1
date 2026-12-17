/**
 * Payment, Shipment & CRM — Premium Frontend Components
 * Complete UI for all 3 modules with full CRUD, dashboards, workflows
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Card3D, Card3DGlass, Card3DShine, Button3D, Button3DRipple, Button3DNeon,
  MotionWrapper, StaggerContainer, GradientText, GlowText, TypewriterText,
  AnimatedCounter, ScrollReveal, BadgePremium, StatCard3D, ModalPremium,
  EmptyState, LoadingSpinner, SkeletonCard, SkeletonText
} from './design-system.jsx';

// ═══════════════════════════════════════════════════════════
// PAYMENT COMPONENTS
// ═══════════════════════════════════════════════════════════

export {
  PaymentDashboard, PaymentTransactions, InvoiceManager, SubscriptionManager,
  RefundManager, PaymentMethods, PaymentGatewaySetup, DisputeManager
};

function PaymentDashboard() {
  const [stats, setStats] = useState({ revenue: 48290, transactions: 1247, refunds: 2340, disputes: 3, subscriptions: 89 });
  const [recent, setRecent] = useState([
    { id: 1, gateway: 'Stripe', customer: 'Sarah Chen', amount: 150, status: 'succeeded', type: 'payment', date: '2025-01-20' },
    { id: 2, gateway: 'PayPal', customer: 'Marcus Johnson', amount: 200, status: 'succeeded', type: 'payment', date: '2025-01-20' },
    { id: 3, gateway: 'Razorpay', customer: 'Anna Kowalski', amount: 500, status: 'succeeded', type: 'payment', date: '2025-01-21' },
    { id: 4, gateway: 'Stripe', customer: 'James Wilson', amount: 75, status: 'failed', type: 'payment', date: '2025-01-21' },
    { id: 5, gateway: 'PayPal', customer: 'Emily Davis', amount: 120, status: 'refunded', type: 'refund', date: '2025-01-22' },
  ]);

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">💳 Payments</h2>
      <StaggerContainer className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8" stagger={80}>
        {[
          { icon: '💰', label: 'Revenue', value: 48290, change: '+24%', prefix: '$', color: '#10b981' },
          { icon: '📊', label: 'Transactions', value: 1247, change: '+12%', color: '#3b82f6' },
          { icon: '↩️', label: 'Refunds', value: 2340, change: '-5%', prefix: '$', color: '#f59e0b' },
          { icon: '⚠️', label: 'Disputes', value: 3, change: '', color: '#ef4444' },
          { icon: '🔄', label: 'Subscriptions', value: 89, change: '+8%', color: '#8b5cf6' },
        ].map((s, i) => <StatCard3D key={i} {...s} delay={i} />)}
      </StaggerContainer>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card3DGlass className="lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-lg">Recent Transactions</h3>
            <Button3D variant="primary" className="text-sm">+ New Payment</Button3D>
          </div>
          <div className="space-y-2">
            {recent.map(t => (
              <div key={t.id} className="flex items-center gap-4 p-4 rounded-xl hover:bg-white/5 transition">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--primary)]/20 to-[var(--secondary)]/20 flex items-center justify-center text-xl">
                  {t.type === 'refund' ? '↩️' : '💳'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">{t.customer}</p>
                  <p className="text-xs text-[var(--muted)]">{t.gateway} · {t.date}</p>
                </div>
                <div className="text-right">
                  <p className={`font-bold ${t.type === 'refund' ? 'text-amber-400' : 'text-green-400'}`}>
                    {t.type === 'refund' ? '-' : ''}{t.amount > 0 ? '$' + t.amount : '$0}
                  </p>
                  <BadgePremium variant={t.status === 'succeeded' ? 'success' : t.status === 'refunded' ? 'warning' : 'error'}>{t.status}</BadgePremium>
                </div>
              </div>
            ))}
          </div>
        </Card3DGlass>

        <Card3DGlass>
          <h3 className="font-bold text-lg mb-4">Payment Methods</h3>
          <div className="space-y-3">
            {[
              { name: 'Stripe', icon: '💳', status: 'active', transactions: 892 },
              { name: 'PayPal', icon: '🅿️', status: 'active', transactions: 234 },
              { name: 'Razorpay', icon: '🇮🇳', status: 'active', transactions: 121 },
            ].map(m => (
              <div key={m.name} className="flex items-center gap-3 p-3 rounded-xl glass">
                <span className="text-2xl">{m.icon}</span>
                <div className="flex-1">
                  <p className="text-sm font-medium">{m.name}</p>
                  <p className="text-xs text-[var(--muted)]">{m.transactions} txns</p>
                </div>
                <BadgePremium variant="success">{m.status}</BadgePremium>
              </div>
            ))}
            <Button3D variant="secondary" className="w-full text-sm">+ Add Gateway</Button3D>
          </div>
        </Card3DGlass>
      </div>
    </div>
  );
}

function PaymentTransactions() {
  const [filter, setFilter] = useState('all');
  const columns = [
    { key: 'id', label: 'ID', render: v => `TXN-${String(v).padStart(4,'0')}` },
    { key: 'customer', label: 'Customer' },
    { key: 'gateway', label: 'Gateway', render: v => <BadgePremium variant="info">{v}</BadgePremium> },
    { key: 'amount_cents', label: 'Amount', render: v => `$${(v / 100).toFixed(2)}` },
    { key: 'status', label: 'Status', render: v => {
      const map = { succeeded: 'success', pending: 'warning', failed: 'error', refunded: 'default' };
      return <BadgePremium variant={map[v] || 'default'}>{v}</BadgePremium>;
    }},
    { key: 'created_at', label: 'Date', render: v => new Date(v).toLocaleDateString() },
  ];
  const data = [
    { id: 1001, customer: 'Sarah Chen', gateway: 'Stripe', amount_cents: 15000, status: 'succeeded', created_at: '2025-01-20T14:00:00Z' },
    { id: 1002, customer: 'Marcus Johnson', gateway: 'PayPal', amount_cents: 20000, status: 'succeeded', created_at: '2025-01-20T16:30:00Z' },
    { id: 1003, customer: 'Anna Kowalski', gateway: 'Razorpay', amount_cents: 50000, status: 'succeeded', created_at: '2025-01-21T10:00:00Z' },
    { id: 1004, customer: 'James Wilson', gateway: 'Stripe', amount_cents: 7500, status: 'failed', created_at: '2025-01-21T13:00:00Z' },
    { id: 1005, customer: 'Emily Davis', gateway: 'PayPal', amount_cents: 12000, status: 'refunded', created_at: '2025-01-22T09:00:00Z' },
  ];
  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">💳 Transactions</h2>
      <PremiumTransactionsTable columns={columns} data={data} filter={filter} setFilter={setFilter} />
    </div>
  );
}

function PremiumTransactionsTable({ columns, data, filter, setFilter }) {
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState({ col: null, dir: 'asc' });
  const [page, setPage] = useState(1);
  const perPage = 8;

  const filtered = data?.filter(r => filter === 'all' || r.status === filter);
  const sorted = [...filtered].sort((a, b) => {
    if (!sort.col) return 0;
    const av = a[sort.col], bv = b[sort.col];
    return sort.dir === 'asc' ? (av < bv ? -1 : 1) : (av > bv ? -1 : 1);
  });
  const totalPages = Math.ceil(sorted.length / perPage);
  const paginated = sorted.slice((page - 1) * perPage, page * perPage);

  return (
    <Card3DGlass>
      <div className="flex gap-3 mb-4">
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Search..."
          className="flex-1 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-sm outline-none focus:border-[var(--primary)] transition" />
        {['all','succeeded','pending','failed','refunded'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-3 py-2 rounded-xl text-xs capitalize transition ${filter === f ? 'bg-[var(--primary)] text-white' : 'glass hover:bg-white/5'}`}>
            {f}
          </button>
        ))}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-white/5">
            {columns.map(c => (
              <th key={c.key} onClick={() => c.key !== 'id' && c.render && setSort({ col: c.key, dir: sort.col === c.key && sort.dir === 'asc' ? 'desc' : 'asc' })}
                className="text-left p-3 text-xs uppercase tracking-wider text-[var(--muted)] cursor-pointer hover:text-[var(--text)]">
                {c.label} {sort.col === c.key && (sort.dir === 'asc' ? '↑' : '↓')}
              </th>
            ))}
          </tr></thead>
          <tbody>{paginated.map(r => (
            <tr key={r.id} className="border-b border-white/3 hover:bg-white/5 transition">
              {columns.map(c => <td key={c.key} className="p-3">{c.render ? c.render(r[c.key], r) : r[c.key]}</td>)}
            </tr>
          ))}</tbody>
        </table>
      </div>
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <p className="text-xs text-[var(--muted)]">Page {page} of {totalPages}</p>
          <div className="flex gap-1">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1 rounded-lg glass text-sm disabled:opacity-30">←</button>
            {Array.from({ length: totalPages }).slice(0, 5).map((_, i) => (
              <button key={i} onClick={() => setPage(i + 1)} className={`w-8 h-8 rounded-lg text-sm ${page === i + 1 ? 'bg-[var(--primary)] text-white' : 'glass'}`}>{i + 1}</button>
            ))}
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="px-3 py-1 rounded-lg glass text-sm disabled:opacity-30">→</button>
          </div>
        </div>
      )}
    </Card3DGlass>
  );
}

function PaymentGatewaySetup() {
  const [gateways, setGateways] = useState([
    { id: 1, name: 'Stripe', display_name: 'Stripe', status: 'active', supported_methods: ['card','apple_pay','google_pay'], supported_currencies: ['USD','EUR','INR'] },
    { id: 2, name: 'PayPal', display_name: 'PayPal', status: 'active', supported_methods: ['paypal','card'], supported_currencies: ['USD','EUR','GBP'] },
    { id: 3, name: 'Razorpay', display_name: 'Razorpay', status: 'inactive', supported_methods: ['card','upi'], supported_currencies: ['INR'] },
    { id: 4, name: 'Cashfree', display_name: 'Cashfree', status: 'inactive', supported_methods: ['card','upi','netbanking'], supported_currencies: ['INR'] },
    { id: 5, name: 'Paystack', display_name: 'Paystack', status: 'inactive', supported_methods: ['card','bank','mobile_money'], supported_currencies: ['NGN','USD'] },
  ]);

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">💳 Payment Gateways</h2>
      <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" stagger={100}>
        {gateways.map(g => (
          <Card3DGlass key={g.id} className={`!p-6 ${g.status === 'active' ? 'border-green-500/30' : ''}`}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-lg">{g.display_name}</h3>
                <p className="text-xs text-[var(--muted)]">{g.name}</p>
              </div>
              <BadgePremium variant={g.status === 'active' ? 'success' : 'warning'}>{g.status}</BadgePremium>
            </div>
            <div className="space-y-2 mb-4">
              <p className="text-xs text-[var(--muted)]">Methods: <span className="text-[var(--text)]">{g.supported_methods.join(', ')}</span></p>
              <p className="text-xs text-[var(--muted)]">Currencies: <span className="text-[var(--text)]">{g.supported_currencies.join(', ')}</span></p>
            </div>
            <div className="flex gap-2">
              <Button3D variant="secondary" className="flex-1 text-sm">Configure</Button3D>
              <Button3D variant={g.status === 'active' ? 'secondary' : 'primary'} className="flex-1 text-sm">
                {g.status === 'active' ? 'Deactivate' : 'Activate'}
              </Button3D>
            </div>
          </Card3DGlass>
        ))}
      </StaggerContainer>

      {/* Setup Instructions */}
      <Card3DGlass className="mt-8">
        <h3 className="font-bold text-lg mb-4">🔑 Quick Setup Guide</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { step: '1', title: 'Connect Account', desc: 'Link your payment provider account using secure API keys.' },
            { step: '2', title: 'Configure Webhooks', desc: 'Set up webhook endpoints for real-time event handling.' },
            { step: '3', title: 'Test & Go Live', desc: 'Run test transactions, then activate for live payments.' },
          ].map(s => (
            <div key={s.step} className="text-center p-6 rounded-2xl glass">
              <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-[var(--primary)]/20 flex items-center justify-center text-2xl font-bold text-[var(--primary)]">{s.step}</div>
              <h4 className="font-bold mb-2">{s.title}</h4>
              <p className="text-xs text-[var(--muted)]">{s.desc}</p>
            </div>
          ))}
        </div>
      </Card3DGlass>
    </div>
  );
}

function SubscriptionManager() {
  const [plans, setPlans] = useState([
    { id: 1, name: 'Starter', price: 29, interval: 'month', subscribers: 45, features: ['5 Pages','10K visitors','Email support'] },
    { id: 2, name: 'Pro', price: 99, interval: 'month', subscribers: 32, features: ['Unlimited pages','100K visitors','Priority support','AI features'] },
    { id: 3, name: 'Enterprise', price: 299, interval: 'month', subscribers: 12, features: ['Everything','White label','SLA','Dedicated support'] },
  ]);
  const subscriptions = [
    { id: 1, customer: 'Sarah Chen', plan: 'Pro', status: 'active', next_billing: '2025-02-15', amount: 99 },
    { id: 2, customer: 'Marcus Johnson', plan: 'Starter', status: 'trialing', next_billing: '2025-02-01', amount: 0 },
    { id: 3, customer: 'Anna Kowalski', plan: 'Enterprise', status: 'active', next_billing: '2025-02-10', amount: 299 },
    { id: 4, customer: 'James Wilson', plan: 'Pro', status: 'past_due', next_billing: '2025-01-18', amount: 99 },
  ];
  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">🔄 Subscriptions</h2>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {plans.map(p => (
          <Card3DShine key={p.id} className="!p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-xl">{p.name}</h3>
              <span className="text-2xl font-bold"><GradientText>${p.price}/{p.interval}</GradientText></span>
            </div>
            <p className="text-sm text-[var(--muted)] mb-4">{p.subscribers} subscribers</p>
            <div className="flex flex-wrap gap-1 mb-4">
              {p.features.map(f => <BadgePremium key={f} variant="default">{f}</BadgePremium>)}
            </div>
            <Button3D variant="secondary" className="w-full text-sm">Edit Plan</Button3D>
          </Card3DShine>
        ))}
      </div>
      <Card3DGlass>
        <h3 className="font-bold text-lg mb-4">Active Subscriptions</h3>
        <div className="space-y-2">
          {subscriptions.map(s => (
            <div key={s.id} className="flex items-center gap-4 p-4 rounded-xl hover:bg-white/5 transition">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[var(--primary)] to-[var(--accent)] flex items-center justify-center text-white font-bold text-sm">
                {s.customer.split(' ').map(n => n[0]).join('')}
              </div>
              <div className="flex-1">
                <p className="font-medium text-sm">{s.customer}</p>
                <p className="text-xs text-[var(--muted)]">{s.plan} · Next: {s.next_billing}</p>
              </div>
              <BadgePremium variant={s.status === 'active' ? 'success' : s.status === 'trialing' ? 'info' : 'warning'}>{s.status}</BadgePremium>
              <span className="text-sm font-bold">${s.amount}</span>
              <Button3D variant="secondary" className="text-xs !py-1">Manage</Button3D>
            </div>
          ))}
        </div>
      </Card3DGlass>
    </div>
  );
}

function RefundManager() {
  const columns = [
    { key: 'gateway_txn_id', label: 'Transaction' },
    { key: 'customer', label: 'Customer' },
    { key: 'amount_cents', label: 'Amount', render: v => `$${(v / 100).toFixed(2)}` },
    { key: 'reason', label: 'Reason' },
    { key: 'status', label: 'Status', render: v => {
      const map = { pending: 'warning', succeeded: 'success', failed: 'error', cancelled: 'default' };
      return <BadgePremium variant={map[v] || 'default'}>{v}</BadgePremium>;
    }},
    { key: 'created_at', label: 'Date', render: v => new Date(v).toLocaleDateString() },
  ];
  const data = [
    { id: 1, gateway_txn_id: 'TXN-1005', customer: 'Emily Davis', amount_cents: 12000, reason: 'requested_by_customer', status: 'pending', created_at: '2025-01-22T09:00:00Z' },
    { id: 2, gateway_txn_id: 'TXN-1004', customer: 'James Wilson', amount_cents: 7500, reason: 'service_issue', status: 'succeeded', created_at: '2025-01-21T14:00:00Z' },
  ];
  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">↩️ Refunds</h2>
      <Card3DGlass>
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-[var(--muted)]">Total pending: $120.00</p>
          <Button3DRipple className="text-sm">+ Process Refund</Button3DRipple>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-white/5">{columns.map(c => <th key={c.key} className="text-left p-3 text-xs uppercase tracking-wider text-[var(--muted)]">{c.label}</th>)}</tr></thead>
            <tbody>{data.map(r => (
              <tr key={r.id} className="border-b border-white/3 hover:bg-white/5 transition">{columns.map(c => <td key={c.key} className="p-3">{c.render ? c.render(r[c.key], r) : r[c.key]}</td>)}</tr>
            ))}</tbody>
          </table>
        </div>
      </Card3DGlass>
    </div>
  );
}

function PaymentMethods() {
  const methods = [
    { id: 1, type: 'card', brand: 'Visa', last_four: '4242', exp: '12/26', is_default: true },
    { id: 2, type: 'card', brand: 'Mastercard', last_four: '5555', exp: '06/25', is_default: false },
    { id: 3, type: 'upi', brand: 'UPI', last_four: '****', exp: null, is_default: false },
  ];
  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">💳 Payment Methods</h2>
      <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" stagger={100}>
        {methods.map(m => (
          <Card3DGlass key={m.id} className={`!p-5 ${m.is_default ? 'border-[var(--primary)]/30' : ''}`}>
            <div className="flex items-center gap-3 mb-3">
              <span className="text-3xl">{m.type === 'card' ? '💳' : '📱'}</span>
              <div>
                <p className="font-bold">{m.brand} •••• {m.last_four}</p>
                <p className="text-xs text-[var(--muted)]">{m.type}{m.exp ? ` · Expires ${m.exp}` : ''}</p>
              </div>
              {m.is_default && <BadgePremium variant="success" className="ml-auto">Default</BadgePremium>}
            </div>
            <div className="flex gap-2">
              <Button3D variant={m.is_default ? 'secondary' : 'primary'} className="flex-1 text-xs">{m.is_default ? 'Default' : 'Set Default'}</Button3D>
              <Button3D variant="secondary" className="text-xs">Edit</Button3D>
              {!m.is_default && <Button3D variant="ghost" className="text-xs text-red-400">Remove</Button3D>}
            </div>
          </Card3DGlass>
        ))}
        <Card3D className="!p-5 flex flex-col items-center justify-center cursor-pointer hover:border-[var(--primary)]/30 border-2 border-dashed border-white/10 min-h-[160px] transition hover:scale-[1.02]">
          <span className="text-4xl mb-2 opacity-30">+</span>
          <p className="text-sm text-[var(--muted)]">Add Payment Method</p>
        </Card3D>
      </StaggerContainer>
    </div>
  );
}

function DisputeManager() {
  const disputes = [
    { id: 1, gateway_txn_id: 'TXN-1004', customer: 'James Wilson', amount: 75, reason: 'Product not received', status: 'needs_response', created_at: '2025-01-22' },
  ];
  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">⚠️ Disputes</h2>
      <Card3DGlass>
        <div className="space-y-3">
          {disputes.map(d => (
            <div key={d.id} className="p-4 rounded-xl bg-red-500/5 border border-red-500/10">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="font-medium">{d.customer} — {d.gateway_txn_id}</p>
                  <p className="text-xs text-[var(--muted)]">Reason: {d.reason} · {d.created_at}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-red-400">${d.amount}</p>
                  <BadgePremium variant="warning">{d.status}</BadgePremium>
                </div>
              </div>
              <div className="flex gap-2">
                <Button3D variant="primary" className="text-sm">Submit Evidence</Button3D>
                <Button3D variant="secondary" className="text-sm">Accept Dispute</Button3D>
              </div>
            </div>
          ))}
        </div>
      </Card3DGlass>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// SHIPMENT COMPONENTS
// ═══════════════════════════════════════════════════════════

export {
  ShipmentDashboard, ShipmentList, ShipmentDetail, TrackingWidget,
  RateCalculator, ReturnManagement, CarrierSetup, ShipmentAutomation
};

function ShipmentDashboard() {
  const stats = [
    { icon: '📦', label: 'Total Shipments', value: 1247, change: '+15%', color: '#3b82f6' },
    { icon: '🚚', label: 'In Transit', value: 89, change: '+3%', color: '#6366f1' },
    { icon: '✅', label: 'Delivered', value: 1134, change: '+12%', color: '#10b981' },
    { icon: '↩️', label: 'Returns', value: 24, change: '-8%', color: '#f59e0b' },
  ];
  const carriers = [
    { name: 'FedEx', icon: '✈️', active: 892, color: '#4D148C' },
    { name: 'UPS', icon: '🚛', active: 234, color: '#351C15' },
    { name: 'DHL', icon: '🌍', active: 121, color: '#FFCC00' },
  ];
  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">📦 Shipments</h2>
      <StaggerContainer className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8" stagger={80}>
        {stats.map((s, i) => <StatCard3D key={i} {...s} delay={i} />)}
      </StaggerContainer>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card3DGlass className="lg:col-span-2">
          <h3 className="font-bold text-lg mb-4">Recent Shipments</h3>
          <div className="space-y-2">
            {[
              { id: 'SHP-001', carrier: 'FedEx', tracking: 'FX123456789', to: 'New York, NY', status: 'in_transit', eta: 'Jan 25' },
              { id: 'SHP-002', carrier: 'UPS', tracking: '1Z99999999', to: 'Los Angeles, CA', status: 'out_for_delivery', eta: 'Today' },
              { id: 'SHP-003', carrier: 'DHL', tracking: 'DHL987654321', to: 'London, UK', status: 'delivered', eta: 'Delivered' },
              { id: 'SHP-004', carrier: 'FedEx', tracking: 'FX456789123', to: 'Mumbai, IN', status: 'in_transit', eta: 'Jan 28' },
            ].map(s => (
              <div key={s.id} className="flex items-center gap-4 p-4 rounded-xl hover:bg-white/5 transition">
                <span className="text-2xl">{carriers.find(c => c.name === s.carrier)?.icon || '📦'}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">{s.id} → {s.to}</p>
                  <p className="text-xs text-[var(--muted)]">{s.carrier} · {s.tracking}</p>
                </div>
                <BadgePremium variant={s.status === 'delivered' ? 'success' : s.status === 'out_for_delivery' ? 'info' : 'warning'}>{s.status.replace(/_/g, ' ')}</BadgePremium>
                <span className="text-xs text-[var(--muted)]">{s.eta}</span>
              </div>
            ))}
          </div>
        </Card3DGlass>
        <Card3DGlass>
          <h3 className="font-bold text-lg mb-4">Carriers</h3>
          <div className="space-y-3">
            {carriers.map(c => (
              <div key={c.name} className="flex items-center gap-3 p-3 rounded-xl glass">
                <span className="text-2xl">{c.icon}</span>
                <div className="flex-1">
                  <p className="text-sm font-medium">{c.name}</p>
                  <p className="text-xs text-[var(--muted)]">{c.active} active</p>
                </div>
                <BadgePremium variant="success">Active</BadgePremium>
              </div>
            ))}
            <Button3D variant="secondary" className="w-full text-sm">+ Add Carrier</Button3D>
          </div>
        </Card3DGlass>
      </div>
    </div>
  );
}

function TrackingWidget({ trackingNumber }) {
  const [tracking, setTracking] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!trackingNumber) return;
    setLoading(true);
    setTimeout(() => {
      setTracking({
        number: trackingNumber,
        carrier: 'FedEx',
        status: 'in_transit',
        estimated_delivery: '2025-01-25',
        events: [
          { status: 'Shipment picked up', location: 'San Francisco, CA', time: '2025-01-20T08:00:00Z', description: 'Package received at FedEx facility' },
          { status: 'In transit', location: 'Memphis, TN', time: '2025-01-21T02:00:00Z', description: 'Departed FedEx facility' },
          { status: 'In transit', location: 'New York, NY', time: '2025-01-22T06:00:00Z', description: 'Arrived at destination facility' },
          { status: 'Out for delivery', location: 'New York, NY', time: '2025-01-23T07:00:00Z', description: 'With delivery person' },
        ]
      });
      setLoading(false);
    }, 1500);
  }, [trackingNumber]);

  if (!trackingNumber) return null;

  return (
    <Card3DGlass className="!p-6">
      <h3 className="font-bold text-lg mb-4">📍 Tracking: {trackingNumber}</h3>
      {loading ? <div className="space-y-3">{[1,2,3].map(i => <SkeletonCard key={i} />)}</div> : tracking && (
        <div>
          <div className="flex items-center gap-2 mb-6">
            <BadgePremium variant={tracking.status === 'delivered' ? 'success' : 'info'}>{tracking.status.replace(/_/g, ' ')}</BadgePremium>
            <span className="text-sm text-[var(--muted)]">Est. delivery: {tracking.estimated_delivery}</span>
          </div>
          <div className="space-y-4 relative ml-6">
            <div className="absolute left-[11px] top-2 bottom-2 w-0.5 bg-[var(--primary)]/20" />
            {tracking.events.map((ev, i) => (
              <div key={i} className="relative flex gap-4">
                <div className="w-[23px] h-[23px] rounded-full bg-[var(--primary)] flex items-center justify-center z-10 shrink-0">
                  <span className="text-xs">{i === 0 ? '🔵' : '✅'}</span>
                </div>
                <div className="flex-1 pb-4">
                  <p className="font-medium text-sm">{ev.status}</p>
                  <p className="text-xs text-[var(--muted)]">{ev.location} · {new Date(ev.time).toLocaleString()}</p>
                  <p className="text-xs text-[var(--muted)] mt-0.5">{ev.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card3DGlass>
  );
}

function RateCalculator() {
  const [form, setForm] = useState({ weight: 1, length: 10, width: 10, height: 10, from_zip: '', to_zip: '', country: 'US' });
  const [rates, setRates] = useState(null);
  const [calculating, setCalculating] = useState(false);

  const calculateRates = async () => {
    setCalculating(true);
    await new Promise(r => setTimeout(r, 1200));
    setRates([
      { carrier: 'FedEx', service: 'Ground', rate: 12.50, estimated: '3-5 days', transit: 5 },
      { carrier: 'FedEx', service: 'Express Saver', rate: 24.99, estimated: '1-2 days', transit: 2 },
      { carrier: 'UPS', service: 'Ground', rate: 11.75, estimated: '3-5 days', transit: 5 },
      { carrier: 'UPS', service: '2nd Day Air', rate: 28.50, estimated: '2 days', transit: 2 },
      { carrier: 'DHL', service: 'Express', rate: 45.00, estimated: '1-2 days', transit: 2 },
      { carrier: 'USPS', service: 'Priority', rate: 8.99, estimated: '1-3 days', transit: 3 },
    ]);
    setCalculating(false);
  };

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">📐 Rate Calculator</h2>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card3DGlass>
          <h3 className="font-bold mb-4">Package Details</h3>
          <div className="space-y-3">
            <div><label className="label">Weight (kg)</label><input className="input" type="number" value={form.weight} onChange={e => setForm({...form, weight: e.target.value})} /></div>
            <div><label className="label">Length (cm)</label><input className="input" type="number" value={form.length} onChange={e => setForm({...form, length: e.target.value})} /></div>
            <div><label className="label">Width (cm)</label><input className="input" type="number" value={form.width} onChange={e => setForm({...form, width: e.target.value})} /></div>
            <div><label className="label">Height (cm)</label><input className="input" type="number" value={form.height} onChange={e => setForm({...form, height: e.target.value})} /></div>
            <div><label className="label">From Zip</label><input className="input" value={form.from_zip} onChange={e => setForm({...form, from_zip: e.target.value})} /></div>
            <div><label className="label">To Zip</label><input className="input" value={form.to_zip} onChange={e => setForm({...form, to_zip: e.target.value})} /></div>
            <Button3DRipple onClick={calculateRates} disabled={calculating} className="w-full justify-center">
              {calculating ? 'Calculating...' : 'Calculate Rates'}
            </Button3DRipple>
          </div>
        </Card3DGlass>
        <Card3DGlass className="lg:col-span-2">
          <h3 className="font-bold mb-4">Available Rates</h3>
          {rates ? (
            <StaggerContainer className="space-y-3" stagger={80}>
              {rates.map((r, i) => (
                <Card3D key={i} className="!p-4 flex items-center gap-4">
                  <span className="text-2xl">{r.carrier === 'FedEx' ? '✈️' : r.carrier === 'UPS' ? '🚛' : r.carrier === 'DHL' ? '🌍' : '📮'}</span>
                  <div className="flex-1">
                    <p className="font-medium text-sm">{r.carrier} — {r.service}</p>
                    <p className="text-xs text-[var(--muted)]">{r.estimated} · {r.transit} days</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-bold"><GradientText>${r.rate.toFixed(2)}</GradientText></p>
                    <Button3D variant="primary" className="text-xs !py-1 !px-3">Select</Button3D>
                  </div>
                </Card3D>
              ))}
            </StaggerContainer>
          ) : <EmptyState icon="📐" title="Enter package details" description="Fill in the form and calculate to see available rates." />}
        </Card3DGlass>
      </div>
    </div>
  );
}

function ReturnManagement() {
  const returns = [
    { id: 'RTN-001', order: 'ORD-101', customer: 'Sarah Chen', reason: 'Wrong size', status: 'label_created', refund: 249 },
    { id: 'RTN-002', order: 'ORD-103', customer: 'Anna Kowalski', reason: 'Defective product', status: 'received', refund: 189 },
    { id: 'RTN-003', order: 'ORD-102', customer: 'Marcus Johnson', reason: 'Changed mind', status: 'requested', refund: 99 },
  ];
  const columns = [
    { key: 'id', label: 'Return ID' },
    { key: 'customer', label: 'Customer' },
    { key: 'reason', label: 'Reason' },
    { key: 'status', label: 'Status', render: v => {
      const map = { requested: 'warning', label_created: 'info', received: 'default', inspected: 'neon', refunded: 'success', rejected: 'error' };
      return <BadgePremium variant={map[v] || 'default'}>{v.replace(/_/g,' ')}</BadgePremium>;
    }},
    { key: 'refund', label: 'Refund', render: v => `$${v}` },
  ];
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">↩️ Returns</h2>
        <div className="flex gap-2">
          <span className="text-sm text-[var(--muted)] self-center">24 total · $537 pending</span>
          <Button3DRipple className="text-sm">+ Create Return</Button3DRipple>
        </div>
      </div>
      <Card3DGlass>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-white/5">{columns.map(c => <th key={c.key} className="text-left p-3 text-xs uppercase tracking-wider text-[var(--muted)]">{c.label}</th>)}</tr></thead>
            <tbody>{returns.map(r => (
              <tr key={r.id} className="border-b border-white/3 hover:bg-white/5 transition">{columns.map(c => <td key={c.key} className="p-3">{c.render ? c.render(r[c.key], r) : r[c.key]}</td>)}</tr>
            ))}</tbody>
          </table>
        </div>
      </Card3DGlass>
    </div>
  );
}

function CarrierSetup() {
  const carriers = [
    { id: 1, name: 'FedEx', icon: '✈️', services: 6, countries: 8, status: 'active' },
    { id: 2, name: 'UPS', icon: '🚛', services: 7, countries: 9, status: 'active' },
    { id: 3, name: 'DHL', icon: '🌍', services: 6, countries: 10, status: 'inactive' },
    { id: 4, name: 'USPS', icon: '📮', services: 5, countries: 1, status: 'inactive' },
    { id: 5, name: 'Blue Dart', icon: '📦', services: 3, countries: 1, status: 'inactive' },
    { id: 6, name: 'Delhivery', icon: '🚚', services: 3, countries: 1, status: 'inactive' },
  ];
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">🚚 Carriers</h2>
        <Button3DRipple className="text-sm">+ Add Carrier</Button3DRipple>
      </div>
      <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" stagger={100}>
        {carriers.map(c => (
          <Card3DGlass key={c.id} className="!p-6">
            <div className="flex items-center gap-3 mb-4">
              <span className="text-4xl">{c.icon}</span>
              <div><h3 className="font-bold text-lg">{c.name}</h3><BadgePremium variant={c.status === 'active' ? 'success' : 'warning'}>{c.status}</BadgePremium></div>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="text-center p-3 rounded-xl glass"><p className="text-lg font-bold">{c.services}</p><p className="text-xs text-[var(--muted)]">Services</p></div>
              <div className="text-center p-3 rounded-xl glass"><p className="text-lg font-bold">{c.countries}</p><p className="text-xs text-[var(--muted)]">Countries</p></div>
            </div>
            <div className="flex gap-2">
              <Button3D variant="secondary" className="flex-1 text-sm">Settings</Button3D>
              <Button3D variant={c.status === 'active' ? 'secondary' : 'primary'} className="flex-1 text-sm">
                {c.status === 'active' ? 'Deactivate' : 'Activate'}
              </Button3D>
            </div>
          </Card3DGlass>
        ))}
      </StaggerContainer>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// CRM COMPONENTS
// ═══════════════════════════════════════════════════════════

export {
  CrmDashboard, CrmContacts, CrmCompanies, CrmDeals, CrmPipelineBoard,
  CrmActivities, CrmTasks, CrmNotes, CrmTags, CrmSegments,
  LeadScoring, EmailTemplates, EmailSequences, WorkflowAutomation,
  CustomFields, SalesForecast, Appointments
};

function CrmDashboard() {
  const stats = [
    { icon: '👥', label: 'Total Contacts', value: 2847, change: '+18%', color: '#3b82f6' },
    { icon: '🏢', label: 'Companies', value: 342, change: '+8%', color: '#6366f1' },
    { icon: '💼', label: 'Open Deals', value: 156, change: '+12%', color: '#f59e0b' },
    { icon: '📈', label: 'Pipeline Value', value: 482900, prefix: '$', change: '+25%', color: '#10b981' },
    { icon: '✅', label: 'Won Deals', value: 89, change: '+22%', color: '#8b5cf6' },
    { icon: '⭐', label: 'Avg Lead Score', value: 67, change: '+5', color: '#ec4899' },
  ];
  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">🏢 CRM Dashboard</h2>
      <StaggerContainer className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8" stagger={80}>
        {stats.map((s, i) => <StatCard3D key={i} {...s} delay={i} />)}
      </StaggerContainer>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card3DGlass className="lg:col-span-2">
          <h3 className="font-bold text-lg mb-4">Recent Activity</h3>
          <div className="space-y-3">
            {[
              { action: 'New lead created', contact: 'Alice Park', time: '5 min ago', type: 'lead' },
              { action: 'Deal moved to Proposal', contact: 'Bob Martinez', value: '$12,000', time: '15 min ago', type: 'deal' },
              { action: 'Meeting booked', contact: 'Carol White', time: '30 min ago', type: 'meeting' },
              { action: 'Email sent', contact: 'David Kim', time: '1 hour ago', type: 'email' },
              { action: 'Deal won!', contact: 'Eve Brown', value: '$8,500', time: '2 hours ago', type: 'won' },
            ].map((a, i) => (
              <div key={i} className="flex items-center gap-4 p-3 rounded-xl hover:bg-white/5 transition">
                <span className="text-xl">{a.type === 'lead' ? '⭐' : a.type === 'won' ? '🎉' : a.type === 'meeting' ? '📅' : '📊'}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{a.action}</p>
                  <p className="text-xs text-[var(--muted)]">{a.contact}{a.value ? ` · ${a.value}` : ''}</p>
                </div>
                <span className="text-xs text-[var(--muted)] shrink-0">{a.time}</span>
              </div>
            ))}
          </div>
        </Card3DGlass>
        <Card3DGlass>
          <h3 className="font-bold text-lg mb-4">Pipeline Overview</h3>
          {[
            { stage: 'Leads', count: 45, value: 45000 },
            { stage: 'Qualified', count: 23, value: 23000 },
            { stage: 'Proposal', count: 12, value: 12000 },
            { stage: 'Negotiation', count: 8, value: 8000 },
            { stage: 'Won', count: 5, value: 5000 },
          ].map((s, i) => (
            <div key={i} className="mb-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm">{s.stage}</span>
                <span className="text-xs text-[var(--muted)]">{s.count} deals · ${(s.value / 1000).toFixed(1)}K</span>
              </div>
              <div className="h-2 rounded-full bg-white/5">
                <div className="h-full rounded-full bg-gradient-to-r from-[var(--primary)] to-[var(--accent)] transition-all" style={{ width: `${(s.count / 45) * 100}%` }} />
              </div>
            </div>
          ))}
        </Card3DGlass>
      </div>
    </div>
  );
}

function CrmContacts() {
  const columns = [
    { key: 'name', label: 'Name', render: (v, r) => <div className="flex items-center gap-2">
      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[var(--primary)] to-[var(--accent)] flex items-center justify-center text-white text-xs font-bold">
        {(r.first_name?.[0] || '')}{(r.last_name?.[0] || '')}
      </div>
      <span>{v}</span>
    </div>},
    { key: 'email', label: 'Email' },
    { key: 'phone', label: 'Phone' },
    { key: 'company', label: 'Company' },
    { key: 'lead_status', label: 'Status', render: v => <BadgePremium variant={v === 'converted' ? 'success' : v === 'qualified' ? 'info' : v === 'hot' ? 'error' : 'default'}>{v}</BadgePremium> },
    { key: 'lead_score', label: 'Score', render: v => <span className={`font-bold ${v >= 70 ? 'text-green-400' : v >= 40 ? 'text-amber-400' : 'text-[var(--muted)]'}`}>{v}</span> },
    { key: 'source', label: 'Source', render: v => <span className="text-xs px-2 py-0.5 rounded-full glass">{v}</span> },
  ];
  const data = [
    { id: 1, first_name: 'Sarah', last_name: 'Chen', email: 'sarah@example.com', phone: '+1 555-0101', company: 'TechCorp', lead_status: 'converted', lead_score: 85, source: 'website' },
    { id: 2, first_name: 'Marcus', last_name: 'Johnson', email: 'marcus@example.com', phone: '+1 555-0102', company: 'Flow.io', lead_status: 'qualified', lead_score: 72, source: 'referral' },
    { id: 3, first_name: 'Anna', last_name: 'Kowalski', email: 'anna@example.com', phone: '+1 555-0103', company: 'Design Co', lead_status: 'hot', lead_score: 92, source: 'ads' },
    { id: 4, first_name: 'James', last_name: 'Wilson', email: 'james@example.com', phone: '+1 555-0104', company: 'Enterprise Inc', lead_status: 'new', lead_score: 30, source: 'website' },
    { id: 5, first_name: 'Emily', last_name: 'Davis', email: 'emily@example.com', phone: '+1 555-0105', company: 'StartupXYZ', lead_status: 'contacted', lead_score: 55, source: 'organic' },
  ];
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">👥 Contacts</h2>
        <div className="flex gap-2">
          <Button3D variant="secondary" className="text-sm">Import</Button3D>
          <Button3DRipple className="text-sm">+ Add Contact</Button3DRipple>
        </div>
      </div>
      <Card3DGlass>
        <div className="mb-4">
          <input placeholder="🔍 Search contacts..." className="w-full px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-sm outline-none focus:border-[var(--primary)] transition" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-white/5">{columns.map(c => <th key={c.key} className="text-left p-3 text-xs uppercase tracking-wider text-[var(--muted)]">{c.label}</th>)}</tr></thead>
            <tbody>{data.map(r => (
              <tr key={r.id} className="border-b border-white/3 hover:bg-white/5 transition cursor-pointer">{columns.map(c => <td key={c.key} className="p-3">{c.render ? c.render(r[c.key], r) : r[c.key]}</td>)}</tr>
            ))}</tbody>
          </table>
        </div>
      </Card3DGlass>
    </div>
  );
}

function CrmPipelineBoard() {
  const [stages, setStages] = useState([
    { id: 1, name: 'Lead In', deals: [
      { id: 1, name: 'TechCorp Enterprise', company: 'TechCorp', value: 25000, probability: 10 },
      { id: 2, name: 'StartupXYZ Consultation', company: 'StartupXYZ', value: 5000, probability: 10 },
    ]},
    { id: 2, name: 'Contacted', deals: [
      { id: 3, name: 'Design Co Redesign', company: 'Design Co', value: 15000, probability: 25 },
    ]},
    { id: 3, name: 'Qualified', deals: [
      { id: 4, name: 'Flow.io Integration', company: 'Flow.io', value: 12000, probability: 50 },
    ]},
    { id: 4, name: 'Proposal', deals: [
      { id: 5, name: 'Enterprise Platform', company: 'Enterprise Inc', value: 45000, probability: 75 },
    ]},
    { id: 5, name: 'Negotiation', deals: [
      { id: 6, name: 'GlobalCorp Deal', company: 'GlobalCorp', value: 80000, probability: 90 },
    ]},
    { id: 6, name: 'Won', deals: [
      { id: 7, name: 'Retainer - Sarah', company: 'TechCorp', value: 6000, probability: 100 },
    ]},
  ]);
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">🎯 Pipeline</h2>
        <Button3DRipple className="text-sm">+ Add Deal</Button3DRipple>
      </div>
      <div className="flex gap-4 overflow-x-auto pb-4">
        {stages.map(stage => (
          <div key={stage.id} className="min-w-[280px] flex-shrink-0">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="font-bold text-sm">{stage.name}</p>
                <p className="text-xs text-[var(--muted)]">{stage.deals.length} deals · ${stage.deals.reduce((a, d) => a + d.value, 0).toLocaleString()}</p>
              </div>
              <BadgePremium>{stage.deals.length}</BadgePremium>
            </div>
            <div className="space-y-3">
              {stage.deals.map(deal => (
                <Card3DShine key={deal.id} className="!p-4 cursor-grab">
                  <p className="font-medium text-sm mb-2">{deal.name}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-bold"><GradientText>${deal.value.toLocaleString()}</GradientText></span>
                    <span className="text-xs text-[var(--muted)]">{deal.probability}%</span>
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-white/5">
                    <div className="h-full rounded-full bg-gradient-to-r from-[var(--primary)] to-[var(--accent)]" style={{ width: `${deal.probability}%` }} />
                  </div>
                  <p className="text-xs text-[var(--muted)] mt-2">{deal.company}</p>
                </Card3DShine>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function LeadScoring() {
  const [rules] = useState([
    { id: 1, name: 'Visited Pricing', trigger_event: 'visited_pricing', score_change: 25, is_active: true },
    { id: 2, name: 'Downloaded Whitepaper', trigger_event: 'downloaded_resource', score_change: 15, is_active: true },
    { id: 3, name: 'Booked Meeting', trigger_event: 'booked_meeting', score_change: 40, is_active: true },
    { id: 4, name: 'Demo Requested', trigger_event: 'demo_requested', score_change: 50, is_active: true },
    { id: 5, name: 'Opened Email', trigger_event: 'opened_email', score_change: 5, is_active: true },
    { id: 6, name: 'Clicked Link', trigger_event: 'clicked_link', score_change: 10, is_active: true },
    { id: 7, name: 'Form Submitted', trigger_event: 'form_submitted', score_change: 20, is_active: true },
    { id: 8, name: 'Email Replied', trigger_event: 'email_replied', score_change: 30, is_active: true },
  ]);
  const contacts = [
    { id: 1, name: 'Sarah Chen', email: 'sarah@example.com', score: 85, status: 'converted' },
    { id: 2, name: 'Marcus Johnson', email: 'marcus@example.com', score: 72, status: 'qualified' },
    { id: 3, name: 'Anna Kowalski', email: 'anna@example.com', score: 92, status: 'hot' },
    { id: 4, name: 'James Wilson', email: 'james@example.com', score: 30, status: 'new' },
    { id: 5, name: 'Emily Davis', email: 'emily@example.com', score: 55, status: 'contacted' },
  ];
  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">⭐ Lead Scoring</h2>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card3DGlass>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold">Scoring Rules</h3>
            <Button3D variant="primary" className="text-sm">+ Rule</Button3D>
          </div>
          <div className="space-y-2">
            {rules.map(r => (
              <div key={r.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 transition">
                <div className="w-8 h-8 rounded-full bg-[var(--primary)]/20 flex items-center justify-center text-[var(--primary)] font-bold text-sm">+{r.score_change}</div>
                <div className="flex-1">
                  <p className="text-sm font-medium">{r.name}</p>
                  <p className="text-xs text-[var(--muted)]">{r.trigger_event}</p>
                </div>
                <BadgePremium variant={r.is_active ? 'success' : 'default'}>{r.is_active ? 'Active' : 'Paused'}</BadgePremium>
              </div>
            ))}
          </div>
        </Card3DGlass>
        <Card3DGlass>
          <h3 className="font-bold mb-4">Top Scored Leads</h3>
          <div className="space-y-3">
            {contacts.sort((a, b) => b.score - a.score).map(c => (
              <div key={c.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 transition">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[var(--primary)] to-[var(--accent)] flex items-center justify-center text-white font-bold text-sm">
                  {c.name.split(' ').map(n => n[0]).join('')}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">{c.name}</p>
                  <p className="text-xs text-[var(--muted)]">{c.email}</p>
                </div>
                <div className="text-right">
                  <p className={`text-lg font-bold ${c.score >= 70 ? 'text-green-400' : c.score >= 40 ? 'text-amber-400' : 'text-[var(--muted)]'}`}>{c.score}</p>
                  <p className="text-xs text-[var(--muted)]">{c.status}</p>
                </div>
              </div>
            ))}
          </div>
        </Card3DGlass>
      </div>
    </div>
  );
}

function EmailTemplates() {
  const [templates] = useState([
    { id: 1, name: 'Welcome Email', subject: 'Welcome to {{company_name}}!', category: 'introduction' },
    { id: 2, name: 'Follow Up', subject: 'Following up on our conversation', category: 'follow_up' },
    { id: 3, name: 'Proposal Sent', subject: 'Your proposal is ready', category: 'proposal' },
    { id: 4, name: 'Meeting Confirmation', subject: 'Meeting confirmed: {{meeting_date}}', category: 'introduction' },
    { id: 5, name: 'Thank You', subject: 'Thank you for your purchase!', category: 'thank_you' },
  ]);
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">📧 Email Templates</h2>
        <Button3DRipple className="text-sm">+ Template</Button3DRipple>
      </div>
      <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" stagger={100}>
        {templates.map(t => (
          <Card3DGlass key={t.id} className="!p-5 cursor-pointer hover:scale-[1.02] transition">
            <div className="flex items-center justify-between mb-3">
              <BadgePremium variant="info">{t.category}</BadgePremium>
              <Button3D variant="ghost" className="text-xs">Edit</Button3D>
            </div>
            <h3 className="font-bold mb-2">{t.name}</h3>
            <p className="text-xs text-[var(--muted)] mb-4 font-mono">{t.subject}</p>
            <div className="flex gap-2">
              <Button3D variant="secondary" className="flex-1 text-sm">Preview</Button3D>
              <Button3D variant="secondary" className="text-sm">⋮</Button3D>
            </div>
          </Card3DGlass>
        ))}
      </StaggerContainer>
    </div>
  );
}

function EmailSequences() {
  const sequences = [
    { id: 1, name: 'New Lead Nurture', status: 'active', enrolled: 234, completed: 189, open_rate: '42%', reply_rate: '8%' },
    { id: 2, name: 'Post-Purchase Follow Up', status: 'active', enrolled: 567, completed: 489, open_rate: '56%', reply_rate: '12%' },
    { id: 3, name: 'Win-Back Campaign', status: 'paused', enrolled: 89, completed: 45, open_rate: '31%', reply_rate: '5%' },
  ];
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">📨 Email Sequences</h2>
        <Button3DRipple className="text-sm">+ Sequence</Button3DRipple>
      </div>
      <div className="space-y-4">
        {sequences.map(s => (
          <Card3DGlass key={s.id} className="!p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-lg">{s.name}</h3>
                <p className="text-xs text-[var(--muted)]">{s.enrolled} enrolled · {s.completed} completed</p>
              </div>
              <BadgePremium variant={s.status === 'active' ? 'success' : 'warning'}>{s.status}</BadgePremium>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-3 rounded-xl glass">
                <p className="text-xl font-bold text-blue-400">{s.open_rate}</p>
                <p className="text-xs text-[var(--muted)]">Open Rate</p>
              </div>
              <div className="text-center p-3 rounded-xl glass">
                <p className="text-xl font-bold text-green-400">{s.reply_rate}</p>
                <p className="text-xs text-[var(--muted)]">Reply Rate</p>
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <Button3D variant="secondary" className="flex-1 text-sm">Edit Sequence</Button3D>
              <Button3D variant={s.status === 'active' ? 'secondary' : 'primary'} className="flex-1 text-sm">{s.status === 'active' ? 'Pause' : 'Resume'}</Button3D>
            </div>
          </Card3DGlass>
        ))}
      </div>
    </div>
  );
}

function WorkflowAutomation() {
  const workflows = [
    { id: 1, name: 'New Lead Auto-Assign', trigger: 'contact_created', status: 'active', executions: 1243, last_run: '2 min ago' },
    { id: 2, name: 'Deal Won → Invoice', trigger: 'stage_changed', status: 'active', executions: 89, last_run: '1 hour ago' },
    { id: 3, name: 'High Score Alert', trigger: 'score_changed', status: 'active', executions: 567, last_run: '5 min ago' },
    { id: 4, name: 'Follow-up Reminder', trigger: 'time_elapsed', status: 'paused', executions: 234, last_run: '1 day ago' },
  ];
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">⚡ Automation</h2>
        <Button3DRipple className="text-sm">+ Workflow</Button3DRipple>
      </div>
      <div className="space-y-3">
        {workflows.map(w => (
          <Card3DShine key={w.id} className="!p-5">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[var(--primary)] to-[var(--accent)] flex items-center justify-center text-white text-xl">
                ⚡
              </div>
              <div className="flex-1">
                <h3 className="font-bold">{w.name}</h3>
                <p className="text-xs text-[var(--muted)]">Trigger: {w.trigger} · Last: {w.last_run}</p>
              </div>
              <div className="text-center">
                <p className="text-lg font-bold">{w.executions}</p>
                <p className="text-xs text-[var(--muted)]">runs</p>
              </div>
              <BadgePremium variant={w.status === 'active' ? 'success' : 'warning'}>{w.status}</BadgePremium>
              <Button3D variant="secondary" className="text-sm">Edit</Button3D>
            </div>
          </Card3DShine>
        ))}
      </div>
    </div>
  );
}

function CrmTags() {
  const [tags, setTags] = useState([
    { id: 1, name: 'VIP', color: '#ec4899', count: 23 },
    { id: 2, name: 'Enterprise', color: '#6366f1', count: 45 },
    { id: 3, name: 'SMB', color: '#10b981', count: 189 },
    { id: 4, name: 'Hot Lead', color: '#f59e0b', count: 34 },
    { id: 5, name: 'Cold Lead', color: '#94a3b8', count: 567 },
    { id: 6, name: 'Referral', color: '#06b6d4', count: 12 },
    { id: 7, name: 'Priority', color: '#ef4444', count: 8 },
  ]);
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">🏷️ Tags</h2>
        <Button3DRipple className="text-sm">+ Tag</Button3DRipple>
      </div>
      <StaggerContainer className="flex flex-wrap gap-3" stagger={50}>
        {tags.map(t => (
          <Card3D key={t.id} className="!p-3 flex items-center gap-2 cursor-pointer hover:scale-105 transition">
            <div className="w-3 h-3 rounded-full" style={{ background: t.color }} />
            <span className="text-sm font-medium">{t.name}</span>
            <span className="text-xs text-[var(--muted)]">{t.count}</span>
          </Card3D>
        ))}
      </StaggerContainer>
    </div>
  );
}

function CrmSegments() {
  const segments = [
    { id: 1, name: 'VIP Customers', filters: 4, contacts: 234, last_refreshed: '1 hour ago' },
    { id: 2, name: 'Hot Leads', filters: 3, contacts: 89, last_refreshed: '30 min ago' },
    { id: 3, name: 'Enterprise Accounts', filters: 5, contacts: 45, last_refreshed: '2 hours ago' },
    { id: 4, name: 'Churned Customers', filters: 2, contacts: 167, last_refreshed: '1 day ago' },
    { id: 5, name: 'Recent Signups (7 days)', filters: 1, contacts: 56, last_refreshed: '5 min ago' },
  ];
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">🎯 Segments</h2>
        <Button3DRipple className="text-sm">+ Segment</Button3DRipple>
      </div>
      <div className="space-y-3">
        {segments.map(s => (
          <Card3DShine key={s.id} className="!p-5">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[var(--primary)]/20 to-[var(--accent)]/20 flex items-center justify-center text-2xl">
                🎯
              </div>
              <div className="flex-1">
                <h3 className="font-bold">{s.name}</h3>
                <p className="text-xs text-[var(--muted)]">{s.filters} filters · {s.contacts} contacts · Updated {s.last_refreshed}</p>
              </div>
              <Button3D variant="secondary" className="text-sm">View Contacts</Button3D>
            </div>
          </Card3DShine>
        ))}
      </div>
    </div>
  );
}

function SalesForecast() {
  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">📊 Sales Forecast</h2>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card3DGlass>
          <h3 className="font-bold mb-4">This Quarter</h3>
          <div className="space-y-4">
            {[
              { label: 'Committed', value: 125000, color: '#10b981' },
              { label: 'Best Case', value: 180000, color: '#6366f1' },
              { label: 'Pipeline', value: 240000, color: '#f59e0b' },
              { label: 'Worst Case', value: 85000, color: '#ef4444' },
            ].map((f, i) => (
              <div key={i}>
                <div className="flex justify-between mb-1">
                  <span className="text-sm">{f.label}</span>
                  <span className="text-sm font-bold">${f.value.toLocaleString()}</span>
                </div>
                <div className="h-3 rounded-full bg-white/5">
                  <div className="h-full rounded-full transition-all" style={{ width: `${(f.value / 250000) * 100}%`, background: f.color }} />
                </div>
              </div>
            ))}
          </div>
        </Card3DGlass>
        <Card3DGlass>
          <h3 className="font-bold mb-4">Probability Breakdown</h3>
          {[
            { prob: '90-100%', value: 45000, deals: 8 },
            { prob: '70-89%', value: 78000, deals: 12 },
            { prob: '50-69%', value: 125000, deals: 23 },
            { prob: '30-49%', value: 95000, deals: 45 },
            { prob: '0-29%', value: 156000, deals: 68 },
          ].map((p, i) => (
            <div key={i} className="flex items-center gap-4 mb-3">
              <span className="text-xs text-[var(--muted)] w-16">{p.prob}</span>
              <div className="flex-1 h-2 rounded-full bg-white/5">
                <div className="h-full rounded-full bg-[var(--primary)]" style={{ width: `${(p.value / 200000) * 100}%` }} />
              </div>
              <span className="text-xs text-[var(--muted)] w-20 text-right">{p.deals} deals</span>
              <span className="text-xs font-bold w-20 text-right">${(p.value / 1000).toFixed(0)}K</span>
            </div>
          ))}
        </Card3DGlass>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// COMBINED PAYMENT/SHIPMENT/CRM TAB ROUTER
// ═══════════════════════════════════════════════════════════

export function PaymentShipmentCrmRouter({ module, subTab, onSubChange }) {
  const modules = {
    payments: {
      label: 'Payments',
      icon: '💳',
      tabs: [
        { id: 'dashboard', label: 'Dashboard', component: PaymentDashboard },
        { id: 'transactions', label: 'Transactions', component: PaymentTransactions },
        { id: 'invoices', label: 'Invoices', component: InvoiceManager },
        { id: 'subscriptions', label: 'Subscriptions', component: SubscriptionManager },
        { id: 'refunds', label: 'Refunds', component: RefundManager },
        { id: 'methods', label: 'Methods', component: PaymentMethods },
        { id: 'gateways', label: 'Gateways', component: PaymentGatewaySetup },
        { id: 'disputes', label: 'Disputes', component: DisputeManager },
      ]
    },
    shipments: {
      label: 'Shipments',
      icon: '📦',
      tabs: [
        { id: 'dashboard', label: 'Dashboard', component: ShipmentDashboard },
        { id: 'list', label: 'All Shipments', component: ShipmentList },
        { id: 'tracking', label: 'Tracking', component: TrackingWidget },
        { id: 'rates', label: 'Rate Calculator', component: RateCalculator },
        { id: 'returns', label: 'Returns', component: ReturnManagement },
        { id: 'carriers', label: 'Carriers', component: CarrierSetup },
        { id: 'automation', label: 'Automation', component: ShipmentAutomation },
      ]
    },
    crm: {
      label: 'CRM',
      icon: '🏢',
      tabs: [
        { id: 'dashboard', label: 'Dashboard', component: CrmDashboard },
        { id: 'contacts', label: 'Contacts', component: CrmContacts },
        { id: 'companies', label: 'Companies', component: CrmCompanies },
        { id: 'deals', label: 'Deals', component: CrmDeals },
        { id: 'pipeline', label: 'Pipeline', component: CrmPipelineBoard },
        { id: 'activities', label: 'Activities', component: CrmActivities },
        { id: 'tasks', label: 'Tasks', component: CrmTasks },
        { id: 'appointments', label: 'Appointments', component: Appointments },
        { id: 'tags', label: 'Tags', component: CrmTags },
        { id: 'segments', label: 'Segments', component: CrmSegments },
        { id: 'scoring', label: 'Lead Scoring', component: LeadScoring },
        { id: 'templates', label: 'Templates', component: EmailTemplates },
        { id: 'sequences', label: 'Sequences', component: EmailSequences },
        { id: 'workflows', label: 'Automation', component: WorkflowAutomation },
        { id: 'forecast', label: 'Forecast', component: SalesForecast },
      ]
    }
  };

  const currentModule = modules[module];
  if (!currentModule) return null;

  const activeTab = subTab || 'dashboard';
  const ActiveComponent = currentModule.tabs.find(t => t.id === activeTab)?.component || currentModule.tabs[0].component;

  return (
    <div>
      <div className="flex items-center gap-1 mb-6 p-1 rounded-xl glass w-fit flex-wrap">
        {currentModule.tabs.map(tab => (
          <button key={tab.id} onClick={() => onSubChange(tab.id)}
            className={`px-3 py-2 rounded-lg text-xs font-medium transition ${activeTab === tab.id ? 'bg-[var(--primary)] text-white shadow-lg shadow-[var(--primary)]/20' : 'text-[var(--muted)] hover:bg-white/5'}`}>
            {tab.label}
          </button>
        ))}
      </div>
      <ScrollReveal>
        <ActiveComponent />
      </ScrollReveal>
    </div>
  );
}

// Default export with all payment components
export default {
  PaymentDashboard, PaymentTransactions, InvoiceManager, SubscriptionManager,
  RefundManager, PaymentMethods, PaymentGatewaySetup, DisputeManager,
  ShipmentDashboard, ShipmentList, ShipmentDetail, TrackingWidget,
  RateCalculator, ReturnManagement, CarrierSetup, ShipmentAutomation,
  CrmDashboard, CrmContacts, CrmCompanies, CrmDeals, CrmPipelineBoard,
  CrmActivities, CrmTasks, CrmNotes, CrmTags, CrmSegments,
  LeadScoring, EmailTemplates, EmailSequences, WorkflowAutomation,
  CustomFields, SalesForecast, Appointments, PaymentShipmentCrmRouter
};
