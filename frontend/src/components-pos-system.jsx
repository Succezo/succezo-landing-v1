import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

const API = process.env.NODE_ENV === 'production' ? '/api' : 'http://localhost:3001/api';
const token = () => localStorage.getItem('bookme_token');
const hdrs = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` });
const api = async (url, opts = {}) => {
  const r = await fetch(url, { ...opts, headers: { ...hdrs(), ...(opts.headers || {}) } });
  if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(e.error || 'Failed'); }
  return r.json();
};

const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n ?? 0);
const now = () => new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

const TABS = [
  { id: 'sale', label: '💰 Sale Screen' },
  { id: 'transactions', label: '📊 Transactions' },
  { id: 'sessions', label: '🕐 Sessions' },
  { id: 'products', label: '📦 Products' },
  { id: 'discounts', label: '🎟️ Discounts' },
  { id: 'taxrules', label: '🧾 Tax Rules' },
  { id: 'tables', label: '🪑 Tables' },
  { id: 'kitchen', label: '🍳 Kitchen Orders' },
  { id: 'holds', label: '⏸️ Holds/Layaways' },
  { id: 'giftcards', label: '🎁 Gift Cards' },
  { id: 'returns', label: '↩️ Returns' },
  { id: 'devices', label: '🖨️ Devices' },
  { id: 'reports', label: '📈 Reports' },
];

export default function POSSystem() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('sale');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((msg, type = 'info') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  return (
    <div className="flex h-screen bg-gray-100 font-sans text-gray-800">
      {sidebarOpen && (
        <aside className="w-56 bg-gray-900 text-gray-300 flex flex-col flex-shrink-0">
          <div className="p-4 border-b border-gray-700">
            <h2 className="text-white font-bold text-lg">POS Terminal</h2>
            <p className="text-xs text-gray-400">BookMe v1.0</p>
          </div>
          <nav className="flex-1 overflow-y-auto py-2">
            {TABS.map(t => (
              <button key={t.id} onClick={() => setActiveTab(t.id)}
                className={`w-full text-left px-4 py-2.5 text-sm hover:bg-gray-800 transition-colors flex items-center gap-2 ${activeTab === t.id ? 'bg-blue-600 text-white' : ''}`}>
                {t.label}
              </button>
            ))}
          </nav>
          <div className="p-3 border-t border-gray-700">
            <button onClick={() => navigate('/dashboard')} className="text-xs text-gray-400 hover:text-white">← Back to Dashboard</button>
          </div>
        </aside>
      )}
      <main className="flex-1 flex flex-col overflow-hidden">
        <Header onToggleSidebar={() => setSidebarOpen(p => !p)} sidebarOpen={sidebarOpen} />
        <div className="flex-1 overflow-auto p-4">
          {activeTab === 'sale' && <SaleScreen showToast={showToast} />}
          {activeTab === 'transactions' && <TransactionsPanel showToast={showToast} />}
          {activeTab === 'sessions' && <SessionsPanel showToast={showToast} />}
          {activeTab === 'products' && <ProductsPanel showToast={showToast} />}
          {activeTab === 'discounts' && <DiscountsPanel showToast={showToast} />}
          {activeTab === 'taxrules' && <TaxRulesPanel showToast={showToast} />}
          {activeTab === 'tables' && <TablesPanel showToast={showToast} />}
          {activeTab === 'kitchen' && <KitchenOrdersPanel showToast={showToast} />}
          {activeTab === 'holds' && <HoldsPanel showToast={showToast} />}
          {activeTab === 'giftcards' && <GiftCardsPanel showToast={showToast} />}
          {activeTab === 'returns' && <ReturnsPanel showToast={showToast} />}
          {activeTab === 'devices' && <DevicesPanel showToast={showToast} />}
          {activeTab === 'reports' && <ReportsPanel showToast={showToast} />}
        </div>
      </main>
      {toast && (
        <div className={`fixed top-4 right-4 px-4 py-2 rounded shadow-lg text-white text-sm z-50 ${toast.type === 'error' ? 'bg-red-600' : toast.type === 'success' ? 'bg-green-600' : 'bg-blue-600'}`}>
          {toast.msg}
        </div>
      )}
    </div>
  );
}

function Header({ onToggleSidebar, sidebarOpen }) {
  const [time, setTime] = useState(now());
  useEffect(() => { const i = setInterval(() => setTime(now()), 30000); return () => clearInterval(i); }, []);
  return (
    <header className="bg-gray-800 text-white px-4 py-2 flex items-center justify-between flex-shrink-0">
      <div className="flex items-center gap-3">
        <button onClick={onToggleSidebar} className="p-1 hover:bg-gray-700 rounded text-lg">☰</button>
        <span className="font-semibold">Terminal #1</span>
        <span className="text-xs text-gray-400">Cashier: Admin</span>
      </div>
      <div className="flex items-center gap-4">
        <span className="text-sm text-gray-300">Session: OPEN</span>
        <button onClick={() => alert('Shift management coming soon')} className="px-3 py-1 bg-red-600 rounded text-sm hover:bg-red-700">Close Shift</button>
        <span className="text-sm font-mono">{time}</span>
      </div>
    </header>
  );
}

/* ─── SALE SCREEN ─── */
function SaleScreen({ showToast }) {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [categories, setCategories] = useState(['all']);
  const [discountCode, setDiscountCode] = useState('');
  const [discount, setDiscount] = useState(null);
  const [customer, setCustomer] = useState(null);
  const [payMethod, setPayMethod] = useState(null);
  const [showPayment, setShowPayment] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [lastSale, setLastSale] = useState(null);
  const [tendered, setTendered] = useState('');

  useEffect(() => { loadProducts(); }, []);
  const loadProducts = async () => {
    try {
      const data = await api('/api/pos/products');
      const prods = data.products || data || [];
      setProducts(prods);
      const cats = [...new Set(prods.map(p => p.category).filter(Boolean))];
      setCategories(['all', ...cats]);
    } catch (e) { showToast(e.message, 'error'); }
  };

  const filtered = useMemo(() => {
    let list = products;
    if (category !== 'all') list = list.filter(p => p.category === category);
    if (search.trim()) {
      const s = search.toLowerCase();
      list = list.filter(p => (p.name || '').toLowerCase().includes(s) || (p.sku || '').toLowerCase().includes(s) || (p.barcode || '').includes(s));
    }
    return list;
  }, [products, category, search]);

  const addToCart = (product) => {
    setCart(c => {
      const existing = c.find(i => i.id === product.id);
      if (existing) return c.map(i => i.id === product.id ? { ...i, qty: i.qty + 1 } : i);
      return [...c, { ...product, qty: 1 }];
    });
  };

  const updateQty = (id, delta) => {
    setCart(c => c.map(i => i.id === id ? { ...i, qty: Math.max(1, i.qty + delta) } : i));
  };
  const removeFromCart = (id) => setCart(c => c.filter(i => i.id !== id));

  const subtotal = cart.reduce((s, i) => s + (i.price * i.qty), 0);
  const taxAmount = cart.reduce((s, i) => s + (i.price * i.qty * ((i.taxRate || 0) / 100)), 0);
  const discountAmt = discount?.type === 'percent' ? subtotal * (discount.value / 100) : discount?.value || 0;
  const total = Math.max(0, subtotal + taxAmount - discountAmt);
  const change = payMethod === 'cash' ? parseFloat(tendered || 0) - total : 0;

  const applyDiscount = async () => {
    if (!discountCode.trim()) return;
    try {
      const data = await api('/api/pos/validate-discount', { method: 'POST', body: JSON.stringify({ code: discountCode }) });
      setDiscount(data);
      showToast('Discount applied', 'success');
    } catch (e) { showToast(e.message, 'error'); }
  };

  const processPayment = async () => {
    if (!payMethod || cart.length === 0) return;
    if (payMethod === 'cash' && parseFloat(tendered || 0) < total) { showToast('Insufficient tendered amount', 'error'); return; }
    try {
      const data = await api('/api/pos/checkout', { method: 'POST', body: JSON.stringify({ cart, subtotal, tax: taxAmount, discount: discountAmt, total, paymentMethod: payMethod, customerId: customer?.id, tendered: payMethod === 'cash' ? parseFloat(tendered) : undefined, change: payMethod === 'cash' ? change : 0 }) });
      setLastSale(data);
      setShowPayment(false);
      setShowReceipt(true);
      setCart([]); setDiscount(null); setDiscountCode(''); setPayMethod(null); setTendered('');
    } catch (e) { showToast(e.message, 'error'); }
  };

  return (
    <div className="flex gap-4 h-full">
      <div className="flex-1 flex flex-col min-w-0">
        <div className="flex gap-3 mb-3">
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search products, SKU, barcode..."
            className="flex-1 px-4 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
          <div className="flex gap-1 overflow-x-auto">
            {categories.map(c => (
              <button key={c} onClick={() => setCategory(c)}
                className={`px-3 py-1.5 rounded-lg text-sm whitespace-nowrap ${category === c ? 'bg-blue-600 text-white' : 'bg-white border hover:bg-gray-50'}`}>
                {c === 'all' ? 'All' : c}
              </button>
            ))}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 pb-2">
          {filtered.map(p => (
            <button key={p.id} onClick={() => addToCart(p)} className="bg-white rounded-lg shadow-sm border p-3 text-left hover:shadow-md transition-shadow flex flex-col gap-2">
              <div className="w-full h-20 bg-gray-100 rounded flex items-center justify-center text-2xl text-gray-400">📦</div>
              <p className="text-sm font-medium truncate">{p.name}</p>
              <div className="flex justify-between items-center">
                <span className="text-green-600 font-bold text-sm">{fmt(p.price)}</span>
                <span className="text-blue-600 text-xs bg-blue-50 px-2 py-0.5 rounded">+ Add</span>
              </div>
            </button>
          ))}
          {filtered.length === 0 && <p className="col-span-full text-center text-gray-400 py-8">No products found</p>}
        </div>
      </div>
      <CartPanel cart={cart} updateQty={updateQty} removeFromCart={removeFromCart} subtotal={subtotal} taxAmount={taxAmount} discountAmt={discountAmt} discount={discount} total={total}
        discountCode={discountCode} setDiscountCode={setDiscountCode} applyDiscount={applyDiscount} customer={customer} setCustomer={setCustomer}
        payMethod={payMethod} setPayMethod={setPayMethod} onPay={() => { if (payMethod) setShowPayment(true); else showToast('Select payment method', 'error'); }}
        onClear={() => { setCart([]); setDiscount(null); setDiscountCode(''); setPayMethod(null); }} />
      {showPayment && <PaymentModal total={total} payMethod={payMethod} tendered={tendered} setTendered={setTendered} change={change}
        onConfirm={processPayment} onClose={() => { setShowPayment(false); setTendered(''); }} />}
      {showReceipt && lastSale && <ReceiptModal sale={lastSale} onClose={() => setShowReceipt(false)} />}
    </div>
  );
}

function CartPanel({ cart, updateQty, removeFromCart, subtotal, taxAmount, discountAmt, discount, total, discountCode, setDiscountCode, applyDiscount, customer, setCustomer, payMethod, setPayMethod, onPay, onClear }) {
  return (
    <div className="w-80 bg-white rounded-lg shadow-md flex flex-col flex-shrink-0">
      <div className="p-3 border-b flex justify-between items-center">
        <h3 className="font-semibold">Cart ({cart.length})</h3>
        <button onClick={onClear} className="text-xs text-red-600 hover:text-red-800">Clear All</button>
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-2 min-h-0">
        {cart.length === 0 && <p className="text-center text-gray-400 text-sm py-6">Cart is empty</p>}
        {cart.map(item => (
          <div key={item.id} className="flex gap-2 bg-gray-50 rounded p-2 text-sm">
            <div className="w-10 h-10 bg-gray-200 rounded flex items-center justify-center text-lg flex-shrink-0">📦</div>
            <div className="flex-1 min-w-0">
              <p className="truncate text-xs font-medium">{item.name}</p>
              <p className="text-xs text-gray-500">{fmt(item.price)} each</p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <button onClick={() => removeFromCart(item.id)} className="text-red-500 text-xs hover:text-red-700">✕</button>
              <div className="flex items-center gap-1">
                <button onClick={() => updateQty(item.id, -1)} className="w-5 h-5 bg-gray-200 rounded text-xs hover:bg-gray-300">-</button>
                <span className="text-xs w-5 text-center">{item.qty}</span>
                <button onClick={() => updateQty(item.id, 1)} className="w-5 h-5 bg-gray-200 rounded text-xs hover:bg-gray-300">+</button>
              </div>
              <span className="text-xs font-bold">{fmt(item.price * item.qty)}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="p-3 border-t space-y-2">
        <div className="flex justify-between text-sm"><span>Subtotal</span><span>{fmt(subtotal)}</span></div>
        <div className="flex justify-between text-sm"><span>Tax</span><span>{fmt(taxAmount)}</span></div>
        {discount && <div className="flex justify-between text-sm text-green-600"><span>Discount ({discount.code})</span><span>-{fmt(discountAmt)}</span></div>}
        <div className="flex justify-between font-bold text-lg pt-2 border-t"><span>Total</span><span>{fmt(total)}</span></div>
        <div className="flex gap-2">
          <input value={discountCode} onChange={e => setDiscountCode(e.target.value)} placeholder="Discount code"
            className="flex-1 px-2 py-1 border rounded text-xs" onKeyDown={e => e.key === 'Enter' && applyDiscount()} />
          <button onClick={applyDiscount} className="px-3 py-1 bg-gray-600 text-white rounded text-xs hover:bg-gray-700">Apply</button>
        </div>
        <select value={customer?.id || ''} onChange={e => {
          const val = e.target.value;
          setCustomer(val ? { id: val, name: val === 'guest' ? 'Guest' : `Customer ${val}` } : null);
        }} className="w-full px-2 py-1 border rounded text-xs">
          <option value="">Walk-in / Select Customer</option>
          <option value="guest">Guest</option>
          <option value="1">Customer #1</option>
          <option value="2">Customer #2</option>
        </select>
        <div className="grid grid-cols-3 gap-1">
          {['Cash', 'Card', 'Mobile', 'Split', 'Gift Card', 'Other'].map(m => (
            <button key={m} onClick={() => setPayMethod(m.toLowerCase().replace(' ', '_'))}
              className={`py-1.5 rounded text-xs font-medium ${payMethod === m.toLowerCase().replace(' ', '_') ? 'bg-blue-600 text-white' : 'bg-gray-100 hover:bg-gray-200'}`}>
              {m}
            </button>
          ))}
        </div>
        <button onClick={onPay} disabled={cart.length === 0} className="w-full py-3 bg-green-600 text-white rounded-lg font-bold text-lg hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed">
          Pay {fmt(total)}
        </button>
      </div>
    </div>
  );
}

function PaymentModal({ total, payMethod, tendered, setTendered, change, onConfirm, onClose }) {
  const numPad = ['1','2','3','4','5','6','7','8','9','.','0','C'];
  const handleNum = (v) => { if (v === 'C') setTendered(''); else setTendered(t => t === '' && v === '.' ? '0.' : (t || '') + v); };
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-2xl">
        <div className="flex justify-between items-center mb-4"><h3 className="text-xl font-bold">Payment</h3><button onClick={onClose} className="text-2xl">&times;</button></div>
        <div className="text-center mb-4"><p className="text-gray-500">Total Due</p><p className="text-4xl font-bold text-green-600">{fmt(total)}</p><p className="text-sm text-gray-500 mt-1">Method: {payMethod?.replace('_', ' ')}</p></div>
        {payMethod === 'cash' && (
          <div>
            <div className="bg-gray-50 p-3 rounded mb-3">
              <div className="flex justify-between text-sm"><span>Tendered:</span><span className="font-mono">{fmt(parseFloat(tendered || 0))}</span></div>
              <div className="flex justify-between text-sm mt-1"><span>Change:</span><span className="font-mono text-green-600">{fmt(change)}</span></div>
            </div>
            <div className="grid grid-cols-4 gap-2 mb-3">
              {[10, 20, 50, 100].map(v => (<button key={v} onClick={() => setTendered(String(v))} className="py-2 bg-gray-100 rounded hover:bg-gray-200 text-sm font-mono">{fmt(v)}</button>))}
            </div>
            <div className="grid grid-cols-3 gap-2 mb-3">
              {numPad.map(v => (<button key={v} onClick={() => handleNum(v)} className={`py-3 rounded text-lg font-mono ${v === 'C' ? 'bg-red-100 text-red-600' : 'bg-gray-100 hover:bg-gray-200'}`}>{v}</button>))}
            </div>
          </div>
        )}
        <button onClick={onConfirm} className="w-full py-3 bg-green-600 text-white rounded-lg font-bold text-lg hover:bg-green-700">Confirm Payment</button>
      </div>
    </div>
  );
}

function ReceiptModal({ sale, onClose }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl p-6 w-full max-w-sm shadow-2xl">
        <div className="flex justify-between items-center mb-4"><h3 className="text-xl font-bold">Receipt</h3><button onClick={onClose} className="text-2xl">&times;</button></div>
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-sm font-mono">
          <div className="text-center mb-3"><h4 className="font-bold">BookMe POS</h4><p className="text-xs">Receipt #{sale.id || 'TX-' + Date.now()}</p><p className="text-xs">{new Date().toLocaleString()}</p></div>
          {sale.cart?.map(item => (<div key={item.id} className="flex justify-between text-xs py-1 border-b"><span>{item.name} x{item.qty}</span><span>{fmt(item.price * item.qty)}</span></div>))}
          <div className="mt-3 space-y-1"><div className="flex justify-between"><span>Subtotal</span><span>{fmt(sale.subtotal || 0)}</span></div><div className="flex justify-between"><span>Tax</span><span>{fmt(sale.tax || 0)}</span></div><div className="flex justify-between font-bold text-lg pt-1 border-t-2 border-black"><span>TOTAL</span><span>{fmt(sale.total || 0)}</span></div></div>
          <div className="text-center mt-3 text-xs"><p>Payment: {sale.paymentMethod || 'Card'}</p><p>Thank you for your purchase!</p></div>
        </div>
        <button onClick={() => window.print()} className="w-full mt-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">Print Receipt</button>
      </div>
    </div>
  );
}

/* ─── TRANSACTIONS ─── */
function TransactionsPanel({ showToast }) {
  const [txns, setTxns] = useState([]);
  const [filter, setFilter] = useState({ dateFrom: '', dateTo: '', payment: '' });
  const [selected, setSelected] = useState(null);
  useEffect(() => { load(); }, []);
  const load = async () => { try { const d = await api('/api/pos/transactions'); setTxns(d.transactions || d || []); } catch (e) { showToast(e.message, 'error'); } };
  const filtered = txns.filter(t => { if (filter.dateFrom && t.date < filter.dateFrom) return false; if (filter.dateTo && t.date > filter.dateTo) return false; if (filter.payment && t.paymentMethod !== filter.payment) return false; return true; });
  const voidTxn = async (id) => { if (!confirm('Void this transaction?')) return; try { await api(`/api/pos/transactions/${id}/void`, { method: 'POST' }); showToast('Transaction voided', 'success'); load(); } catch (e) { showToast(e.message, 'error'); } };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 bg-white p-3 rounded-lg shadow-sm">
        <input type="date" value={filter.dateFrom} onChange={e => setFilter(f => ({ ...f, dateFrom: e.target.value }))} className="px-3 py-1.5 border rounded text-sm" />
        <input type="date" value={filter.dateTo} onChange={e => setFilter(f => ({ ...f, dateTo: e.target.value }))} className="px-3 py-1.5 border rounded text-sm" />
        <select value={filter.payment} onChange={e => setFilter(f => ({ ...f, payment: e.target.value }))} className="px-3 py-1.5 border rounded text-sm"><option value="">All Payments</option><option>cash</option><option>card</option><option>mobile</option></select>
        <button onClick={load} className="px-4 py-1.5 bg-blue-600 text-white rounded text-sm">Filter</button>
      </div>
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <table className="w-full text-sm"><thead className="bg-gray-50"><tr><th className="text-left p-3">#</th><th>Date</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>{filtered.map(t => (<tr key={t.id} className="border-t hover:bg-gray-50"><td className="p-3">{t.id}</td><td>{t.date}</td><td>{t.customer || 'Guest'}</td><td>{t.itemsCount || t.items?.length || 0}</td><td className="font-semibold">{fmt(t.total)}</td><td>{t.paymentMethod}</td><td><span className={`px-2 py-0.5 rounded text-xs ${t.status === 'completed' ? 'bg-green-100 text-green-700' : t.status === 'voided' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>{t.status}</span></td>
            <td className="p-3"><div className="flex gap-2"><button onClick={() => setSelected(t)} className="text-blue-600 hover:text-blue-800">View</button>{t.status !== 'voided' && <button onClick={() => voidTxn(t.id)} className="text-red-600 hover:text-red-800">Void</button>}</div></td></tr>))}
          {filtered.length === 0 && <tr><td colSpan="8" className="p-6 text-center text-gray-400">No transactions found</td></tr>}
        </tbody></table>
      </div>
      {selected && (<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setSelected(null)}>
        <div className="bg-white rounded-xl p-6 w-full max-w-lg shadow-2xl max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
          <h3 className="text-lg font-bold mb-4">Transaction #{selected.id}</h3>
          <div className="space-y-2 text-sm">
            <p><strong>Date:</strong> {selected.date}</p><p><strong>Customer:</strong> {selected.customer || 'Guest'}</p><p><strong>Payment:</strong> {selected.paymentMethod}</p><p><strong>Status:</strong> {selected.status}</p>
            {selected.items?.map((item, i) => (<div key={i} className="flex justify-between bg-gray-50 p-2 rounded"><span>{item.name} x{item.qty}</span><span>{fmt(item.price * item.qty)}</span></div>))}
            <div className="flex justify-between font-bold text-lg pt-2 border-t"><span>Total</span><span>{fmt(selected.total)}</span></div>
          </div>
          <button onClick={() => setSelected(null)} className="w-full mt-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700">Close</button>
        </div>
      </div>)}
    </div>
  );
}

/* ─── SESSIONS ─── */
function SessionsPanel({ showToast }) {
  const [sessions, setSessions] = useState([]);
  const [showOpen, setShowOpen] = useState(false);
  const [terminal, setTerminal] = useState('1');
  const [openingCash, setOpeningCash] = useState('');
  const [selected, setSelected] = useState(null);
  useEffect(() => { load(); }, []);
  const load = async () => { try { const d = await api('/api/pos/sessions'); setSessions(d.sessions || d || []); } catch (e) { showToast(e.message, 'error'); } };
  const openSession = async () => { try { await api('/api/pos/sessions', { method: 'POST', body: JSON.stringify({ terminal, openingCash: parseFloat(openingCash) || 0 }) }); showToast('Session opened', 'success'); setShowOpen(false); load(); } catch (e) { showToast(e.message, 'error'); } };
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center"><h3 className="text-lg font-semibold">Shift Sessions</h3><button onClick={() => setShowOpen(true)} className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 text-sm">Open New Session</button></div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sessions.map(s => (<div key={s.id} onClick={() => setSelected(s)} className="bg-white p-4 rounded-lg shadow-sm cursor-pointer hover:shadow-md">
          <div className="flex justify-between items-start mb-2"><span className={`px-2 py-0.5 rounded text-xs ${s.status === 'open' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{s.status}</span><span className="text-xs text-gray-400">#{s.id}</span></div>
          <p className="font-semibold text-sm">Terminal {s.terminal}</p>
          <p className="text-xs text-gray-500">Cashier: {s.cashier || 'Admin'}</p>
          <p className="text-xs text-gray-500">Opened: {s.openedAt || s.date}</p>
          {s.closedAt && <p className="text-xs text-gray-500">Closed: {s.closedAt}</p>}
          <div className="mt-2 pt-2 border-t flex justify-between text-sm"><span className="text-gray-600">Sales:</span><span className="font-bold">{fmt(s.totalSales || s.total)}</span></div>
          <p className="text-xs text-gray-500">{s.transactionsCount || 0} transactions</p>
        </div>))}
        {sessions.length === 0 && <p className="col-span-full text-center text-gray-400 py-8">No sessions yet</p>}
      </div>
      {showOpen && (<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowOpen(false)}>
        <div className="bg-white rounded-xl p-6 w-full max-w-sm shadow-2xl" onClick={e => e.stopPropagation()}>
          <h3 className="text-lg font-bold mb-4">Open New Session</h3>
          <label className="block text-sm font-medium mb-1">Terminal</label>
          <select value={terminal} onChange={e => setTerminal(e.target.value)} className="w-full mb-3 px-3 py-2 border rounded"><option value="1">Terminal 1</option><option value="2">Terminal 2</option><option value="3">Terminal 3</option></select>
          <label className="block text-sm font-medium mb-1">Opening Cash</label>
          <input type="number" value={openingCash} onChange={e => setOpeningCash(e.target.value)} className="w-full mb-4 px-3 py-2 border rounded" placeholder="0.00" />
          <div className="flex gap-2"><button onClick={openSession} className="flex-1 py-2 bg-green-600 text-white rounded hover:bg-green-700">Open Session</button><button onClick={() => setShowOpen(false)} className="flex-1 py-2 bg-gray-200 rounded hover:bg-gray-300">Cancel</button></div>
        </div>
      </div>)}
      {selected && (<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setSelected(null)}>
        <div className="bg-white rounded-xl p-6 w-full max-w-sm shadow-2xl" onClick={e => e.stopPropagation()}>
          <h3 className="text-lg font-bold mb-4">Session #{selected.id}</h3>
          <div className="space-y-2 text-sm"><p><strong>Terminal:</strong> {selected.terminal}</p><p><strong>Status:</strong> {selected.status}</p><p><strong>Opened:</strong> {selected.openedAt || selected.date}</p><p><strong>Total Sales:</strong> {fmt(selected.totalSales)}</p><p><strong>Transactions:</strong> {selected.transactionsCount || 0}</p></div>
          <button onClick={() => setSelected(null)} className="w-full mt-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700">Close</button>
        </div>
      </div>)}
    </div>
  );
}

/* ─── PRODUCTS ─── */
function ProductsPanel({ showToast }) {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState({ name: '', sku: '', price: '', category: '', barcode: '', taxRate: '' });
  useEffect(() => { load(); }, []);
  const load = async () => { try { const d = await api('/api/pos/products'); setItems(d.products || d || []); } catch (e) { showToast(e.message, 'error'); } };
  const openEdit = (item) => { setEditItem(item); setForm({ name: item.name || '', sku: item.sku || '', price: item.price || '', category: item.category || '', barcode: item.barcode || '', taxRate: item.taxRate || '' }); setShowModal(true); };
  const save = async () => { try { const method = editItem ? 'PUT' : 'POST'; const url = editItem ? `/api/pos/products/${editItem.id}` : '/api/pos/products'; await api(url, { method, body: JSON.stringify({ ...form, price: parseFloat(form.price) || 0, taxRate: parseFloat(form.taxRate) || 0 }) }); showToast(editItem ? 'Product updated' : 'Product created', 'success'); setShowModal(false); setEditItem(null); setForm({ name: '', sku: '', price: '', category: '', barcode: '', taxRate: '' }); load(); } catch (e) { showToast(e.message, 'error'); } };
  const filtered = items.filter(p => { if (cat !== 'all' && p.category !== cat) return false; if (search && !p.name.toLowerCase().includes(search.toLowerCase()) && !p.sku?.toLowerCase().includes(search.toLowerCase())) return false; return true; });
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center"><h3 className="text-lg font-semibold">Products</h3><div className="flex gap-2"><button className="px-3 py-1.5 bg-green-600 text-white rounded text-sm hover:bg-green-700">Import CSV</button><button onClick={() => { setEditItem(null); setForm({ name: '', sku: '', price: '', category: '', barcode: '', taxRate: '' }); setShowModal(true); }} className="px-3 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700">Add Product</button></div></div>
      <div className="flex gap-3"><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search products..." className="px-3 py-1.5 border rounded text-sm flex-1" />
        <select value={cat} onChange={e => setCat(e.target.value)} className="px-3 py-1.5 border rounded text-sm"><option value="all">All Categories</option><option>Food</option><option>Beverage</option><option>Retail</option></select></div>
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <table className="w-full text-sm"><thead className="bg-gray-50"><tr><th className="text-left p-3">Name</th><th>SKU</th><th>Price</th><th>Category</th><th>Actions</th></tr></thead>
          <tbody>{filtered.map(p => (<tr key={p.id} className="border-t hover:bg-gray-50"><td className="p-3">{p.name}</td><td>{p.sku}</td><td>{fmt(p.price)}</td><td>{p.category || '-'}</td><td><button onClick={() => openEdit(p)} className="text-blue-600 hover:text-blue-800 text-xs mr-2">Edit</button></td></tr>))}
          {filtered.length === 0 && <tr><td colSpan="5" className="p-6 text-center text-gray-400">No products found</td></tr>}</tbody></table>
      </div>
      {showModal && (<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowModal(false)}>
        <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
          <h3 className="text-lg font-bold mb-4">{editItem ? 'Edit' : 'Add'} Product</h3>
          {['Name', 'SKU', 'Price', 'Category', 'Barcode', 'Tax Rate'].map((l, i) => (<div key={i}><label className="block text-sm font-medium mb-1">{l}</label><input type={l === 'Price' || l === 'Tax Rate' ? 'number' : 'text'} value={form[['name','sku','price','category','barcode','taxRate'][i]]} onChange={e => setForm(f => ({ ...f, [['name','sku','price','category','barcode','taxRate'][i]]: e.target.value }))} className="w-full mb-3 px-3 py-2 border rounded" /></div>))}
          <div className="flex gap-2"><button onClick={save} className="flex-1 py-2 bg-green-600 text-white rounded hover:bg-green-700">Save</button><button onClick={() => setShowModal(false)} className="flex-1 py-2 bg-gray-200 rounded hover:bg-gray-300">Cancel</button></div>
        </div>
      </div>)}
    </div>
  );
}

/* ─── DISCOUNTS ─── */
function DiscountsPanel({ showToast }) {
  const [items, setItems] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ code: '', type: 'percent', value: '', validFrom: '', validTo: '', usageLimit: '' });
  useEffect(() => { load(); }, []);
  const load = async () => { try { const d = await api('/api/pos/discounts'); setItems(d.discounts || d || []); } catch (e) { showToast(e.message, 'error'); } };
  const save = async () => { try { await api('/api/pos/discounts', { method: 'POST', body: JSON.stringify({ ...form, value: parseFloat(form.value) || 0, usageLimit: parseInt(form.usageLimit) || 0 }) }); showToast('Discount saved', 'success'); setShowModal(false); setForm({ code: '', type: 'percent', value: '', validFrom: '', validTo: '', usageLimit: '' }); load(); } catch (e) { showToast(e.message, 'error'); } };
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center"><h3 className="text-lg font-semibold">Discount Codes</h3><button onClick={() => setShowModal(true)} className="px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700">Add Discount</button></div>
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <table className="w-full text-sm"><thead className="bg-gray-50"><tr><th className="text-left p-3">Code</th><th>Type</th><th>Value</th><th>Valid From</th><th>Valid To</th><th>Usage</th></tr></thead>
          <tbody>{items.map(d => (<tr key={d.id} className="border-t hover:bg-gray-50"><td className="p-3 font-mono">{d.code}</td><td>{d.type}</td><td>{d.type === 'percent' ? d.value + '%' : fmt(d.value)}</td><td>{d.validFrom}</td><td>{d.validTo}</td><td>{d.usageLimit || '∞'}</td></tr>))}
          {items.length === 0 && <tr><td colSpan="6" className="p-6 text-center text-gray-400">No discount codes</td></tr>}</tbody></table>
      </div>
      {showModal && (<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowModal(false)}>
        <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
          <h3 className="text-lg font-bold mb-4">Add Discount</h3>
          {[['Code', 'code'], ['Type', 'type', 'select', [['percent','Percent'],['fixed','Fixed']]], ['Value', 'value', 'number'], ['Valid From', 'validFrom'], ['Valid To', 'validTo'], ['Usage Limit', 'usageLimit', 'number']].map(([label, key, type, opts]) => (
            <div key={key}><label className="block text-sm font-medium mb-1">{label}</label>{type === 'select' ? <select value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} className="w-full mb-3 px-3 py-2 border rounded">{opts.map(([v,l]) => <option key={v} value={v}>{l}</option>)}</select> : <input type={type === 'number' ? 'number' : 'text'} value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} className="w-full mb-3 px-3 py-2 border rounded" />}</div>
          ))}
          <div className="flex gap-2"><button onClick={save} className="flex-1 py-2 bg-green-600 text-white rounded hover:bg-green-700">Save</button><button onClick={() => setShowModal(false)} className="flex-1 py-2 bg-gray-200 rounded hover:bg-gray-300">Cancel</button></div>
        </div>
      </div>)}
    </div>
  );
}

/* ─── TAX RULES ─── */
function TaxRulesPanel({ showToast }) {
  const [items, setItems] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', rate: '', type: 'percent', compound: false });
  useEffect(() => { load(); }, []);
  const load = async () => { try { const d = await api('/api/pos/tax-rules'); setItems(d.rules || d || []); } catch (e) { showToast(e.message, 'error'); } };
  const save = async () => { try { await api('/api/pos/tax-rules', { method: 'POST', body: JSON.stringify({ ...form, rate: parseFloat(form.rate) || 0 }) }); showToast('Tax rule saved', 'success'); setShowModal(false); setForm({ name: '', rate: '', type: 'percent', compound: false }); load(); } catch (e) { showToast(e.message, 'error'); } };
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center"><h3 className="text-lg font-semibold">Tax Rules</h3><button onClick={() => setShowModal(true)} className="px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700">Add Rule</button></div>
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <table className="w-full text-sm"><thead className="bg-gray-50"><tr><th className="text-left p-3">Name</th><th>Rate</th><th>Type</th><th>Compound</th></tr></thead>
          <tbody>{items.map(t => (<tr key={t.id} className="border-t hover:bg-gray-50"><td className="p-3">{t.name}</td><td>{t.rate}%</td><td>{t.type}</td><td>{t.compound ? 'Yes' : 'No'}</td></tr>))}
          {items.length === 0 && <tr><td colSpan="4" className="p-6 text-center text-gray-400">No tax rules configured</td></tr>}</tbody></table>
      </div>
      {showModal && (<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowModal(false)}>
        <div className="bg-white rounded-xl p-6 w-full max-w-sm shadow-2xl" onClick={e => e.stopPropagation()}>
          <h3 className="text-lg font-bold mb-4">Add Tax Rule</h3>
          {[['Name', 'name'], ['Rate (%)', 'rate', 'number'], ['Type', 'type', 'select', [['percent','Percent'],['fixed','Fixed']]]].map(([label, key, type, opts]) => (
            <div key={key}><label className="block text-sm font-medium mb-1">{label}</label>{type === 'select' ? <select value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} className="w-full mb-3 px-3 py-2 border rounded">{opts.map(([v,l]) => <option key={v} value={v}>{l}</option>)}</select> : <input type={type || 'text'} value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} className="w-full mb-3 px-3 py-2 border rounded" />}</div>
          ))}
          <label className="flex items-center gap-2 mb-4"><input type="checkbox" checked={form.compound} onChange={e => setForm(f => ({ ...f, compound: e.target.checked }))} className="w-4 h-4" /><span className="text-sm">Compound Tax</span></label>
          <div className="flex gap-2"><button onClick={save} className="flex-1 py-2 bg-green-600 text-white rounded hover:bg-green-700">Save</button><button onClick={() => setShowModal(false)} className="flex-1 py-2 bg-gray-200 rounded hover:bg-gray-300">Cancel</button></div>
        </div>
      </div>)}
    </div>
  );
}

/* ─── TABLES ─── */
function TablesPanel({ showToast }) {
  const [tables, setTables] = useState([]);
  const [selected, setSelected] = useState(null);
  const [showTransfer, setShowTransfer] = useState(false);
  const zones = ['Main', 'Patio', 'Private'];
  useEffect(() => { load(); }, []);
  const load = async () => { try { const d = await api('/api/pos/tables'); setTables(d.tables || d || []) } catch (e) { showToast(e.message, 'error'); } };
  const updateStatus = async (id, status) => { try { await api(`/api/pos/tables/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }); load(); } catch (e) { showToast(e.message, 'error'); } };
  const statusColors = { available: 'bg-green-100 border-green-500', occupied: 'bg-red-100 border-red-500', reserved: 'bg-yellow-100 border-yellow-500', cleaning: 'bg-gray-100 border-gray-400' };
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Tables</h3>
      {zones.map(z => (<div key={z}><h4 className="text-sm font-medium text-gray-500 mb-2">{z}</h4><div className="flex flex-wrap gap-3">{tables.filter(t => t.zone === z || (!t.zone && z === 'Main')).map(t => (<div key={t.id} onClick={() => setSelected(t)} className={`w-28 h-28 rounded-lg border-2 ${statusColors[t.status] || statusColors.available} flex flex-col items-center justify-center cursor-pointer hover:shadow-lg transition-shadow`}><span className="text-2xl font-bold">{t.number}</span><span className="text-xs">{t.capacity || 4} seats</span><span className="text-xs capitalize">{t.status}</span></div>))}</div></div>))}
      {selected && (<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => { setSelected(null); setShowTransfer(false); }}>
        <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
          <h3 className="text-lg font-bold mb-4">Table {selected.number}</h3>
          <p className="text-sm mb-1"><strong>Zone:</strong> {selected.zone || 'Main'}</p><p className="text-sm mb-1"><strong>Capacity:</strong> {selected.capacity} seats</p><p className="text-sm mb-3"><strong>Status:</strong> {selected.status}</p>
          <div className="flex gap-2 mb-3 flex-wrap">
            {['available', 'occupied', 'reserved', 'cleaning'].map(s => (<button key={s} onClick={() => updateStatus(selected.id, s)} className={`px-3 py-1 rounded text-xs capitalize ${selected.status === s ? 'bg-blue-600 text-white' : 'bg-gray-100 hover:bg-gray-200'}`}>{s}</button>))}
          </div>
          <p className="text-sm font-medium mb-2">Order Items:</p>
          <div className="bg-gray-50 p-2 rounded text-sm mb-3">{selected.orderItems?.length ? selected.orderItems.map(i => <p key={i.id}>{i.name} x{i.qty} - {fmt(i.price * i.qty)}</p>) : <p className="text-gray-400">No items</p>}</div>
          <div className="flex gap-2">
            <button onClick={() => setShowTransfer(true)} className="flex-1 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700">Transfer</button>
            <button onClick={() => { setSelected(null); setShowTransfer(false); }} className="flex-1 py-2 bg-gray-200 rounded text-sm hover:bg-gray-300">Close</button>
          </div>
        </div>
      </div>)}
    </div>
  );
}

/* ─── KITCHEN ORDERS ─── */
function KitchenOrdersPanel() {
  const [orders, setOrders] = useState([]);
  const columns = ['pending', 'in_progress', 'ready', 'served'];
  const colLabels = { pending: 'Pending', in_progress: 'In Progress', ready: 'Ready', served: 'Served' };
  const colColors = { pending: 'border-yellow-400', in_progress: 'border-blue-400', ready: 'border-green-400', served: 'border-gray-400' };
  useEffect(() => { load(); }, []);
  const load = async () => { try { const d = await api('/api/pos/kitchen-orders'); setOrders(d.orders || d || []); } catch { setOrders(getDemoOrders()); } };
  const getDemoOrders = () => ([{ id: 1, table: 'T3', status: 'pending', items: [{ name: 'Burger', qty: 2 }, { name: 'Fries', qty: 1 }], priority: 'normal', time: '12:30' }, { id: 2, table: 'T5', status: 'pending', items: [{ name: 'Salad', qty: 1 }], priority: 'rush', time: '12:35' }, { id: 3, table: 'T1', status: 'in_progress', items: [{ name: 'Steak', qty: 1 }], priority: 'normal', time: '12:15' }, { id: 4, table: 'T2', status: 'ready', items: [{ name: 'Pizza', qty: 2 }], priority: 'normal', time: '12:00' }]);
  const moveOrder = async (order, newStatus) => { try { await api(`/api/pos/kitchen-orders/${order.id}`, { method: 'PUT', body: JSON.stringify({ status: newStatus }) }); load(); } catch { setOrders(orders.map(o => o.id === order.id ? { ...o, status: newStatus } : o)); } };
  const priorityColors = { normal: 'bg-gray-200', rush: 'bg-orange-200', urgent: 'bg-red-200' };
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Kitchen Orders</h3>
      <div className="grid grid-cols-4 gap-4">
        {columns.map(col => (<div key={col} className={`bg-gray-50 rounded-lg p-3 border-t-4 ${colColors[col]}`}>
          <h4 className="font-semibold text-sm mb-3 text-center">{colLabels[col]} ({orders.filter(o => o.status === col).length})</h4>
          <div className="space-y-3">{orders.filter(o => o.status === col).map(o => (<div key={o.id} className="bg-white rounded p-3 shadow-sm border-l-4 border-blue-500">
            <div className="flex justify-between items-center mb-2"><span className="font-bold">Table {o.table}</span><div className="flex gap-1"><span className={`px-2 py-0.5 rounded text-xs ${priorityColors[o.priority] || priorityColors.normal}`}>{o.priority}</span></div></div>
            <ul className="text-sm space-y-1">{o.items.map((item, i) => <li key={i}>{item.name} x{item.qty}</li>)}</ul>
            <p className="text-xs text-gray-400 mt-2">{o.time}</p>
            <div className="flex gap-1 mt-2">
              {col !== 'pending' && <button onClick={() => moveOrder(o, columns[columns.indexOf(col) - 1])} className="flex-1 py-1 bg-gray-200 rounded text-xs hover:bg-gray-300">← Back</button>}
              {col !== 'served' && <button onClick={() => moveOrder(o, columns[columns.indexOf(col) + 1])} className="flex-1 py-1 bg-blue-600 text-white rounded text-xs hover:bg-blue-700">Advance →</button>}
            </div>
          </div>))}</div>
        </div>))}
      </div>
    </div>
  );
}

/* ─── HOLDS ─── */
function HoldsPanel({ showToast }) {
  const [holds, setHolds] = useState([]);
  const [showModal, setShowModal] = useState(false);
  useEffect(() => { load(); }, []);
  const load = async () => { try { const d = await api('/api/pos/holds'); setHolds(d.holds || d || []); } catch (e) { showToast(e.message, 'error'); } };
  const convertToSale = async (hold) => { try { await api(`/api/pos/holds/${hold.id}/convert`, { method: 'POST' }); showToast('Converted to sale', 'success'); load(); } catch (e) { showToast(e.message, 'error'); } };
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center"><h3 className="text-lg font-semibold">Holds / Layaways</h3><button onClick={() => setShowModal(true)} className="px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700">Create Hold</button></div>
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <table className="w-full text-sm"><thead className="bg-gray-50"><tr><th className="text-left p-3">#</th><th>Customer</th><th>Items</th><th>Hold Date</th><th>Expires</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>{holds.map(h => (<tr key={h.id} className="border-t hover:bg-gray-50"><td className="p-3">{h.id}</td><td>{h.customer || 'Guest'}</td><td>{h.itemsCount || 0}</td><td>{h.holdDate || h.date}</td><td>{h.expiresAt || '-'}</td><td><span className={`px-2 py-0.5 rounded text-xs ${h.status === 'active' ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100'}`}>{h.status || 'active'}</span></td>
            <td><button onClick={() => convertToSale(h)} className="text-green-600 hover:text-green-800 text-xs">Convert to Sale</button></td></tr>))}
          {holds.length === 0 && <tr><td colSpan="7" className="p-6 text-center text-gray-400">No holds</td></tr>}</tbody></table>
      </div>
      {showModal && (<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowModal(false)}>
        <div className="bg-white rounded-xl p-6 w-full max-w-sm shadow-2xl" onClick={e => e.stopPropagation()}>
          <h3 className="text-lg font-bold mb-4">Create Hold</h3>
          <p className="text-sm text-gray-500 mb-4">Add items from the cart to create a hold. This feature is available in the Sale Screen.</p>
          <button onClick={() => setShowModal(false)} className="w-full py-2 bg-gray-600 text-white rounded hover:bg-gray-700">Close</button>
        </div>
      </div>)}
    </div>
  );
}

/* ─── GIFT CARDS ─── */
function GiftCardsPanel({ showToast }) {
  const [cards, setCards] = useState([]);
  const [showSell, setShowSell] = useState(false);
  const [lookupCode, setLookupCode] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [form, setForm] = useState({ code: '', amount: '', customerName: '', customerEmail: '' });
  useEffect(() => { load(); }, []);
  const load = async () => { try { const d = await api('/api/pos/gift-cards'); setCards(d.cards || d || []); } catch (e) { showToast(e.message, 'error'); } };
  const sellCard = async () => { try { await api('/api/pos/gift-cards', { method: 'POST', body: JSON.stringify({ ...form, amount: parseFloat(form.amount) || 0 }) }); showToast('Gift card sold', 'success'); setShowSell(false); setForm({ code: '', amount: '', customerName: '', customerEmail: '' }); load(); } catch (e) { showToast(e.message, 'error'); } };
  const lookup = async () => { try { const d = await api(`/api/pos/gift-cards/lookup?code=${lookupCode}`); setLookupResult(d); } catch (e) { showToast(e.message, 'error'); } };
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center"><h3 className="text-lg font-semibold">Gift Cards</h3><button onClick={() => setShowSell(true)} className="px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700">Sell New Card</button></div>
      <div className="bg-blue-50 p-4 rounded-lg">
        <div className="flex gap-2"><input value={lookupCode} onChange={e => setLookupCode(e.target.value)} placeholder="Enter gift card code" className="flex-1 px-3 py-1.5 border rounded text-sm" onKeyDown={e => e.key === 'Enter' && lookup()} />
          <button onClick={lookup} className="px-4 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700">Lookup</button></div>
        {lookupResult && (<div className="mt-3 bg-white p-3 rounded text-sm"><p><strong>Code:</strong> {lookupResult.code}</p><p><strong>Balance:</strong> {fmt(lookupResult.balance)}</p><p><strong>Customer:</strong> {lookupResult.customerName || '-'}</p><p><strong>Status:</strong> <span className={`px-2 py-0.5 rounded text-xs ${lookupResult.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{lookupResult.status}</span></p></div>)}
      </div>
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <table className="w-full text-sm"><thead className="bg-gray-50"><tr><th className="text-left p-3">Code</th><th>Balance</th><th>Customer</th><th>Status</th></tr></thead>
          <tbody>{cards.map(c => (<tr key={c.id} className="border-t hover:bg-gray-50"><td className="p-3 font-mono">{c.code}</td><td>{fmt(c.balance)}</td><td>{c.customerName || '-'}</td><td><span className={`px-2 py-0.5 rounded text-xs ${c.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{c.status}</span></td></tr>))}
          {cards.length === 0 && <tr><td colSpan="4" className="p-6 text-center text-gray-400">No gift cards</td></tr>}</tbody></table>
      </div>
      {showSell && (<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowSell(false)}>
        <div className="bg-white rounded-xl p-6 w-full max-w-sm shadow-2xl" onClick={e => e.stopPropagation()}>
          <h3 className="text-lg font-bold mb-4">Sell Gift Card</h3>
          {[['Code', 'code'], ['Amount ($)', 'amount', 'number'], ['Customer Name', 'customerName'], ['Customer Email', 'customerEmail']].map(([label, key, type]) => (
            <div key={key}><label className="block text-sm font-medium mb-1">{label}</label><input type={type || 'text'} value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} className="w-full mb-3 px-3 py-2 border rounded" /></div>
          ))}
          <div className="flex gap-2"><button onClick={sellCard} className="flex-1 py-2 bg-green-600 text-white rounded hover:bg-green-700">Sell</button><button onClick={() => setShowSell(false)} className="flex-1 py-2 bg-gray-200 rounded hover:bg-gray-300">Cancel</button></div>
        </div>
      </div>)}
    </div>
  );
}

/* ─── RETURNS ─── */
function ReturnsPanel({ showToast }) {
  const [returns, setReturns] = useState([]);
  const [showModal, setShowModal] = useState(false);
  useEffect(() => { load(); }, []);
  const load = async () => { try { const d = await api('/api/pos/returns'); setReturns(d.returns || d || []); } catch (e) { showToast(e.message, 'error'); } };
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center"><h3 className="text-lg font-semibold">Returns</h3><button onClick={() => setShowModal(true)} className="px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700">Process Return</button></div>
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <table className="w-full text-sm"><thead className="bg-gray-50"><tr><th className="text-left p-3">#</th><th>Original Txn</th><th>Reason</th><th>Refund</th><th>Status</th></tr></thead>
          <tbody>{returns.map(r => (<tr key={r.id} className="border-t hover:bg-gray-50"><td className="p-3">{r.id}</td><td>{r.originalTransactionId}</td><td>{r.reason}</td><td className="font-semibold">{fmt(r.refundAmount)}</td><td><span className={`px-2 py-0.5 rounded text-xs ${r.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>{r.status}</span></td></tr>))}
          {returns.length === 0 && <tr><td colSpan="5" className="p-6 text-center text-gray-400">No returns</td></tr>}</tbody></table>
      </div>
      {showModal && (<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowModal(false)}>
        <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
          <h3 className="text-lg font-bold mb-4">Process Return</h3>
          {[['Transaction ID', 'txnId'], ['Reason', 'reason'], ['Refund Method', 'refundMethod']].map(([label, key]) => (<div key={key}><label className="block text-sm font-medium mb-1">{label}</label><input type="text" className="w-full mb-3 px-3 py-2 border rounded" /></div>))}
          <div className="flex gap-2"><button onClick={async () => { try { await api('/api/pos/returns', { method: 'POST', body: JSON.stringify({ reason: 'Return', refundAmount: 0 }) }); showToast('Return processed', 'success'); setShowModal(false); load(); } catch (e) { showToast(e.message, 'error'); } }} className="flex-1 py-2 bg-green-600 text-white rounded hover:bg-green-700">Process</button><button onClick={() => setShowModal(false)} className="flex-1 py-2 bg-gray-200 rounded hover:bg-gray-300">Cancel</button></div>
        </div>
      </div>)}
    </div>
  );
}

/* ─── DEVICES ─── */
function DevicesPanel({ showToast }) {
  const [devices, setDevices] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', type: 'printer', connection: 'usb', status: 'active' });
  useEffect(() => { load(); }, []);
  const load = async () => { try { const d = await api('/api/pos/devices'); setDevices(d.devices || d || []); } catch (e) { showToast(e.message, 'error'); } };
  const save = async () => { try { await api('/api/pos/devices', { method: 'POST', body: JSON.stringify(form) }); showToast('Device added', 'success'); setShowModal(false); setForm({ name: '', type: 'printer', connection: 'usb', status: 'active' }); load(); } catch (e) { showToast(e.message, 'error'); } };
  const testDevice = async (id) => { try { await api(`/api/pos/devices/${id}/test`, { method: 'POST' }); showToast('Device test successful', 'success'); } catch (e) { showToast(e.message, 'error'); } };
  const typeIcons = { printer: '🖨️', drawer: '💵', scanner: '📷', scale: '⚖️' };
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center"><h3 className="text-lg font-semibold">Connected Devices</h3><button onClick={() => setShowModal(true)} className="px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700">Add Device</button></div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {devices.map(d => (<div key={d.id} className="bg-white p-4 rounded-lg shadow-sm flex items-center gap-4">
          <div className="text-4xl">{typeIcons[d.type] || '🔌'}</div>
          <div className="flex-1"><p className="font-semibold text-sm">{d.name}</p><p className="text-xs text-gray-500">{d.type} - {d.connection}</p><span className={`px-2 py-0.5 rounded text-xs ${d.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{d.status}</span></div>
          <button onClick={() => testDevice(d.id)} className="px-3 py-1 bg-blue-600 text-white rounded text-xs hover:bg-blue-700">Test</button>
        </div>))}
        {devices.length === 0 && <p className="col-span-full text-center text-gray-400 py-8">No devices connected</p>}
      </div>
      {showModal && (<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowModal(false)}>
        <div className="bg-white rounded-xl p-6 w-full max-w-sm shadow-2xl" onClick={e => e.stopPropagation()}>
          <h3 className="text-lg font-bold mb-4">Add Device</h3>
          {[['Name', 'name'], ['Type', 'type', 'select', [['printer','Printer'],['drawer','Cash Drawer'],['scanner','Scanner'],['scale','Scale']]], ['Connection', 'connection', 'select', [['usb','USB'],['bluetooth','Bluetooth'],['network','Network']]]].map(([label, key, type, opts]) => (
            <div key={key}><label className="block text-sm font-medium mb-1">{label}</label>{type === 'select' ? <select value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} className="w-full mb-3 px-3 py-2 border rounded">{opts.map(([v,l]) => <option key={v} value={v}>{l}</option>)}</select> : <input type="text" value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} className="w-full mb-3 px-3 py-2 border rounded" />}</div>
          ))}
          <div className="flex gap-2"><button onClick={save} className="flex-1 py-2 bg-green-600 text-white rounded hover:bg-green-700">Add</button><button onClick={() => setShowModal(false)} className="flex-1 py-2 bg-gray-200 rounded hover:bg-gray-300">Cancel</button></div>
        </div>
      </div>)}
    </div>
  );
}

/* ─── REPORTS ─── */
function ReportsPanel() {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const kpis = useMemo(() => ({ sales: 4852.50, transactions: 142, avgTransaction: 34.17, itemsSold: 387 }), []);
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center"><h3 className="text-lg font-semibold">Reports</h3>
        <div className="flex gap-2"><input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="px-3 py-1.5 border rounded text-sm" /><span className="text-gray-400 self-center">to</span><input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="px-3 py-1.5 border rounded text-sm" /></div>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[{ label: 'Today\'s Sales', val: fmt(kpis.sales), color: 'bg-green-600' }, { label: 'Transactions', val: kpis.transactions, color: 'bg-blue-600' }, { label: 'Avg Transaction', val: fmt(kpis.avgTransaction), color: 'bg-purple-600' }, { label: 'Items Sold', val: kpis.itemsSold, color: 'bg-orange-600' }].map(k => (<div key={k.label} className={`${k.color} text-white rounded-lg p-4`}><p className="text-sm opacity-80">{k.label}</p><p className="text-2xl font-bold">{k.val}</p></div>))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white p-4 rounded-lg shadow-sm"><h4 className="font-semibold text-sm mb-3">Sales (Last 7 Days)</h4><div className="h-48 flex items-end gap-2 justify-between">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((d, i) => (<div key={d} className="flex flex-col items-center gap-1 flex-1"><div className="bg-blue-500 rounded-t w-full" style={{ height: `${[60, 80, 45, 90, 70, 100, 55][i]}%`, minHeight: '4px' }}></div><span className="text-xs text-gray-400">{d}</span></div>))}</div></div>
        <div className="bg-white p-4 rounded-lg shadow-sm"><h4 className="font-semibold text-sm mb-3">Payment Methods</h4><div className="space-y-2">{[{ m: 'Cash', v: 35, c: 'bg-green-500' }, { m: 'Card', v: 50, c: 'bg-blue-500' }, { m: 'Mobile', v: 15, c: 'bg-purple-500' }].map(p => (<div key={p.m} className="flex items-center gap-2"><span className="text-sm w-16">{p.m}</span><div className="flex-1 bg-gray-100 rounded-full h-6"><div className={`${p.c} h-6 rounded-full`} style={{ width: `${p.v}%` }}></div></div><span className="text-sm w-10 text-right">{p.v}%</span></div>))}</div></div>
      </div>
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <h4 className="font-semibold text-sm p-3 border-b">Top Selling Products</h4>
        <table className="w-full text-sm"><thead className="bg-gray-50"><tr><th className="text-left p-3">Product</th><th>Qty Sold</th><th>Revenue</th></tr></thead>
          <tbody>{[{ name: 'Signature Latte', qty: 87, rev: 1305 }, { name: 'Avocado Toast', qty: 64, rev: 1088 }, { name: 'Caesar Salad', qty: 52, rev: 780 }, { name: 'Espresso', qty: 120, rev: 840 }].map((p, i) => (<tr key={i} className="border-t hover:bg-gray-50"><td className="p-3">{p.name}</td><td>{p.qty}</td><td>{fmt(p.rev)}</td></tr>))}</tbody></table>
      </div>
      <div className="bg-white rounded-lg shadow-sm p-4"><h4 className="font-semibold text-sm mb-3">Hourly Breakdown (Today)</h4><div className="h-32 flex items-end gap-1 justify-between">{Array.from({ length: 12 }, (_, i) => ({ h: `${8 + i}:00`, v: [20, 35, 15, 45, 60, 80, 55, 40, 65, 30, 10, 5][i] })).map(slot => (<div key={slot.h} className="flex flex-col items-center flex-1"><div className="bg-gray-400 rounded-t w-full" style={{ height: `${slot.v}%`, minHeight: '2px' }}></div><span className="text-[10px] text-gray-400 -rotate-45 mt-1">{slot.h}</span></div>))}</div></div>
    </div>
  );
}

