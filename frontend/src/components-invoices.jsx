/**
 * Invoice & Receipt System — Admin UI
 */
import { useState, useEffect } from 'react';
import { api } from '../../utils/api-client';

export function InvoiceManagement({ adminId }) {
  const [invoices, setInvoices] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [templates, setTemplates] = useState([]);

  useEffect(() => { loadInvoices(); loadTemplates(); }, [filter, page]);

  function loadInvoices() {
    api.get(`/invoices?status=${filter === 'all' ? '' : filter}&page=${page}&limit=25`).then(r => { setInvoices(r.data.invoices || []); setTotal(r.data.total || 0); }).catch(() => {});
  }

  function loadTemplates() {
    api.get('/invoice-templates').then(r => setTemplates(r.data || [])).catch(() => {});
  }

  const statusColors = { draft: 'bg-gray-100 text-gray-700', sent: 'bg-blue-100 text-blue-700', paid: 'bg-green-100 text-green-700', overdue: 'bg-red-100 text-red-700', cancelled: 'bg-red-50 text-red-500' };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Invoices</h2>
          <p className="text-sm text-gray-500 mt-1">Create, send, and track invoices and payments</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">+ New Invoice</button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        {['draft', 'sent', 'paid', 'overdue'].map(status => {
          const count = invoices.filter(i => i.status === status).length;
          return (
            <button key={status} onClick={() => setFilter(status)} className={`bg-white rounded-xl border p-4 text-center transition hover:shadow ${filter === status ? 'border-blue-400 ring-2 ring-blue-100' : 'border-gray-200'}`}>
              <div className={`text-2xl font-bold capitalize ${status === 'paid' ? 'text-green-600' : status === 'overdue' ? 'text-red-600' : status === 'sent' ? 'text-blue-600' : 'text-gray-600'}`}>{count}</div>
              <div className="text-xs text-gray-500 capitalize">{status}</div>
            </button>
          );
        })}
      </div>

      {showCreate && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="font-semibold mb-4">Create Invoice</h3>
          <InvoiceForm onCreated={(id) => { setShowCreate(false); loadInvoices(); }} onCancel={() => setShowCreate(false)} />
        </div>
      )}

      {selectedInvoice && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[85vh] overflow-auto">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h3 className="font-semibold">Invoice {selectedInvoice.invoice_number}</h3>
              <div className="flex gap-2">
                <button onClick={() => { api.post(`/invoices/${selectedInvoice.id}/send`).then(() => loadInvoices()); }} className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm">Send Email</button>
                <button onClick={() => window.open(`/api/invoices/${selectedInvoice.id}/pdf`, '_blank')} className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm">View PDF</button>
                <button onClick={() => setSelectedInvoice(null)} className="text-gray-400 hover:text-gray-600">✕</button>
              </div>
            </div>
            <div className="p-6">
              <InvoiceDetail invoice={selectedInvoice} onRefresh={loadInvoices} />
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead><tr className="bg-gray-50 text-left text-gray-500"><th className="p-3">Invoice</th><th className="p-3">Client</th><th className="p-3">Total</th><th className="p-3">Paid</th><th className="p-3">Status</th><th className="p-3">Date</th><th className="p-3"></th></tr></thead>
          <tbody>
            {invoices.map(inv => (
              <tr key={inv.id} className="border-t border-gray-100 hover:bg-gray-50 cursor-pointer" onClick={() => setSelectedInvoice(inv)}>
                <td className="p-3 font-medium">{inv.invoice_number}</td>
                <td className="p-3 text-gray-600">{inv.client_name}</td>
                <td className="p-3 font-medium">${inv.total?.toFixed(2)}</td>
                <td className="p-3 text-green-600">${inv.amount_paid?.toFixed(2)}</td>
                <td className="p-3"><span className={`px-2 py-0.5 rounded text-xs ${statusColors[inv.status] || 'bg-gray-100'}`}>{inv.status}</span></td>
                <td className="p-3 text-xs text-gray-500">{new Date(inv.created_at).toLocaleDateString()}</td>
                <td className="p-3"><button onClick={(e) => { e.stopPropagation(); api.delete(`/invoices/${inv.id}`).then(() => loadInvoices()); }} className="text-xs text-red-500 hover:underline">Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {invoices.length === 0 && <p className="text-sm text-gray-400 text-center py-8">No invoices found</p>}
      </div>
    </div>
  );
}

function InvoiceForm({ onCreated, onCancel }) {
  const [form, setForm] = useState({ client_name: '', client_email: '', items_json: [{ description: 'Service', qty: 1, price: 0 }], tax_rate: 0, due_date: '', notes: '', status: 'draft' });

  function addItem() {
    setForm({ ...form, items_json: [...form.items_json, { description: '', qty: 1, price: 0 }] });
  }
  function updateItem(idx, updates) {
    const items = [...form.items_json]; items[idx] = { ...items[idx], ...updates };
    setForm({ ...form, items_json: items });
  }
  function removeItem(idx) {
    setForm({ ...form, items_json: form.items_json.filter((_, i) => i !== idx) });
  }
  const subtotal = form.items_json.reduce((sum, item) => sum + (item.qty * item.price), 0);
  const tax = subtotal * (form.tax_rate / 100);
  const total = subtotal + tax;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div><label className="text-xs text-gray-500 block mb-1">Client Name</label><input className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.client_name} onChange={e => setForm({ ...form, client_name: e.target.value })} /></div>
        <div><label className="text-xs text-gray-500 block mb-1">Client Email</label><input type="email" className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.client_email} onChange={e => setForm({ ...form, client_email: e.target.value })} /></div>
        <div><label className="text-xs text-gray-500 block mb-1">Due Date</label><input type="date" className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.due_date} onChange={e => setForm({ ...form, due_date: e.target.value })} /></div>
        <div><label className="text-xs text-gray-500 block mb-1">Tax Rate (%)</label><input type="number" className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.tax_rate} onChange={e => setForm({ ...form, tax_rate: parseFloat(e.target.value) })} /></div>
      </div>
      <div>
        <label className="text-xs text-gray-500 block mb-2">Line Items</label>
        {form.items_json.map((item, i) => (
          <div key={i} className="flex gap-2 mb-2">
            <input className="flex-1 text-sm border border-gray-200 rounded px-2 py-1" value={item.description} onChange={e => updateItem(i, { description: e.target.value })} placeholder="Description" />
            <input type="number" className="w-16 text-sm border border-gray-200 rounded px-2 py-1" value={item.qty} onChange={e => updateItem(i, { qty: parseInt(e.target.value) || 0 })} />
            <input type="number" className="w-24 text-sm border border-gray-200 rounded px-2 py-1" value={item.price} onChange={e => updateItem(i, { price: parseFloat(e.target.value) || 0 })} placeholder="Price" />
            <button onClick={() => removeItem(i)} className="text-red-400 text-sm">✕</button>
          </div>
        ))}
        <button onClick={addItem} className="text-sm text-blue-600 hover:underline">+ Add Item</button>
      </div>
      <div className="flex justify-between text-sm font-medium bg-gray-50 rounded-lg p-3">
        <span>Subtotal: ${subtotal.toFixed(2)}</span><span>Tax ({form.tax_rate}%): ${tax.toFixed(2)}</span><span>Total: ${total.toFixed(2)}</span>
      </div>
      <textarea className="w-full text-sm border border-gray-200 rounded-lg p-3" rows="2" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Notes..." />
      <div className="flex gap-2 justify-end">
        <button onClick={onCancel} className="px-4 py-2 text-sm border border-gray-300 rounded-lg">Cancel</button>
        <button onClick={() => { if (!form.client_name.trim() || !form.client_email.trim()) return; api.post('/invoices', { ...form, subtotal, tax_amount: tax, total }).then(r => { onCreated(r.data.id); loadInvoices(); }); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">Create Invoice</button>
      </div>
    </div>
  );
}

function InvoiceDetail({ invoice, onRefresh }) {
  const [payments, setPayments] = useState([]);
  const [payForm, setPayForm] = useState({ amount: 0, method: 'manual', notes: '' });

  useEffect(() => { api.get(`/invoices/${invoice.id}`).then(r => setPayments(r.data.payments || [])).catch(() => {}); }, [invoice.id]);

  const items = JSON.parse(invoice.items_json || '[]');
  const balance = invoice.total - invoice.amount_paid;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div><h2 className="text-xl font-bold">{invoice.invoice_number}</h2><p className="text-sm text-gray-500">{invoice.client_name} · {invoice.client_email}</p></div>
        <span className={`px-3 py-1 rounded-lg text-sm font-medium capitalize ${invoice.status === 'paid' ? 'bg-green-100 text-green-700' : invoice.status === 'overdue' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>{invoice.status}</span>
      </div>

      <div className="border border-gray-200 rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead><tr className="bg-gray-50"><th className="p-3 text-left">Description</th><th className="p-3 text-center">Qty</th><th className="p-3 text-right">Price</th><th className="p-3 text-right">Amount</th></tr></thead>
          <tbody>
            {items.map((item, i) => (
              <tr key={i} className="border-t border-gray-100">
                <td className="p-3">{item.description}</td>
                <td className="p-3 text-center">{item.qty}</td>
                <td className="p-3 text-right">${item.price?.toFixed(2)}</td>
                <td className="p-3 text-right">${(item.qty * item.price)?.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="text-right space-y-1 text-sm">
        <p>Subtotal: ${invoice.subtotal?.toFixed(2)}</p>
        {invoice.tax_rate > 0 && <p>Tax ({invoice.tax_rate}%): ${invoice.tax_amount?.toFixed(2)}</p>}
        <p className="text-lg font-bold">Total: ${invoice.total?.toFixed(2)}</p>
        <p className="text-green-600">Paid: ${invoice.amount_paid?.toFixed(2)}</p>
        <p className={`font-medium ${balance > 0 ? 'text-red-600' : 'text-green-600'}`}>Balance: ${balance.toFixed(2)}</p>
      </div>

      {balance > 0 && (
        <div className="bg-gray-50 rounded-lg p-4">
          <h4 className="font-medium text-sm mb-3">Record Payment</h4>
          <div className="flex gap-3">
            <input type="number" className="flex-1 text-sm border border-gray-200 rounded-lg px-3 py-2" value={payForm.amount} onChange={e => setPayForm({ ...payForm, amount: parseFloat(e.target.value) || 0 })} placeholder="Amount" />
            <select className="text-sm border border-gray-200 rounded-lg px-3 py-2" value={payForm.method} onChange={e => setPayForm({ ...payForm, method: e.target.value })}><option value="manual">Cash/Manual</option><option value="stripe">Stripe</option><option value="paypal">PayPal</option><option value="bank_transfer">Bank Transfer</option></select>
            <button onClick={() => { api.post(`/invoices/${invoice.id}/payments`, payForm).then(() => { setPayForm({ amount: 0, method: 'manual', notes: '' }); onRefresh(); }); }} className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium">Record Payment</button>
          </div>
        </div>
      )}

      <div>
        <h4 className="font-medium text-sm mb-2">Payment History</h4>
        {payments.map(p => (
          <div key={p.id} className="flex items-center justify-between text-sm border border-gray-100 rounded p-2 mb-1">
            <span>${p.amount?.toFixed(2)} via {p.method}</span>
            <span className="text-xs text-gray-500">{new Date(p.created_at).toLocaleDateString()}</span>
          </div>
        ))}
        {payments.length === 0 && <p className="text-xs text-gray-400">No payments recorded</p>}
      </div>
    </div>
  );
}

export default InvoiceManagement;
