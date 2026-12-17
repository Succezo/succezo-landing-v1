import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

const API = process.env.NODE_ENV === 'production' ? '/api' : 'http://localhost:3001/api';
const token = () => localStorage.getItem('bookme_token');
const hdrs = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` });
const api = async (url, opts = {}) => {
  const r = await fetch(url, { ...opts, headers: { ...hdrs(), ...(opts.headers || {}) } });
  if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(e.error || 'Failed'); }
  return r.json();
};

const TABS = [
  { id: 'items', label: 'Inventory Items', icon: '📦' },
  { id: 'warehouses', label: 'Warehouses & Zones', icon: '🏭' },
  { id: 'purchase-orders', label: 'Purchase Orders', icon: '📥' },
  { id: 'transfers', label: 'Stock Transfers', icon: '🚚' },
  { id: 'adjustments', label: 'Adjustments', icon: '⚖️' },
  { id: 'stock-takes', label: 'Stock Takes', icon: '📊' },
  { id: 'suppliers', label: 'Suppliers', icon: '🏢' },
  { id: 'alerts', label: 'Alerts', icon: '⚠️' },
  { id: 'valuation', label: 'Valuation', icon: '💰' },
  { id: 'reports', label: 'Reports', icon: '📋' },
];

const CATEGORIES = ['Electronics', 'Clothing', 'Food', 'Beverages', 'Health', 'Home', 'Sports', 'Other'];
const STATUS_BADGE = ({ status }) => {
  const colors = {
    draft: 'bg-gray-100 text-gray-700', submitted: 'bg-blue-100 text-blue-700',
    approved: 'bg-indigo-100 text-indigo-700', partially_received: 'bg-yellow-100 text-yellow-700',
    received: 'bg-green-100 text-green-700', cancelled: 'bg-red-100 text-red-700',
    pending: 'bg-yellow-100 text-yellow-700', in_transit: 'bg-blue-100 text-blue-700',
    completed: 'bg-green-100 text-green-700', open: 'bg-blue-100 text-blue-700',
    low_stock: 'bg-red-100 text-red-700', expiry: 'bg-orange-100 text-orange-700',
    overstock: 'bg-yellow-100 text-yellow-700', shrinkage: 'bg-red-50 text-red-600',
    damage: 'bg-orange-50 text-orange-600', found: 'bg-green-50 text-green-600',
    count_correction: 'bg-blue-50 text-blue-600', full: 'bg-purple-100 text-purple-700',
    cycle: 'bg-teal-100 text-teal-700',
  };
  return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${colors[status] || 'bg-gray-100 text-gray-700'}`}>{status.replace(/_/g, ' ')}</span>;
};

const Modal = ({ open, onClose, title, children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b">
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
};

const FormField = ({ label, className = '', ...props }) => (
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
    <input {...props} className={`w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none ${className}`} />
  </div>
);

function generateSKU() { return 'SKU-' + Date.now().toString(36).toUpperCase(); }

export default function InventoryWarehouse() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('items');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null);
  const [detailItem, setDetailItem] = useState(null);

  // Data state
  const [inventory, setInventory] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [adjustments, setAdjustments] = useState([]);
  const [stockTakes, setStockTakes] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [valuation, setValuation] = useState([]);
  const [reports, setReports] = useState([]);

  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('');

  const fetchAll = async () => {
    setLoading(true); setError('');
    try {
      const routes = {
        items: '/inventory/items', warehouses: '/inventory/warehouses',
        'purchase-orders': '/inventory/purchase-orders', transfers: '/inventory/transfers',
        adjustments: '/inventory/adjustments', 'stock-takes': '/inventory/stock-takes',
        suppliers: '/inventory/suppliers', alerts: '/inventory/alerts',
        valuation: '/inventory/valuation', reports: '/inventory/reports',
      };
      const route = routes[tab];
      if (route) {
        const q = ['items','purchase-orders','transfers','adjustments','stock-takes','alerts','reports'].includes(tab) && search ? `?search=${encodeURIComponent(search)}` : '';
        const data = await api(`${API}${route}${q}`);
        const setters = { items: setInventory, warehouses: setWarehouses, 'purchase-orders': setPurchaseOrders, transfers: setTransfers, adjustments: setAdjustments, 'stock-takes': setStockTakes, suppliers: setSuppliers, alerts: setAlerts, valuation: setValuation, reports: setReports };
        setters[tab](Array.isArray(data) ? data : data.data || []);
      }
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  useState(() => { fetchAll(); });

  useEffect(() => { fetchAll(); }, [tab]);

  const filteredInventory = useMemo(() => {
    return inventory.filter(i => {
      const matchSearch = !search || i.name?.toLowerCase().includes(search.toLowerCase()) || i.sku?.toLowerCase().includes(search.toLowerCase());
      const matchCat = !filterCat || i.category === filterCat;
      return matchSearch && matchCat;
    });
  }, [inventory, search, filterCat]);

  const getStockBadge = (stock, reorderPoint) => {
    if (stock <= 0) return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">Out of Stock</span>;
    if (stock <= reorderPoint) return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-700">Low ({stock})</span>;
    return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">{stock}</span>;
  };

  // ============ TAB CONTENT ============

  const renderItems = () => (
    <div>
      <div className="flex flex-wrap gap-3 mb-5">
        <input type="text" placeholder="Search items..." value={search} onChange={e => setSearch(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm flex-1 min-w-[200px] focus:ring-2 focus:ring-blue-500 outline-none" />
        <select value={filterCat} onChange={e => setFilterCat(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none">
          <option value="">All Categories</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <button onClick={() => setModal('add-item')} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">+ Add Item</button>
        <button onClick={() => {/* export */}} className="border border-gray-300 px-4 py-2 rounded-lg text-sm hover:bg-gray-50">Export CSV</button>
        <button onClick={() => {/* import */}} className="border border-gray-300 px-4 py-2 rounded-lg text-sm hover:bg-gray-50">Import CSV</button>
      </div>
      <div className="bg-white rounded-xl shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50"><tr>
            <th className="text-left p-3 font-medium text-gray-600">SKU</th>
            <th className="text-left p-3 font-medium text-gray-600">Name</th>
            <th className="text-left p-3 font-medium text-gray-600">Category</th>
            <th className="text-left p-3 font-medium text-gray-600">Stock</th>
            <th className="text-left p-3 font-medium text-gray-600">Reorder</th>
            <th className="text-left p-3 font-medium text-gray-600">Status</th>
            <th className="text-left p-3 font-medium text-gray-600">Actions</th>
          </tr></thead>
          <tbody className="divide-y">
            {filteredInventory.map(item => (
              <tr key={item.id} className="hover:bg-gray-50">
                <td className="p-3 font-mono text-xs">{item.sku}</td>
                <td className="p-3 font-medium">{item.name}</td>
                <td className="p-3 text-gray-600">{item.category}</td>
                <td className="p-3">{getStockBadge(item.stock, item.reorderPoint)}</td>
                <td className="p-3 text-gray-600">{item.reorderPoint}</td>
                <td className="p-3"><StatusBadge status={item.stock <= item.reorderPoint ? 'low_stock' : 'active'} /></td>
                <td className="p-3 flex gap-2">
                  <button onClick={() => { setDetailItem(item); setModal('view-item'); }} className="text-blue-600 hover:underline text-xs">View</button>
                  <button onClick={() => setModal('edit-item')} className="text-gray-600 hover:underline text-xs">Edit</button>
                  <button onClick={() => {/* quick reorder */}} className="text-green-600 hover:underline text-xs">Reorder</button>
                </td>
              </tr>
            ))}
            {filteredInventory.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-gray-400">No items found</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderWarehouses = () => (
    <div>
      <div className="flex justify-between items-center mb-5">
        <h3 className="font-semibold text-gray-800">Warehouses & Zones</h3>
        <button onClick={() => setModal('add-warehouse')} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">+ Add Warehouse</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {warehouses.map(w => {
          const used = w.stockItems?.length || 0;
          const capacity = w.capacity || 100;
          return (
            <div key={w.id} onClick={() => setDetailItem(w)} className="bg-white rounded-xl shadow p-5 cursor-pointer hover:shadow-md transition">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h4 className="font-semibold text-gray-900">{w.name}</h4>
                  <p className="text-xs text-gray-500">{w.code} · {w.type}</p>
                </div>
                <span className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded-full">{w.location}</span>
              </div>
              <div className="mb-2">
                <div className="flex justify-between text-xs text-gray-600 mb-1">
                  <span>Capacity</span><span>{used}/{capacity} ({Math.round(used/Math.max(capacity,1)*100)}%)</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${Math.min(100, used/Math.max(capacity,1)*100)}%` }}></div>
                </div>
              </div>
              {w.zones?.length > 0 && (
                <div className="mt-3 pt-3 border-t">
                  <p className="text-xs font-medium text-gray-600 mb-2">Zones</p>
                  <div className="flex flex-wrap gap-1">
                    {w.zones.map(z => <span key={z.id} className="text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded">{z.name} ({z.type})</span>)}
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {warehouses.length === 0 && <p className="text-gray-400 col-span-full text-center py-12">No warehouses configured</p>}
      </div>
    </div>
  );

  const renderPurchaseOrders = () => (
    <div>
      <div className="flex justify-between items-center mb-5">
        <h3 className="font-semibold text-gray-800">Purchase Orders</h3>
        <button onClick={() => setModal('create-po')} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">+ Create PO</button>
      </div>
      <div className="bg-white rounded-xl shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50"><tr>
            <th className="text-left p-3 font-medium text-gray-600">PO Number</th>
            <th className="text-left p-3 font-medium text-gray-600">Supplier</th>
            <th className="text-left p-3 font-medium text-gray-600">Status</th>
            <th className="text-left p-3 font-medium text-gray-600">Date</th>
            <th className="text-left p-3 font-medium text-gray-600">Items</th>
            <th className="text-left p-3 font-medium text-gray-600">Total</th>
            <th className="text-left p-3 font-medium text-gray-600">Actions</th>
          </tr></thead>
          <tbody className="divide-y">
            {purchaseOrders.map(po => (
              <tr key={po.id} className="hover:bg-gray-50">
                <td className="p-3 font-mono font-medium">{po.poNumber}</td>
                <td className="p-3">{po.supplierName}</td>
                <td className="p-3"><StatusBadge status={po.status} /></td>
                <td className="p-3 text-gray-600">{po.createdAt?.split('T')[0]}</td>
                <td className="p-3">{po.itemCount}</td>
                <td className="p-3 font-medium">${po.total?.toFixed(2)}</td>
                <td className="p-3 flex gap-2">
                  <button onClick={() => { setDetailItem(po); setModal('view-po'); }} className="text-blue-600 hover:underline text-xs">View</button>
                  {po.status === 'draft' && <button onClick={() => {/* approve */}} className="text-green-600 hover:underline text-xs">Approve</button>}
                  {po.status === 'approved' && <button onClick={() => {/* receive */}} className="text-green-600 hover:underline text-xs">Receive</button>}
                </td>
              </tr>
            ))}
            {purchaseOrders.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-gray-400">No purchase orders found</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderTransfers = () => (
    <div>
      <div className="flex justify-between items-center mb-5">
        <h3 className="font-semibold text-gray-800">Stock Transfers</h3>
        <button onClick={() => setModal('create-transfer')} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">+ Create Transfer</button>
      </div>
      <div className="bg-white rounded-xl shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50"><tr>
            <th className="text-left p-3 font-medium text-gray-600">Transfer #</th>
            <th className="text-left p-3 font-medium text-gray-600">From</th>
            <th className="text-left p-3 font-medium text-gray-600">To</th>
            <th className="text-left p-3 font-medium text-gray-600">Status</th>
            <th className="text-left p-3 font-medium text-gray-600">Date</th>
            <th className="text-left p-3 font-medium text-gray-600">Items</th>
            <th className="text-left p-3 font-medium text-gray-600">Actions</th>
          </tr></thead>
          <tbody className="divide-y">
            {transfers.map(t => (
              <tr key={t.id} className="hover:bg-gray-50">
                <td className="p-3 font-mono">{t.transferNumber}</td>
                <td className="p-3">{t.fromWarehouse}</td>
                <td className="p-3">{t.toWarehouse}</td>
                <td className="p-3"><StatusBadge status={t.status} /></td>
                <td className="p-3 text-gray-600">{t.createdAt?.split('T')[0]}</td>
                <td className="p-3">{t.itemCount}</td>
                <td className="p-3 flex gap-2">
                  <button onClick={() => setModal('view-transfer')} className="text-blue-600 hover:underline text-xs">View</button>
                  {t.status === 'pending' && <button onClick={() => {/* ship */}} className="text-green-600 hover:underline text-xs">Ship</button>}
                  {t.status === 'in_transit' && <button onClick={() => {/* receive */}} className="text-green-600 hover:underline text-xs">Receive</button>}
                </td>
              </tr>
            ))}
            {transfers.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-gray-400">No transfers found</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderAdjustments = () => (
    <div>
      <div className="flex justify-between items-center mb-5">
        <h3 className="font-semibold text-gray-800">Stock Adjustments</h3>
        <button onClick={() => setModal('create-adjustment')} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">+ Create Adjustment</button>
      </div>
      <div className="bg-white rounded-xl shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50"><tr>
            <th className="text-left p-3 font-medium text-gray-600">Number</th>
            <th className="text-left p-3 font-medium text-gray-600">Warehouse</th>
            <th className="text-left p-3 font-medium text-gray-600">Reason</th>
            <th className="text-left p-3 font-medium text-gray-600">Status</th>
            <th className="text-left p-3 font-medium text-gray-600">Date</th>
            <th className="text-left p-3 font-medium text-gray-600">Actions</th>
          </tr></thead>
          <tbody className="divide-y">
            {adjustments.map(a => (
              <tr key={a.id} className="hover:bg-gray-50">
                <td className="p-3 font-mono">{a.adjustmentNumber}</td>
                <td className="p-3">{a.warehouse}</td>
                <td className="p-3"><StatusBadge status={a.reason} /></td>
                <td className="p-3"><StatusBadge status={a.status} /></td>
                <td className="p-3 text-gray-600">{a.createdAt?.split('T')[0]}</td>
                <td className="p-3 flex gap-2">
                  <button className="text-green-600 hover:underline text-xs">Approve</button>
                  <button className="text-red-600 hover:underline text-xs">Reject</button>
                </td>
              </tr>
            ))}
            {adjustments.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-gray-400">No adjustments found</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderStockTakes = () => (
    <div>
      <div className="flex justify-between items-center mb-5">
        <h3 className="font-semibold text-gray-800">Stock Takes</h3>
        <button onClick={() => setModal('create-stock-take')} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">+ Create Stock Take</button>
      </div>
      <div className="bg-white rounded-xl shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50"><tr>
            <th className="text-left p-3 font-medium text-gray-600">ID</th>
            <th className="text-left p-3 font-medium text-gray-600">Warehouse</th>
            <th className="text-left p-3 font-medium text-gray-600">Type</th>
            <th className="text-left p-3 font-medium text-gray-600">Status</th>
            <th className="text-left p-3 font-medium text-gray-600">Date</th>
            <th className="text-left p-3 font-medium text-gray-600">Actions</th>
          </tr></thead>
          <tbody className="divide-y">
            {stockTakes.map(st => (
              <tr key={st.id} className="hover:bg-gray-50">
                <td className="p-3 font-mono">#{st.id?.slice(-6)}</td>
                <td className="p-3">{st.warehouse}</td>
                <td className="p-3"><StatusBadge status={st.type} /></td>
                <td className="p-3"><StatusBadge status={st.status} /></td>
                <td className="p-3 text-gray-600">{st.createdAt?.split('T')[0]}</td>
                <td className="p-3">
                  <button className="text-blue-600 hover:underline text-xs">Count</button>
                </td>
              </tr>
            ))}
            {stockTakes.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-gray-400">No stock takes found</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderSuppliers = () => (
    <div>
      <div className="flex justify-between items-center mb-5">
        <h3 className="font-semibold text-gray-800">Suppliers</h3>
        <button onClick={() => setModal('add-supplier')} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">+ Add Supplier</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {suppliers.map(s => (
          <div key={s.id} className="bg-white rounded-xl shadow p-5 hover:shadow-md transition">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-semibold text-gray-900">{s.name}</h4>
              <span className="text-yellow-500 text-sm">{'★'.repeat(Math.round(s.rating || 0))}</span>
            </div>
            <p className="text-xs text-gray-500 font-mono mb-2">{s.code}</p>
            <div className="text-sm text-gray-600 space-y-1">
              <p>📧 {s.email}</p>
              <p>📞 {s.phone}</p>
              <p>💳 {s.paymentTerms}</p>
            </div>
            <div className="mt-3 pt-3 border-t flex gap-2">
              <button onClick={() => setDetailItem(s)} className="text-blue-600 hover:underline text-xs">View</button>
              <button onClick={() => setModal('edit-supplier')} className="text-gray-600 hover:underline text-xs">Edit</button>
            </div>
          </div>
        ))}
        {suppliers.length === 0 && <p className="text-gray-400 col-span-full text-center py-12">No suppliers found</p>}
      </div>
    </div>
  );

  const renderAlerts = () => (
    <div>
      <div className="flex justify-between items-center mb-5">
        <h3 className="font-semibold text-gray-800">Active Alerts</h3>
        <button onClick={() => {/* mark all resolved */}} className="text-sm text-blue-600 hover:underline">Mark All Resolved</button>
      </div>
      <div className="space-y-3">
        {alerts.map(a => {
          const severityColors = { low: 'border-blue-200 bg-blue-50', medium: 'border-yellow-200 bg-yellow-50', high: 'border-orange-200 bg-orange-50', critical: 'border-red-200 bg-red-50' };
          return (
            <div key={a.id} className={`border rounded-xl p-4 ${severityColors[a.severity] || 'border-gray-200 bg-white'}`}>
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-gray-900">{a.itemName}</span>
                    <StatusBadge status={a.type} />
                    <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-white/80">{a.severity}</span>
                  </div>
                  <p className="text-sm text-gray-600">{a.message}</p>
                </div>
                <div className="flex gap-2">
                  <button className="text-xs bg-white px-3 py-1 rounded border hover:bg-gray-50">Acknowledge</button>
                  <button className="text-xs bg-white px-3 py-1 rounded border hover:bg-gray-50">Resolve</button>
                </div>
              </div>
            </div>
          );
        })}
        {alerts.length === 0 && <p className="text-gray-400 text-center py-12">No active alerts</p>}
      </div>
    </div>
  );

  const renderValuation = () => {
    const totalItems = valuation.length || 12;
    const totalQty = 540;
    const totalValue = 45230;
    const totalCost = 38400;
    return (
      <div>
        <div className="flex justify-between items-center mb-5">
          <h3 className="font-semibold text-gray-800">Inventory Valuation</h3>
          <div className="flex gap-2">
            <select className="border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none">
              <option>weighted_average</option><option>FIFO</option><option>LIFO</option>
            </select>
            <button className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">Calculate Valuation</button>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-5">
          {[
            { label: 'Total Items', value: totalItems, icon: '📦' },
            { label: 'Total Quantity', value: totalQty.toLocaleString(), icon: '🔢' },
            { label: 'Total Value', value: `$${totalValue.toLocaleString()}`, icon: '💵' },
            { label: 'Total Cost', value: `$${totalCost.toLocaleString()}`, icon: '🏷️' },
          ].map(card => (
            <div key={card.label} className="bg-white rounded-xl shadow p-5">
              <p className="text-xs text-gray-500 mb-1">{card.label}</p>
              <p className="text-2xl font-bold text-gray-900">{card.icon} {card.value}</p>
            </div>
          ))}
        </div>
        <div className="bg-white rounded-xl shadow overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50"><tr>
              <th className="text-left p-3 font-medium text-gray-600">Date</th>
              <th className="text-left p-3 font-medium text-gray-600">Method</th>
              <th className="text-left p-3 font-medium text-gray-600">Items</th>
              <th className="text-left p-3 font-medium text-gray-600">Total Value</th>
            </tr></thead>
            <tbody className="divide-y">
              {valuation.length > 0 ? valuation.map(v => (
                <tr key={v.id} className="hover:bg-gray-50">
                  <td className="p-3">{v.createdAt?.split('T')[0]}</td>
                  <td className="p-3">{v.method}</td>
                  <td className="p-3">{v.itemCount}</td>
                  <td className="p-3 font-medium">${v.totalValue?.toFixed(2)}</td>
                </tr>
              )) : (
                <tr><td colSpan={4} className="p-8 text-center text-gray-400">No valuation snapshots yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderReports = () => (
    <div>
      <div className="flex justify-between items-center mb-5">
        <h3 className="font-semibold text-gray-800">Reports</h3>
        <div className="flex gap-2">
          <input type="date" className="border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none" />
          <span className="self-center text-gray-400">to</span>
          <input type="date" className="border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none" />
          <button className="border border-gray-300 px-4 py-2 rounded-lg text-sm hover:bg-gray-50">Download CSV</button>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {['Stock Summary', 'Stock Movements', 'Slow-Moving Items', 'ABC Analysis'].map(name => (
          <div key={name} className="bg-white rounded-xl shadow p-5 hover:shadow-md transition cursor-pointer">
            <h4 className="font-semibold text-gray-900 mb-1">{name}</h4>
            <p className="text-sm text-gray-500 mb-3">Comprehensive {name.toLowerCase()} report with filters and insights.</p>
            <div className="flex gap-2">
              <button className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700">Generate</button>
              <button className="text-xs border border-gray-300 px-3 py-1.5 rounded-lg hover:bg-gray-50">Download CSV</button>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-6 bg-white rounded-xl shadow p-5">
        <h4 className="font-semibold text-gray-900 mb-4">Recent Reports</h4>
        <table className="w-full text-sm">
          <thead className="bg-gray-50"><tr>
            <th className="text-left p-3 font-medium text-gray-600">Report</th>
            <th className="text-left p-3 font-medium text-gray-600">Date</th>
            <th className="text-left p-3 font-medium text-gray-600">Actions</th>
          </tr></thead>
          <tbody className="divide-y">
            {reports.length > 0 ? reports.map(r => (
              <tr key={r.id} className="hover:bg-gray-50">
                <td className="p-3">{r.name}</td>
                <td className="p-3 text-gray-600">{r.createdAt?.split('T')[0]}</td>
                <td className="p-3"><button className="text-blue-600 hover:underline text-xs">Download</button></td>
              </tr>
            )) : <tr><td colSpan={3} className="p-8 text-center text-gray-400">No reports generated yet</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderTab = () => {
    const map = {
      items: renderItems, warehouses: renderWarehouses, 'purchase-orders': renderPurchaseOrders,
      transfers: renderTransfers, adjustments: renderAdjustments, 'stock-takes': renderStockTakes,
      suppliers: renderSuppliers, alerts: renderAlerts, valuation: renderValuation, reports: renderReports,
    };
    const Comp = map[tab];
    return Comp ? Comp() : null;
  };

  // ============ MODALS ============

  const renderItemModal = () => (
    <Modal open={modal === 'add-item' || modal === 'edit-item'} onClose={() => setModal(null)} title={modal === 'edit-item' ? 'Edit Item' : 'Add Item'}>
      <form onSubmit={async (e) => {
        e.preventDefault(); const fd = new FormData(e.target); const data = Object.fromEntries(fd);
        try {
          if (modal === 'add-item') await api(`${API}/inventory/items`, { method: 'POST', body: JSON.stringify(data) });
          else await api(`${API}/inventory/items/${detailItem?.id}`, { method: 'PUT', body: JSON.stringify(data) });
          setModal(null); fetchAll();
        } catch (err) { alert(err.message); }
      }} className="space-y-3">
        <div className="flex gap-3">
          <FormField label="Name" name="name" required />
          <FormField label="SKU" name="sku" required defaultValue={generateSKU()} />
        </div>
        <FormField label="Barcode" name="barcode" />
        <div className="flex gap-3">
          <div className="flex-1"><label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <select name="category" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none"><option value="">Select</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
          <FormField label="Subcategory" name="subcategory" />
        </div>
        <FormField label="Brand" name="brand" />
        <div className="flex gap-3">
          <FormField label="Cost Price" name="costPrice" type="number" step="0.01" />
          <FormField label="Selling Price" name="sellingPrice" type="number" step="0.01" />
        </div>
        <div className="flex gap-3">
          <FormField label="Tax Rate (%)" name="taxRate" type="number" step="0.01" defaultValue="0" />
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
            <select name="unit" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none">
              <option value="pcs">Pieces</option><option value="kg">Kilograms</option><option value="ltr">Liters</option><option value="m">Meters</option>
            </select></div>
        </div>
        <div className="flex gap-3">
          <FormField label="Min Stock" name="minStock" type="number" />
          <FormField label="Max Stock" name="maxStock" type="number" />
          <FormField label="Reorder Point" name="reorderPoint" type="number" />
          <FormField label="Reorder Qty" name="reorderQty" type="number" />
        </div>
        <div className="flex gap-4">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="trackInventory" className="rounded" defaultChecked /> Track Inventory</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="hazardous" className="rounded" /> Hazardous</label>
          <FormField label="Shelf Life (days)" name="shelfLife" type="number" />
        </div>
        <div className="flex justify-end gap-2 pt-3">
          <button type="button" onClick={() => setModal(null)} className="border px-4 py-2 rounded-lg text-sm hover:bg-gray-50">Cancel</button>
          <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">{modal === 'edit-item' ? 'Update' : 'Create'}</button>
        </div>
      </form>
    </Modal>
  );

  const renderWarehouseModal = () => (
    <Modal open={modal === 'add-warehouse'} onClose={() => setModal(null)} title="Add Warehouse">
      <form onSubmit={async (e) => {
        e.preventDefault(); const fd = new FormData(e.target); const data = Object.fromEntries(fd);
        try { await api(`${API}/inventory/warehouses`, { method: 'POST', body: JSON.stringify(data) }); setModal(null); fetchAll(); }
        catch (err) { alert(err.message); }
      }} className="space-y-3">
        <div className="flex gap-3">
          <FormField label="Name" name="name" required />
          <FormField label="Code" name="code" required />
        </div>
        <div className="flex gap-3">
          <div className="flex-1"><label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
            <select name="type" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none">
              <option>primary</option><option>secondary</option><option>transit</option>
            </select></div>
          <FormField label="Capacity" name="capacity" type="number" />
        </div>
        <FormField label="Location" name="location" />
        <div className="flex justify-end gap-2 pt-3">
          <button type="button" onClick={() => setModal(null)} className="border px-4 py-2 rounded-lg text-sm hover:bg-gray-50">Cancel</button>
          <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">Create</button>
        </div>
      </form>
    </Modal>
  );

  const renderPOModal = () => (
    <Modal open={modal === 'create-po'} onClose={() => setModal(null)} title="Create Purchase Order">
      <form onSubmit={async (e) => {
        e.preventDefault(); const fd = new FormData(e.target); const data = Object.fromEntries(fd);
        try { await api(`${API}/inventory/purchase-orders`, { method: 'POST', body: JSON.stringify(data) }); setModal(null); fetchAll(); }
        catch (err) { alert(err.message); }
      }} className="space-y-3">
        <div className="flex gap-3">
          <div className="flex-1"><label className="block text-sm font-medium text-gray-700 mb-1">Supplier</label>
            <select name="supplierId" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none">
              <option value="">Select supplier</option>{suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select></div>
          <div className="flex-1"><label className="block text-sm font-medium text-gray-700 mb-1">Warehouse</label>
            <select name="warehouseId" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none">
              <option value="">Select warehouse</option>{warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select></div>
        </div>
        <FormField label="Expected Date" name="expectedDate" type="date" />
        <FormField label="Notes" name="notes" />
        <div className="flex justify-end gap-2 pt-3">
          <button type="button" onClick={() => setModal(null)} className="border px-4 py-2 rounded-lg text-sm hover:bg-gray-50">Cancel</button>
          <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">Create</button>
        </div>
      </form>
    </Modal>
  );

  const renderTransferModal = () => (
    <Modal open={modal === 'create-transfer'} onClose={() => setModal(null)} title="Create Stock Transfer">
      <form onSubmit={async (e) => {
        e.preventDefault(); const fd = new FormData(e.target); const data = Object.fromEntries(fd);
        try { await api(`${API}/inventory/transfers`, { method: 'POST', body: JSON.stringify(data) }); setModal(null); fetchAll(); }
        catch (err) { alert(err.message); }
      }} className="space-y-3">
        <div className="flex gap-3">
          <div className="flex-1"><label className="block text-sm font-medium text-gray-700 mb-1">From Warehouse</label>
            <select name="fromWarehouseId" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none">
              <option value="">Select</option>{warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select></div>
          <div className="flex-1"><label className="block text-sm font-medium text-gray-700 mb-1">To Warehouse</label>
            <select name="toWarehouseId" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none">
              <option value="">Select</option>{warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select></div>
        </div>
        <div><label className="block text-sm font-medium text-gray-700 mb-1">Items</label>
          <textarea name="items" rows={3} placeholder='[{"itemId":"...","quantity":10}]' className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none font-mono"></textarea></div>
        <div className="flex justify-end gap-2 pt-3">
          <button type="button" onClick={() => setModal(null)} className="border px-4 py-2 rounded-lg text-sm hover:bg-gray-50">Cancel</button>
          <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">Create</button>
        </div>
      </form>
    </Modal>
  );

  const renderAdjustmentModal = () => (
    <Modal open={modal === 'create-adjustment'} onClose={() => setModal(null)} title="Create Adjustment">
      <form onSubmit={async (e) => {
        e.preventDefault(); const fd = new FormData(e.target); const data = Object.fromEntries(fd);
        try { await api(`${API}/inventory/adjustments`, { method: 'POST', body: JSON.stringify(data) }); setModal(null); fetchAll(); }
        catch (err) { alert(err.message); }
      }} className="space-y-3">
        <div className="flex gap-3">
          <div className="flex-1"><label className="block text-sm font-medium text-gray-700 mb-1">Warehouse</label>
            <select name="warehouseId" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none">
              <option value="">Select</option>{warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Reason</label>
            <select name="reason" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none">
              <option value="shrinkage">Shrinkage</option><option value="damage">Damage</option>
              <option value="found">Found</option><option value="count_correction">Count Correction</option>
            </select></div>
        </div>
        <div><label className="block text-sm font-medium text-gray-700 mb-1">Items</label>
          <textarea name="items" rows={3} placeholder='[{"itemId":"...","quantity":5}]' className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none font-mono"></textarea></div>
        <FormField label="Notes" name="notes" />
        <div className="flex justify-end gap-2 pt-3">
          <button type="button" onClick={() => setModal(null)} className="border px-4 py-2 rounded-lg text-sm hover:bg-gray-50">Cancel</button>
          <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">Create</button>
        </div>
      </form>
    </Modal>
  );

  const renderStockTakeModal = () => (
    <Modal open={modal === 'create-stock-take'} onClose={() => setModal(null)} title="Create Stock Take">
      <form onSubmit={async (e) => {
        e.preventDefault(); const fd = new FormData(e.target); const data = Object.fromEntries(fd);
        try { await api(`${API}/inventory/stock-takes`, { method: 'POST', body: JSON.stringify(data) }); setModal(null); fetchAll(); }
        catch (err) { alert(err.message); }
      }} className="space-y-3">
        <div className="flex gap-3">
          <div className="flex-1"><label className="block text-sm font-medium text-gray-700 mb-1">Warehouse</label>
            <select name="warehouseId" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none">
              <option value="">Select</option>{warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
            <select name="type" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none">
              <option value="full">Full</option><option value="category">Category</option><option value="cycle">Cycle</option>
            </select></div>
        </div>
        <FormField label="Notes" name="notes" />
        <div className="flex justify-end gap-2 pt-3">
          <button type="button" onClick={() => setModal(null)} className="border px-4 py-2 rounded-lg text-sm hover:bg-gray-50">Cancel</button>
          <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">Create</button>
        </div>
      </form>
    </Modal>
  );

  const renderSupplierModal = () => (
    <Modal open={modal === 'add-supplier' || modal === 'edit-supplier'} onClose={() => setModal(null)} title={modal === 'edit-supplier' ? 'Edit Supplier' : 'Add Supplier'}>
      <form onSubmit={async (e) => {
        e.preventDefault(); const fd = new FormData(e.target); const data = Object.fromEntries(fd);
        try {
          if (modal === 'add-supplier') await api(`${API}/inventory/suppliers`, { method: 'POST', body: JSON.stringify(data) });
          else await api(`${API}/inventory/suppliers/${detailItem?.id}`, { method: 'PUT', body: JSON.stringify(data) });
          setModal(null); fetchAll();
        } catch (err) { alert(err.message); }
      }} className="space-y-3">
        <div className="flex gap-3">
          <FormField label="Name" name="name" required className="flex-1" />
          <FormField label="Code" name="code" required className="flex-1" />
        </div>
        <div className="flex gap-3">
          <FormField label="Email" name="email" type="email" className="flex-1" />
          <FormField label="Phone" name="phone" className="flex-1" />
        </div>
        <FormField label="Address" name="address" />
        <div className="flex gap-3">
          <div className="flex-1"><label className="block text-sm font-medium text-gray-700 mb-1">Payment Terms</label>
            <select name="paymentTerms" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none">
              <option>Net 15</option><option>Net 30</option><option>Net 60</option><option>COD</option>
            </select></div>
          <FormField label="Rating" name="rating" type="number" min="0" max="5" step="0.1" className="flex-1" />
        </div>
        <div className="flex justify-end gap-2 pt-3">
          <button type="button" onClick={() => setModal(null)} className="border px-4 py-2 rounded-lg text-sm hover:bg-gray-50">Cancel</button>
          <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">{modal === 'edit-supplier' ? 'Update' : 'Create'}</button>
        </div>
      </form>
    </Modal>
  );

  const renderViewItemModal = () => {
    if (!detailItem) return null;
    return (
      <Modal open={modal === 'view-item'} onClose={() => { setModal(null); setDetailItem(null); }} title={detailItem.name}>
        <div className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div><span className="text-gray-500">SKU:</span> <span className="font-mono">{detailItem.sku}</span></div>
            <div><span className="text-gray-500">Category:</span> {detailItem.category}</div>
            <div><span className="text-gray-500">Cost:</span> ${detailItem.costPrice}</div>
            <div><span className="text-gray-500">Price:</span> ${detailItem.sellingPrice}</div>
            <div><span className="text-gray-500">Unit:</span> {detailItem.unit}</div>
            <div><span className="text-gray-500">Reorder:</span> {detailItem.reorderPoint}</div>
          </div>
          {detailItem.stockLevels && (
            <div>
              <p className="font-medium text-gray-700 mb-2">Stock Levels</p>
              <div className="space-y-1">
                {detailItem.stockLevels.map((sl, i) => (
                  <div key={i} className="flex justify-between bg-gray-50 rounded px-3 py-2">
                    <span>{sl.warehouse}</span>
                    <span className="font-medium">{sl.quantity} {sl.unit}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="flex justify-end pt-3">
            <button onClick={() => { setModal(null); setDetailItem(null); }} className="border px-4 py-2 rounded-lg text-sm hover:bg-gray-50">Close</button>
          </div>
        </div>
      </Modal>
    );
  };

  const renderViewPOModal = () => {
    if (!detailItem) return null;
    return (
      <Modal open={modal === 'view-po'} onClose={() => { setModal(null); setDetailItem(null); }} title={`PO ${detailItem.poNumber}`}>
        <div className="space-y-4 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div><span className="text-gray-500">Supplier:</span> {detailItem.supplierName}</div>
            <div><span className="text-gray-500">Warehouse:</span> {detailItem.warehouse}</div>
            <div><span className="text-gray-500">Status:</span> <StatusBadge status={detailItem.status} /></div>
            <div><span className="text-gray-500">Total:</span> ${detailItem.total?.toFixed(2)}</div>
          </div>
          {detailItem.items && (
            <div>
              <p className="font-medium text-gray-700 mb-2">Line Items</p>
              <table className="w-full text-sm">
                <thead className="bg-gray-50"><tr>
                  <th className="text-left p-2 font-medium">Item</th>
                  <th className="text-left p-2 font-medium">Qty</th>
                  <th className="text-left p-2 font-medium">Price</th>
                  <th className="text-left p-2 font-medium">Subtotal</th>
                </tr></thead>
                <tbody className="divide-y">
                  {detailItem.items.map((li, i) => (
                    <tr key={i} className="hover:bg-gray-50">
                      <td className="p-2">{li.itemName}</td>
                      <td className="p-2">{li.quantity}</td>
                      <td className="p-2">${li.price?.toFixed(2)}</td>
                      <td className="p-2">${(li.quantity * li.price).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-3">
            <button onClick={() => { setModal(null); setDetailItem(null); }} className="border px-4 py-2 rounded-lg text-sm hover:bg-gray-50">Close</button>
          </div>
        </div>
      </Modal>
    );
  };

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-gray-900 text-white flex flex-col flex-shrink-0">
        <div className="p-5 border-b border-gray-800">
          <h1 className="text-lg font-bold">📦 Inventory & Warehouse</h1>
          <p className="text-xs text-gray-400 mt-1">Management Console</p>
        </div>
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition flex items-center gap-2 ${tab === t.id ? 'bg-blue-600 text-white' : 'text-gray-300 hover:bg-gray-800'}`}>
              <span>{t.icon}</span><span>{t.label}</span>
            </button>
          ))}
        </nav>
        <div className="p-3 border-t border-gray-800">
          <button onClick={() => navigate('/admin')} className="text-xs text-gray-400 hover:text-white flex items-center gap-1">
            ← Back to Admin
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{TABS.find(t => t.id === tab)?.label}</h2>
            <p className="text-sm text-gray-500">Manage your inventory operations</p>
          </div>
          <div className="flex gap-2">
            <button onClick={fetchAll} className="border border-gray-300 px-3 py-2 rounded-lg text-sm hover:bg-gray-50">🔄 Refresh</button>
          </div>
        </div>
        {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">{error}</div>}
        {loading ? <div className="text-center py-20 text-gray-400">Loading...</div> : renderTab()}
      </main>

      {/* Modals */}
      {renderItemModal()}
      {renderWarehouseModal()}
      {renderPOModal()}
      {renderTransferModal()}
      {renderAdjustmentModal()}
      {renderStockTakeModal()}
      {renderSupplierModal()}
      {renderViewItemModal()}
      {renderViewPOModal()}
    </div>
  );
}
