import { useState, useEffect, useCallback, useRef, useMemo } from 'react';

/* ─────────────────────────────────────────────────────────
   Mock Data
   ───────────────────────────────────────────────────────── */
const MOCK_CATEGORIES = [
  { id: 'c1', name: 'Electronics', slug: 'electronics', parent: null, description: 'Electronic devices and gadgets', icon: '💻', image: '' },
  { id: 'c2', name: 'Clothing', slug: 'clothing', parent: null, description: 'Apparel and accessories', icon: '👕', image: '' },
  { id: 'c3', name: 'Home & Kitchen', slug: 'home-kitchen', parent: null, description: 'Home appliances and kitchenware', icon: '🏠', image: '' },
  { id: 'c4', name: 'Smartphones', slug: 'smartphones', parent: 'c1', description: 'Mobile phones and accessories', icon: '📱', image: '' },
  { id: 'c5', name: 'Laptops', slug: 'laptops', parent: 'c1', description: 'Laptops and notebooks', icon: '💻', image: '' },
  { id: 'c6', name: 'Men\'s Wear', slug: 'mens-wear', parent: 'c2', description: 'Clothing for men', icon: '👔', image: '' },
  { id: 'c7', name: 'Women\'s Wear', slug: 'womens-wear', parent: 'c2', description: 'Clothing for women', icon: '👗', image: '' },
];

const MOCK_PRODUCTS = [
  { id: 'p1', name: 'Wireless Bluetooth Headphones', sku: 'WBH-001', price: 2999, sale_price: 2499, category: 'c4', brand: 'SoundMax', description: 'Premium noise-cancelling wireless headphones with 30-hour battery life.', images: [], variants: [{ name: 'Color', options: ['Black', 'White', 'Blue'] }], attributes: [{ key: 'Connectivity', value: 'Bluetooth 5.3' }, { key: 'Battery', value: '30 hours' }], tags: ['wireless', 'audio', 'bluetooth'], meta_title: 'Wireless Bluetooth Headphones - SoundMax', meta_desc: 'Premium noise-cancelling headphones', stock: 150, low_stock_threshold: 20, industry_fields: { warranty: '1 year', weight_kg: 0.25 } },
  { id: 'p2', name: 'Organic Cotton T-Shirt', sku: 'OCT-002', price: 899, sale_price: 699, category: 'c6', brand: 'EcoWear', description: '100% organic cotton t-shirt. Breathable and sustainable.', images: [], variants: [{ name: 'Size', options: ['S', 'M', 'L', 'XL'] }, { name: 'Color', options: ['White', 'Black', 'Gray'] }], attributes: [{ key: 'Material', value: '100% Organic Cotton' }], tags: ['organic', 'cotton', 'sustainable'], meta_title: 'Organic Cotton T-Shirt - EcoWear', meta_desc: 'Sustainable organic cotton t-shirt', stock: 500, low_stock_threshold: 50, industry_fields: { fabric_type: 'Jersey', care: 'Machine wash cold' } },
  { id: 'p3', name: 'Stainless Steel Water Bottle', sku: 'SSWB-003', price: 599, sale_price: 0, category: 'c3', brand: 'HydroLife', description: 'Double-wall insulated 750ml stainless steel bottle.', images: [], variants: [{ name: 'Size', options: ['500ml', '750ml', '1L'] }], attributes: [{ key: 'Material', value: 'Stainless Steel 304' }, { key: 'Insulation', value: 'Double-wall' }], tags: ['bottle', 'steel', 'eco'], meta_title: 'Stainless Steel Water Bottle - HydroLife', meta_desc: 'Insulated water bottle', stock: 300, low_stock_threshold: 30, industry_fields: { capacity: '750ml', bpa_free: true } },
  { id: 'p4', name: 'Smart Fitness Watch', sku: 'SFW-004', price: 4999, sale_price: 3999, category: 'c4', brand: 'FitTech', description: 'Advanced fitness tracker with heart rate monitor and GPS.', images: [], variants: [{ name: 'Color', options: ['Black', 'Silver', 'Rose Gold'] }, { name: 'Strap', options: ['Silicone', 'Leather', 'Metal'] }], attributes: [{ key: 'Display', value: 'AMOLED 1.4"' }, { key: 'Water Resistance', value: '5ATM' }], tags: ['fitness', 'smartwatch', 'wearable'], meta_title: 'Smart Fitness Watch - FitTech', meta_desc: 'Advanced fitness tracker with GPS', stock: 85, low_stock_threshold: 15, industry_fields: { sensor: 'Optical HR, SpO2', gps: 'Built-in' } },
  { id: 'p5', name: 'USB-C Hub Adapter', sku: 'UCHA-005', price: 1499, sale_price: 1199, category: 'c1', brand: 'ConnectPro', description: '7-in-1 USB-C hub with HDMI, USB 3.0, SD card, and PD charging.', images: [], variants: [], attributes: [{ key: 'Ports', value: '7-in-1' }, { key: 'USB Version', value: 'USB 3.1' }], tags: ['usb-c', 'hub', 'adapter'], meta_title: 'USB-C Hub Adapter - ConnectPro', meta_desc: '7-in-1 USB-C hub adapter', stock: 200, low_stock_threshold: 25, industry_fields: { cable_length: '15cm' } },
  { id: 'p6', name: 'Linen Blend Blazer', sku: 'LBB-006', price: 3499, sale_price: 2999, category: 'c6', brand: 'UrbanStyle', description: 'Elegant linen blend blazer for formal occasions.', images: [], variants: [{ name: 'Size', options: ['S', 'M', 'L', 'XL', 'XXL'] }, { name: 'Color', options: ['Navy', 'Beige', 'Charcoal'] }], attributes: [{ key: 'Fabric', value: 'Linen-Polyester Blend' }], tags: ['blazer', 'formal', 'linen'], meta_title: 'Linen Blend Blazer - UrbanStyle', meta_desc: 'Elegant formal blazer', stock: 40, low_stock_threshold: 10, industry_fields: { fit: 'Regular', lining: 'Bemberg' } },
  { id: 'p7', name: 'Ceramic Non-Stick Fry Pan', sku: 'CNFP-007', price: 1299, sale_price: 999, category: 'c3', brand: 'CookMaster', description: '12-inch ceramic non-stick fry pan with tempered glass lid.', images: [], variants: [{ name: 'Size', options: ['8 inch', '10 inch', '12 inch'] }], attributes: [{ key: 'Material', value: 'Ceramic Coated Aluminum' }], tags: ['cookware', 'ceramic', 'non-stick'], meta_title: 'Ceramic Non-Stick Fry Pan - CookMaster', meta_desc: 'Premium ceramic fry pan', stock: 120, low_stock_threshold: 20, industry_fields: { diameter: '12 inch', dishwasher_safe: true } },
  { id: 'p8', name: 'Yoga Mat Premium', sku: 'YMP-008', price: 1199, sale_price: 899, category: 'c3', brand: 'ZenFit', description: 'Extra-thick 6mm eco-friendly TPE yoga mat with carrying strap.', images: [], variants: [{ name: 'Color', options: ['Purple', 'Blue', 'Green', 'Pink'] }], attributes: [{ key: 'Thickness', value: '6mm' }, { key: 'Material', value: 'TPE Eco-friendly' }], tags: ['yoga', 'fitness', 'eco'], meta_title: 'Yoga Mat Premium - ZenFit', meta_desc: 'Eco-friendly premium yoga mat', stock: 250, low_stock_threshold: 30, industry_fields: { length_cm: 183, width_cm: 61 } },
  { id: 'p9', name: 'Wireless Charging Pad', sku: 'WCP-009', price: 799, sale_price: 599, category: 'c1', brand: 'ChargeFast', description: '15W Qi wireless charging pad compatible with all Qi devices.', images: [], variants: [], attributes: [{ key: 'Power', value: '15W' }, { key: 'Standard', value: 'Qi 1.2' }], tags: ['wireless', 'charger', 'qi'], meta_title: 'Wireless Charging Pad - ChargeFast', meta_desc: '15W Qi wireless charging pad', stock: 0, low_stock_threshold: 15, industry_fields: { input_c: 'USB-C', led_indicator: true } },
  { id: 'p10', name: 'Silk Blend Kurta', sku: 'SBK-010', price: 2499, sale_price: 1999, category: 'c7', brand: 'Ethnica', description: 'Traditional silk blend kurta with intricate embroidery.', images: [], variants: [{ name: 'Size', options: ['S', 'M', 'L', 'XL'] }, { name: 'Color', options: ['Maroon', 'Navy', 'Ivory'] }], attributes: [{ key: 'Fabric', value: 'Silk-Cotton Blend' }], tags: ['kurta', 'traditional', 'silk'], meta_title: 'Silk Blend Kurta - Ethnica', meta_desc: 'Traditional embroidered kurta', stock: 60, low_stock_threshold: 10, industry_fields: { embroidery: 'Hand-worked', occasion: 'Festive' } },
];

const MOCK_ORDERS = [
  { id: 'ORD-1001', customer: 'Rahul Sharma', email: 'rahul@example.com', date: '2025-01-15', items: [{ name: 'Wireless Bluetooth Headphones', qty: 1, price: 2499 }, { name: 'USB-C Hub Adapter', qty: 2, price: 1199 }], total: 4897, status: 'Delivered', payment_method: 'Razorpay', payment_status: 'Paid', shipping_address: '42 MG Road, Bangalore, KA 560001', tracking: 'RP123456789', timeline: [{ status: 'Placed', date: '2025-01-15 10:00' }, { status: 'Packed', date: '2025-01-15 14:00' }, { status: 'Shipped', date: '2025-01-16 09:00' }, { status: 'Delivered', date: '2025-01-18 11:30' }], notes: '' },
  { id: 'ORD-1002', customer: 'Priya Patel', email: 'priya@example.com', date: '2025-01-16', items: [{ name: 'Organic Cotton T-Shirt', qty: 3, price: 699 }], total: 2097, status: 'Shipped', payment_method: 'Stripe', payment_status: 'Paid', shipping_address: '15 Park Street, Mumbai, MH 400001', tracking: 'ST987654321', timeline: [{ status: 'Placed', date: '2025-01-16 08:30' }, { status: 'Packed', date: '2025-01-16 12:00' }, { status: 'Shipped', date: '2025-01-17 10:00' }], notes: '' },
  { id: 'ORD-1003', customer: 'Amit Kumar', email: 'amit@example.com', date: '2025-01-17', items: [{ name: 'Smart Fitness Watch', qty: 1, price: 3999 }, { name: 'Stainless Steel Water Bottle', qty: 1, price: 499 }], total: 4498, status: 'Processing', payment_method: 'PayU', payment_status: 'Paid', shipping_address: '88 Civil Lines, Delhi, DL 110001', tracking: '', timeline: [{ status: 'Placed', date: '2025-01-17 15:00' }, { status: 'Processing', date: '2025-01-17 16:00' }], notes: 'Rush delivery requested.' },
  { id: 'ORD-1004', customer: 'Sneha Reddy', email: 'sneha@example.com', date: '2025-01-17', items: [{ name: 'Linen Blend Blazer', qty: 1, price: 2999 }], total: 2999, status: 'Pending', payment_method: 'Cashfree', payment_status: 'Pending', shipping_address: '5 Banjara Hills, Hyderabad, TS 500034', tracking: '', timeline: [{ status: 'Placed', date: '2025-01-17 20:00' }], notes: '' },
  { id: 'ORD-1005', customer: 'Vikram Singh', email: 'vikram@example.com', date: '2025-01-18', items: [{ name: 'Ceramic Non-Stick Fry Pan', qty: 1, price: 999 }, { name: 'Yoga Mat Premium', qty: 1, price: 899 }], total: 1898, status: 'Delivered', payment_method: 'Razorpay', payment_status: 'Paid', shipping_address: '22 Connaught Place, Delhi, DL 110001', tracking: 'RP555666777', timeline: [{ status: 'Placed', date: '2025-01-18 09:00' }, { status: 'Shipped', date: '2025-01-19 08:00' }, { status: 'Delivered', date: '2025-01-21 10:00' }], notes: '' },
  { id: 'ORD-1006', customer: 'Anjali Mehta', email: 'anjali@example.com', date: '2025-01-18', items: [{ name: 'Silk Blend Kurta', qty: 2, price: 1999 }], total: 3998, status: 'Cancelled', payment_method: 'PayPal', payment_status: 'Refunded', shipping_address: '33 Lajpat Nagar, Delhi, DL 110024', tracking: '', timeline: [{ status: 'Placed', date: '2025-01-18 11:00' }, { status: 'Cancelled', date: '2025-01-18 14:00' }], notes: 'Customer requested cancellation before dispatch.' },
  { id: 'ORD-1007', customer: 'Karthik Iyer', email: 'karthik@example.com', date: '2025-01-19', items: [{ name: 'Smart Fitness Watch', qty: 1, price: 3999 }], total: 3999, status: 'Processing', payment_method: 'Stripe', payment_status: 'Paid', shipping_address: '12 Adyar, Chennai, TN 600020', tracking: '', timeline: [{ status: 'Placed', date: '2025-01-19 10:00' }, { status: 'Processing', date: '2025-01-19 11:00' }], notes: '' },
  { id: 'ORD-1008', customer: 'Deepa Joshi', email: 'deepa@example.com', date: '2025-01-19', items: [{ name: 'Wireless Bluetooth Headphones', qty: 1, price: 2499 }, { name: 'Wireless Charging Pad', qty: 1, price: 599 }], total: 3098, status: 'Shipped', payment_method: 'Razorpay', payment_status: 'Paid', shipping_address: '7 Indiranagar, Bangalore, KA 560038', tracking: 'RP444555666', timeline: [{ status: 'Placed', date: '2025-01-19 14:00' }, { status: 'Packed', date: '2025-01-19 17:00' }, { status: 'Shipped', date: '2025-01-20 09:00' }], notes: '' },
  { id: 'ORD-1009', customer: 'Rohan Gupta', email: 'rohan@example.com', date: '2025-01-20', items: [{ name: 'Organic Cotton T-Shirt', qty: 2, price: 699 }, { name: 'Linen Blend Blazer', qty: 1, price: 2999 }], total: 4397, status: 'Pending', payment_method: 'Cashfree', payment_status: 'Pending', shipping_address: '50 Koregaon Park, Pune, MH 411001', tracking: '', timeline: [{ status: 'Placed', date: '2025-01-20 16:00' }], notes: 'COD requested.' },
  { id: 'ORD-1010', customer: 'Meera Krishnan', email: 'meera@example.com', date: '2025-01-20', items: [{ name: 'Yoga Mat Premium', qty: 1, price: 899 }], total: 899, status: 'Delivered', payment_method: 'PayPal', payment_status: 'Paid', shipping_address: '9 Alwarpet, Chennai, TN 600018', tracking: 'PPABC123', timeline: [{ status: 'Placed', date: '2025-01-20 09:00' }, { status: 'Shipped', date: '2025-01-21 08:00' }, { status: 'Delivered', date: '2025-01-23 12:00' }], notes: '' },
];

const MOCK_COUPONS = [
  { id: 'cp1', code: 'WELCOME10', name: 'Welcome Discount', type: 'pct', value: 10, min_order: 999, max_discount: 500, usage_limit: 1000, used: 342, valid_from: '2025-01-01', valid_to: '2025-12-31', status: 'Active' },
  { id: 'cp2', code: 'FLAT200', name: 'Flat Rs.200 Off', type: 'flat', value: 200, min_order: 1499, max_discount: 200, usage_limit: 500, used: 187, valid_from: '2025-01-01', valid_to: '2025-03-31', status: 'Active' },
  { id: 'cp3', code: 'FREESHIP', name: 'Free Shipping', type: 'flat', value: 0, min_order: 799, max_discount: 150, usage_limit: 2000, used: 891, valid_from: '2025-01-01', valid_to: '2025-12-31', status: 'Active' },
  { id: 'cp4', code: 'NEWYEAR25', name: 'New Year Sale', type: 'pct', value: 25, min_order: 1999, max_discount: 1000, usage_limit: 100, used: 100, valid_from: '2025-01-01', valid_to: '2025-01-07', status: 'Expired' },
  { id: 'cp5', code: 'VIP500', name: 'VIP Coupon', type: 'flat', value: 500, min_order: 4999, max_discount: 500, usage_limit: 10, used: 0, valid_from: '2025-02-01', valid_to: '2025-02-28', status: 'Scheduled' },
];

const MOCK_RETURNS = [
  { id: 'RTN-001', order_id: 'ORD-1006', customer: 'Anjali Mehta', reason: 'Product damaged on arrival', status: 'Approved', refund_amount: 3998, items: [{ name: 'Silk Blend Kurta', qty: 2, price: 1999 }], timeline: [{ status: 'Requested', date: '2025-01-19 10:00' }, { status: 'Approved', date: '2025-01-19 14:00' }] },
  { id: 'RTN-002', order_id: 'ORD-1005', customer: 'Vikram Singh', reason: 'Wrong color variant shipped', status: 'Rejected', refund_amount: 0, items: [{ name: 'Ceramic Non-Stick Fry Pan', qty: 1, price: 999 }], timeline: [{ status: 'Requested', date: '2025-01-22 09:00' }, { status: 'Rejected', date: '2025-01-22 15:00' }] },
  { id: 'RTN-003', order_id: 'ORD-1008', customer: 'Deepa Joshi', reason: 'Changed mind - not as described', status: 'Pending', refund_amount: 3098, items: [{ name: 'Wireless Bluetooth Headphones', qty: 1, price: 2499 }, { name: 'Wireless Charging Pad', qty: 1, price: 599 }], timeline: [{ status: 'Requested', date: '2025-01-25 11:00' }] },
];

const MOCK_REVIEWS = [
  { id: 'rev1', product_id: 'p1', product_name: 'Wireless Bluetooth Headphones', customer: 'Rahul Sharma', rating: 5, title: 'Excellent sound quality', text: 'The noise cancellation is amazing. Battery life is exactly as advertised.', date: '2025-01-20', status: 'Pending' },
  { id: 'rev2', product_id: 'p2', product_name: 'Organic Cotton T-Shirt', customer: 'Priya Patel', rating: 4, title: 'Great quality fabric', text: 'Very soft and comfortable. Would love more color options.', date: '2025-01-21', status: 'Approved' },
  { id: 'rev3', product_id: 'p4', product_name: 'Smart Fitness Watch', customer: 'Karthik Iyer', rating: 5, title: 'Best fitness tracker I\'ve used', text: 'GPS tracking is accurate and battery lasts over a week.', date: '2025-01-22', status: 'Pending' },
  { id: 'rev4', product_id: 'p3', product_name: 'Stainless Steel Water Bottle', customer: 'Vikram Singh', rating: 3, title: 'Decent but heavy', text: 'Keeps water cold for 12 hours. A bit heavier than expected.', date: '2025-01-22', status: 'Approved' },
  { id: 'rev5', product_id: 'p7', product_name: 'Ceramic Non-Stick Fry Pan', customer: 'Deepa Joshi', rating: 5, title: 'Cook like a pro', text: 'Non-stick coating is really good. Food slides right off.', date: '2025-01-23', status: 'Pending' },
  { id: 'rev6', product_id: 'p1', product_name: 'Wireless Bluetooth Headphones', customer: 'Meera Krishnan', rating: 4, title: 'Great value for money', text: 'Sound quality is great. Slight discomfort after long use.', date: '2025-01-24', status: 'Approved' },
  { id: 'rev7', product_id: 'p8', product_name: 'Yoga Mat Premium', customer: 'Rohan Gupta', rating: 5, title: 'Perfect yoga mat', text: 'Excellent grip, perfect thickness, and eco-friendly material.', date: '2025-01-25', status: 'Pending' },
  { id: 'rev8', product_id: 'p10', product_name: 'Silk Blend Kurta', customer: 'Anjali Mehta', rating: 4, title: 'Beautiful embroidery', text: 'The work is intricate and fabric feels premium. Fits well.', date: '2025-01-25', status: 'Approved' },
];

const MOCK_GATEWAYS = [
  { id: 'gw1', name: 'Razorpay', key: 'rzp_live_xxxx', secret: '********', status: 'Active', test_mode: false, logo: '💳' },
  { id: 'gw2', name: 'Stripe', key: 'pk_live_xxxx', secret: '********', status: 'Active', test_mode: false, logo: '💜' },
  { id: 'gw3', name: 'PayU', key: 'payu_xxxx', secret: '********', status: 'Inactive', test_mode: true, logo: '💛' },
  { id: 'gw4', name: 'Cashfree', key: 'cf_live_xxxx', secret: '********', status: 'Active', test_mode: false, logo: '💰' },
  { id: 'gw5', name: 'PayPal', key: 'sb-xxxx', secret: '********', status: 'Active', test_mode: false, logo: '🅿️' },
];

const MOCK_SHIPPING = [
  { id: 'sh1', name: 'Standard Shipping', carrier: 'BlueDart', cost: 49, free_threshold: 799, est_days: '5-7', cod_available: true },
  { id: 'sh2', name: 'Express Shipping', carrier: 'Delhivery', cost: 99, free_threshold: 1999, est_days: '2-3', cod_available: true },
  { id: 'sh3', name: 'Same Day Delivery', carrier: 'Dunzo', cost: 149, free_threshold: 2999, est_days: '0-1', cod_available: false },
  { id: 'sh4', name: 'International Standard', carrier: 'DHL', cost: 599, free_threshold: 0, est_days: '10-15', cod_available: false },
];

const MOCK_TAXES = [
  { id: 'tx1', name: 'GST India', state: 'All States', cgst: 2.5, sgst: 2.5, igst: 5, cess: 0, hsn: 'Various' },
  { id: 'tx2', name: 'GST Maharashtra', state: 'Maharashtra', cgst: 2.5, sgst: 2.5, igst: 5, cess: 0, hsn: 'Various' },
  { id: 'tx3', name: 'GST Karnataka', state: 'Karnataka', cgst: 2.5, sgst: 2.5, igst: 5, cess: 0, hsn: 'Various' },
  { id: 'tx4', name: 'GST Delhi', state: 'Delhi', cgst: 2.5, sgst: 0, igst: 5, cess: 0, hsn: 'Various' },
  { id: 'tx5', name: 'GST Tamil Nadu', state: 'Tamil Nadu', cgst: 2.5, sgst: 2.5, igst: 5, cess: 0, hsn: 'Various' },
];

const INDUSTRIES = ['General', 'Fashion & Apparel', 'Electronics', 'Food & Beverage', 'Health & Wellness', 'Home & Decor', 'Books & Media'];

/* ─────────────────────────────────────────────────────────
   Utility helpers
   ───────────────────────────────────────────────────────── */
const starStr = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
const currency = (n) => '₹' + Number(n).toLocaleString('en-IN');
const fmtDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

function ProductForm({ product, categories, onSave, onCancel, industry }) {
  const blank = { name: '', sku: '', price: '', sale_price: '', category: '', brand: '', description: '', images: [], variants: [], attributes: [], tags: [], meta_title: '', meta_desc: '', stock: '', low_stock_threshold: '', industry_fields: {} };
  const [form, setForm] = useState(product || { ...blank });
  const [tab, setTab] = useState('general');

  useEffect(() => { setForm(product || { ...blank }); }, [product]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const arrPush = (k, v) => setForm((f) => ({ ...f, [k]: [...(f[k] || []), v] }));
  const arrRemove = (k, i) => setForm((f) => ({ ...f, [k]: f[k].filter((_, idx) => idx !== i) }));

  const tabs = ['general', 'inventory', 'shipping', 'seo', 'industry'];
  const tabLabels = { general: 'General', inventory: 'Inventory', shipping: 'Shipping', seo: 'SEO', industry: 'Industry' };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h3 className="text-lg font-bold text-gray-800">{product ? 'Edit Product' : 'New Product'}</h3>
          <button onClick={onCancel} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>
        <div className="flex border-b px-4 overflow-x-auto">
          {tabs.map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 text-sm font-medium whitespace-nowrap ${tab === t ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}>
              {tabLabels[t]}
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {tab === 'general' && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Product Name *</label>
                  <input className="w-full border rounded-lg px-3 py-2 text-sm" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Enter product name" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">SKU *</label>
                  <input className="w-full border rounded-lg px-3 py-2 text-sm" value={form.sku} onChange={(e) => set('sku', e.target.value)} placeholder="e.g., PROD-001" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Regular Price *</label>
                  <input type="number" className="w-full border rounded-lg px-3 py-2 text-sm" value={form.price} onChange={(e) => set('price', e.target.value)} placeholder="0.00" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Sale Price</label>
                  <input type="number" className="w-full border rounded-lg px-3 py-2 text-sm" value={form.sale_price} onChange={(e) => set('sale_price', e.target.value)} placeholder="0.00" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                  <select className="w-full border rounded-lg px-3 py-2 text-sm" value={form.category} onChange={(e) => set('category', e.target.value)}>
                    <option value="">Select category</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Brand</label>
                  <input className="w-full border rounded-lg px-3 py-2 text-sm" value={form.brand} onChange={(e) => set('brand', e.target.value)} placeholder="Brand name" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea className="w-full border rounded-lg px-3 py-2 text-sm h-24 resize-none" value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Product description" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tags</label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {(form.tags || []).map((tag, i) => (
                    <span key={i} className="bg-blue-100 text-blue-700 text-xs px-2 py-1 rounded-full flex items-center gap-1">
                      {tag}
                      <button onClick={() => arrRemove('tags', i)} className="hover:text-red-600">&times;</button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input className="flex-1 border rounded-lg px-3 py-2 text-sm" placeholder="Add tag" onKeyDown={(e) => { if (e.key === 'Enter' && e.target.value.trim()) { arrPush('tags', e.target.value.trim()); e.target.value = ''; } }} />
                  <button onClick={(e) => { const inp = e.target.previousElementSibling; if (inp.value.trim()) { arrPush('tags', inp.value.trim()); inp.value = ''; } }} className="bg-blue-600 text-white text-sm px-3 py-2 rounded-lg">Add</button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Images</label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center text-gray-400 text-sm">
                  Drag & drop images here or <span className="text-blue-600 underline cursor-pointer">browse</span>
                </div>
              </div>
            </>
          )}
          {tab === 'inventory' && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Stock Quantity</label>
                  <input type="number" className="w-full border rounded-lg px-3 py-2 text-sm" value={form.stock} onChange={(e) => set('stock', e.target.value)} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Low Stock Threshold</label>
                  <input type="number" className="w-full border rounded-lg px-3 py-2 text-sm" value={form.low_stock_threshold} onChange={(e) => set('low_stock_threshold', e.target.value)} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Variants</label>
                {(form.variants || []).map((v, i) => (
                  <div key={i} className="border rounded-lg p-3 mb-2">
                    <input className="w-full border rounded px-2 py-1 text-sm mb-2" value={v.name} onChange={(e) => { const nv = [...form.variants]; nv[i] = { ...nv[i], name: e.target.value }; set('variants', nv); }} placeholder="Variant name (e.g., Color)" />
                    <div className="flex flex-wrap gap-1">
                      {(v.options || []).map((opt, oi) => (
                        <span key={oi} className="bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded flex items-center gap-1">
                          {opt}
                          <button onClick={() => { const nv = [...form.variants]; nv[i] = { ...nv[i], options: nv[i].options.filter((_, x) => x !== oi) }; set('variants', nv); }}>&times;</button>
                        </span>
                      ))}
                    </div>
                    <input className="w-full border rounded px-2 py-1 text-sm mt-2" placeholder="Add option, press Enter" onKeyDown={(e) => { if (e.key === 'Enter' && e.target.value.trim()) { const nv = [...form.variants]; nv[i] = { ...nv[i], options: [...(nv[i].options || []), e.target.value.trim()] }; set('variants', nv); e.target.value = ''; } }} />
                  </div>
                ))}
                <button onClick={() => arrPush('variants', { name: '', options: [] })} className="text-sm text-blue-600 hover:underline">+ Add Variant</button>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Attributes</label>
                {(form.attributes || []).map((a, i) => (
                  <div key={i} className="flex gap-2 mb-2">
                    <input className="flex-1 border rounded px-2 py-1 text-sm" value={a.key} onChange={(e) => { const na = [...form.attributes]; na[i] = { ...na[i], key: e.target.value }; set('attributes', na); }} placeholder="Key" />
                    <input className="flex-1 border rounded px-2 py-1 text-sm" value={a.value} onChange={(e) => { const na = [...form.attributes]; na[i] = { ...na[i], value: e.target.value }; set('attributes', na); }} placeholder="Value" />
                    <button onClick={() => arrRemove('attributes', i)} className="text-red-500 hover:text-red-700">&times;</button>
                  </div>
                ))}
                <button onClick={() => arrPush('attributes', { key: '', value: '' })} className="text-sm text-blue-600 hover:underline">+ Add Attribute</button>
              </div>
            </>
          )}
          {tab === 'shipping' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Weight (kg)</label>
                  <input type="number" step="0.01" className="w-full border rounded-lg px-3 py-2 text-sm" value={form.industry_fields?.weight_kg || ''} onChange={(e) => set('industry_fields', { ...form.industry_fields, weight_kg: e.target.value })} placeholder="0.00" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Dimensions (L x W x H cm)</label>
                  <input className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="e.g., 30 x 20 x 10" value={form.industry_fields?.dimensions || ''} onChange={(e) => set('industry_fields', { ...form.industry_fields, dimensions: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Shipping Class</label>
                <select className="w-full border rounded-lg px-3 py-2 text-sm" value={form.industry_fields?.shipping_class || ''} onChange={(e) => set('industry_fields', { ...form.industry_fields, shipping_class: e.target.value })}>
                  <option value="">Select class</option>
                  <option value="standard">Standard</option>
                  <option value="heavy">Heavy / Bulky</option>
                  <option value="fragile">Fragile</option>
                  <option value="perishable">Perishable</option>
                </select>
              </div>
            </div>
          )}
          {tab === 'seo' && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Meta Title</label>
                <input className="w-full border rounded-lg px-3 py-2 text-sm" value={form.meta_title} onChange={(e) => set('meta_title', e.target.value)} placeholder="SEO title (max 60 chars)" />
                <p className="text-xs text-gray-400 mt-1">{form.meta_title?.length || 0}/60 characters</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Meta Description</label>
                <textarea className="w-full border rounded-lg px-3 py-2 text-sm h-20 resize-none" value={form.meta_desc} onChange={(e) => set('meta_desc', e.target.value)} placeholder="SEO description (max 160 chars)" />
                <p className="text-xs text-gray-400 mt-1">{form.meta_desc?.length || 0}/160 characters</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Meta Keywords</label>
                <input className="w-full border rounded-lg px-3 py-2 text-sm" value={form.meta_keywords || ''} onChange={(e) => set('meta_keywords', e.target.value)} placeholder="Comma-separated keywords" />
              </div>
            </>
          )}
          {tab === 'industry' && (
            <div className="space-y-4">
              {industry === 'Fashion & Apparel' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Fabric Type</label>
                    <input className="w-full border rounded-lg px-3 py-2 text-sm" value={form.industry_fields?.fabric_type || ''} onChange={(e) => set('industry_fields', { ...form.industry_fields, fabric_type: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Care Instructions</label>
                    <input className="w-full border rounded-lg px-3 py-2 text-sm" value={form.industry_fields?.care || ''} onChange={(e) => set('industry_fields', { ...form.industry_fields, care: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Fit</label>
                    <select className="w-full border rounded-lg px-3 py-2 text-sm" value={form.industry_fields?.fit || ''} onChange={(e) => set('industry_fields', { ...form.industry_fields, fit: e.target.value })}>
                      <option value="">Select fit</option>
                      <option value="Regular">Regular</option>
                      <option value="Slim">Slim</option>
                      <option value="Relaxed">Relaxed</option>
                    </select>
                  </div>
                </>
              )}
              {industry === 'Electronics' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Warranty Period</label>
                    <input className="w-full border rounded-lg px-3 py-2 text-sm" value={form.industry_fields?.warranty || ''} onChange={(e) => set('industry_fields', { ...form.industry_fields, warranty: e.target.value })} placeholder="e.g., 1 year" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Connectivity / Ports</label>
                    <input className="w-full border rounded-lg px-3 py-2 text-sm" value={form.industry_fields?.connectivity || ''} onChange={(e) => set('industry_fields', { ...form.industry_fields, connectivity: e.target.value })} />
                  </div>
                </>
              )}
              {industry === 'Food & Beverage' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Ingredients</label>
                    <textarea className="w-full border rounded-lg px-3 py-2 text-sm h-20 resize-none" value={form.industry_fields?.ingredients || ''} onChange={(e) => set('industry_fields', { ...form.industry_fields, ingredients: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Best Before</label>
                    <input type="date" className="w-full border rounded-lg px-3 py-2 text-sm" value={form.industry_fields?.best_before || ''} onChange={(e) => set('industry_fields', { ...form.industry_fields, best_before: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Allergen Info</label>
                    <input className="w-full border rounded-lg px-3 py-2 text-sm" value={form.industry_fields?.allergens || ''} onChange={(e) => set('industry_fields', { ...form.industry_fields, allergens: e.target.value })} />
                  </div>
                </>
              )}
              {industry === 'Health & Wellness' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Supplement Facts</label>
                    <textarea className="w-full border rounded-lg px-3 py-2 text-sm h-20 resize-none" value={form.industry_fields?.supplement_facts || ''} onChange={(e) => set('industry_fields', { ...form.industry_fields, supplement_facts: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Dosage</label>
                    <input className="w-full border rounded-lg px-3 py-2 text-sm" value={form.industry_fields?.dosage || ''} onChange={(e) => set('industry_fields', { ...form.industry_fields, dosage: e.target.value })} />
                  </div>
                </>
              )}
              {industry === 'Home & Decor' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Material</label>
                    <input className="w-full border rounded-lg px-3 py-2 text-sm" value={form.industry_fields?.material || ''} onChange={(e) => set('industry_fields', { ...form.industry_fields, material: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Room Type</label>
                    <input className="w-full border rounded-lg px-3 py-2 text-sm" value={form.industry_fields?.room_type || ''} onChange={(e) => set('industry_fields', { ...form.industry_fields, room_type: e.target.value })} />
                  </div>
                </>
              )}
              {industry === 'Books & Media' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Author</label>
                    <input className="w-full border rounded-lg px-3 py-2 text-sm" value={form.industry_fields?.author || ''} onChange={(e) => set('industry_fields', { ...form.industry_fields, author: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">ISBN</label>
                    <input className="w-full border rounded-lg px-3 py-2 text-sm" value={form.industry_fields?.isbn || ''} onChange={(e) => set('industry_fields', { ...form.industry_fields, isbn: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Pages</label>
                    <input type="number" className="w-full border rounded-lg px-3 py-2 text-sm" value={form.industry_fields?.pages || ''} onChange={(e) => set('industry_fields', { ...form.industry_fields, pages: e.target.value })} />
                  </div>
                </>
              )}
              {industry === 'General' && (
                <p className="text-sm text-gray-500">No industry-specific fields for General products.</p>
              )}
            </div>
          )}
        </div>
        <div className="px-6 py-4 border-t flex justify-end gap-3">
          <button onClick={onCancel} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 border rounded-lg">Cancel</button>
          <button onClick={() => onSave(form)} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">{product ? 'Update' : 'Create'} Product</button>
        </div>
      </div>
    </div>
  );
}

function ProductCard({ product, categoryName, onClick, onEdit }) {
  const gradientColors = ['from-blue-500 to-cyan-400', 'from-purple-500 to-pink-400', 'from-green-500 to-teal-400', 'from-orange-500 to-yellow-400', 'from-indigo-500 to-purple-400', 'from-red-500 to-orange-400'];
  const gradient = gradientColors[product.id.charCodeAt(1) % gradientColors.length];
  const displayPrice = product.sale_price > 0 ? product.sale_price : product.price;
  const isOnSale = product.sale_price > 0;
  const isOutOfStock = product.stock <= 0;
  const isLowStock = product.stock > 0 && product.stock <= (product.low_stock_threshold || 20);

  return (
    <div className="bg-white rounded-xl border shadow-sm hover:shadow-lg transition-all cursor-pointer group" onClick={() => onClick(product)}>
      <div className={`h-48 bg-gradient-to-br ${gradient} rounded-t-xl flex items-center justify-center relative overflow-hidden`}>
        {isOutOfStock && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <span className="bg-red-600 text-white text-sm font-bold px-3 py-1 rounded-full">Out of Stock</span>
          </div>
        )}
        <div className="text-white/30 text-6xl font-bold">{product.name.charAt(0)}</div>
        <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={(e) => { e.stopPropagation(); onEdit(product); }} className="bg-white/90 text-gray-700 p-1.5 rounded-lg text-xs hover:bg-white">Edit</button>
        </div>
      </div>
      <div className="p-4">
        <p className="text-xs text-gray-500 mb-1">{categoryName || 'Uncategorized'} {product.brand && `· ${product.brand}`}</p>
        <h4 className="font-semibold text-gray-800 text-sm mb-2 line-clamp-1">{product.name}</h4>
        <div className="flex items-center gap-2 mb-2">
          <span className="font-bold text-gray-900">{currency(displayPrice)}</span>
          {isOnSale && <span className="text-xs text-gray-400 line-through">{currency(product.price)}</span>}
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <span className="text-yellow-500 text-xs">{starStr(Math.floor(Math.random() * 2) + 3)}</span>
            <span className="text-xs text-gray-400">(3.5)</span>
          </div>
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${isOutOfStock ? 'bg-red-100 text-red-700' : isLowStock ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}`}>
            {isOutOfStock ? 'Out of Stock' : isLowStock ? 'Low Stock' : `${product.stock} in stock`}
          </span>
        </div>
      </div>
    </div>
  );
}

function ProductGrid({ products, categories, onProductClick, onEditProduct }) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sort, setSort] = useState('newest');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const catMap = useMemo(() => { const m = {}; categories.forEach((c) => { m[c.id] = c.name; }); return m; }, [categories]);

  const filtered = useMemo(() => {
    let list = [...products];
    if (search.trim()) list = list.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()) || p.sku.toLowerCase().includes(search.toLowerCase()));
    if (categoryFilter) list = list.filter((p) => p.category === categoryFilter);
    if (minPrice) list = list.filter((p) => p.price >= Number(minPrice));
    if (maxPrice) list = list.filter((p) => p.price <= Number(maxPrice));
    if (sort === 'price-low') list.sort((a, b) => (a.sale_price > 0 ? a.sale_price : a.price) - (b.sale_price > 0 ? b.sale_price : b.price));
    else if (sort === 'price-high') list.sort((a, b) => (b.sale_price > 0 ? b.sale_price : b.price) - (a.sale_price > 0 ? a.sale_price : a.price));
    else if (sort === 'name-az') list.sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === 'stock-low') list.sort((a, b) => a.stock - b.stock);
    return list;
  }, [products, search, categoryFilter, minPrice, maxPrice, sort]);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <span className="absolute left-3 top-2.5 text-gray-400 text-sm">&#128269;</span>
            <input className="w-full border rounded-lg pl-8 pr-3 py-2 text-sm" placeholder="Search products..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="border rounded-lg px-3 py-2 text-sm" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="">All Categories</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input type="number" placeholder="Min ₹" className="border rounded-lg px-3 py-2 text-sm w-24" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} />
          <input type="number" placeholder="Max ₹" className="border rounded-lg px-3 py-2 text-sm w-24" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
          <select className="border rounded-lg px-3 py-2 text-sm" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="newest">Newest</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="name-az">Name A-Z</option>
            <option value="stock-low">Low Stock</option>
          </select>
          <span className="text-sm text-gray-500">{filtered.length} products</span>
        </div>
      </div>
      {filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-4xl mb-2">&#128722;</p>
          <p>No products found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((p) => <ProductCard key={p.id} product={p} categoryName={catMap[p.category]} onClick={onProductClick} onEdit={onEditProduct} />)}
        </div>
      )}
    </div>
  );
}

function CategoryTree({ categories, onEdit, onDelete, onAdd }) {
  const buildTree = (parentId) => categories.filter((c) => c.parent === parentId).sort((a, b) => a.name.localeCompare(b.name));
  const renderNode = (cat, level = 0) => {
    const children = buildTree(cat.id);
    return (
      <div key={cat.id}>
        <div className="flex items-center gap-2 py-2 px-3 rounded-lg hover:bg-gray-50 group" style={{ paddingLeft: 12 + level * 24 }}>
          <span className="text-lg">{cat.icon || '📁'}</span>
          <span className="flex-1 text-sm font-medium text-gray-700">{cat.name}</span>
          <span className="text-xs text-gray-400">{cat.slug}</span>
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button onClick={() => onAdd(cat.id)} className="text-xs bg-blue-50 text-blue-600 px-2 py-1 rounded hover:bg-blue-100">+ Sub</button>
            <button onClick={() => onEdit(cat)} className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded hover:bg-gray-200">Edit</button>
            <button onClick={() => onDelete(cat.id)} className="text-xs bg-red-50 text-red-600 px-2 py-1 rounded hover:bg-red-100">Delete</button>
          </div>
        </div>
        {children.map((child) => renderNode(child, level + 1))}
      </div>
    );
  };
  const roots = buildTree(null);
  return (
    <div className="space-y-1">
      {roots.map((cat) => renderNode(cat))}
      {roots.length === 0 && <p className="text-center text-gray-400 py-8">No categories yet. Add one to get started.</p>}
    </div>
  );
}

function CartView({ carts }) {
  if (!carts || carts.length === 0) return <div className="text-center py-16 text-gray-400"><p className="text-4xl mb-2">&#128722;</p><p>No active carts</p></div>;
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left px-4 py-3">Customer</th>
              <th className="text-left px-4 py-3">Items</th>
              <th className="text-left px-4 py-3">Cart Total</th>
              <th className="text-left px-4 py-3">Created</th>
              <th className="text-left px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {carts.map((cart) => (
              <tr key={cart.id} className="border-t hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{cart.customer}</td>
                <td className="px-4 py-3">{cart.items_count} items</td>
                <td className="px-4 py-3">{currency(cart.total)}</td>
                <td className="px-4 py-3">{fmtDate(cart.created)}</td>
                <td className="px-4 py-3"><span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">{cart.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function OrderDetail({ order, onClose, onUpdateStatus, onAddNote }) {
  const [note, setNote] = useState(order.notes || '');
  const statusFlow = ['Pending', 'Processing', 'Shipped', 'Delivered'];
  const statusColors = { 'Pending': 'bg-gray-100 text-gray-700', 'Processing': 'bg-blue-100 text-blue-700', 'Shipped': 'bg-yellow-100 text-yellow-700', 'Delivered': 'bg-green-100 text-green-700', 'Cancelled': 'bg-red-100 text-red-700' };

  return (
    <div className="fixed inset-y-0 right-0 w-full max-w-xl bg-white shadow-2xl z-50 overflow-y-auto">
      <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
        <h3 className="text-lg font-bold text-gray-800">Order {order.id}</h3>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
      </div>
      <div className="p-6 space-y-6">
        <div className="flex flex-wrap gap-2">
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${statusColors[order.status] || 'bg-gray-100 text-gray-700'}`}>{order.status}</span>
          <span className="px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-700">{order.payment_status}</span>
          <span className="px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-700">{order.payment_method}</span>
        </div>

        <div>
          <h4 className="font-semibold text-gray-800 mb-3">Items</h4>
          <div className="space-y-2">
            {order.items.map((item, i) => (
              <div key={i} className="flex justify-between items-center bg-gray-50 rounded-lg px-3 py-2 text-sm">
                <div><span className="font-medium">{item.name}</span><span className="text-gray-500 ml-2">x{item.qty}</span></div>
                <span className="font-medium">{currency(item.price * item.qty)}</span>
              </div>
            ))}
          </div>
          <div className="text-right mt-2 text-lg font-bold">{currency(order.total)}</div>
        </div>

        <div>
          <h4 className="font-semibold text-gray-800 mb-2">Customer Info</h4>
          <div className="bg-gray-50 rounded-lg p-3 text-sm space-y-1">
            <p><span className="text-gray-500">Name:</span> {order.customer}</p>
            <p><span className="text-gray-500">Email:</span> {order.email}</p>
            <p><span className="text-gray-500">Address:</span> {order.shipping_address}</p>
            {order.tracking && <p><span className="text-gray-500">Tracking:</span> <span className="text-blue-600 underline">{order.tracking}</span></p>}
          </div>
        </div>

        <div>
          <h4 className="font-semibold text-gray-800 mb-3">Status Timeline</h4>
          <div className="space-y-3">
            {order.timeline.map((entry, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className={`w-3 h-3 rounded-full mt-1 ${i === order.timeline.length - 1 ? 'bg-blue-600' : 'bg-gray-300'}`}></div>
                <div>
                  <p className="text-sm font-medium text-gray-700">{entry.status}</p>
                  <p className="text-xs text-gray-400">{entry.date}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {order.status !== 'Cancelled' && order.status !== 'Delivered' && (
          <div>
            <h4 className="font-semibold text-gray-800 mb-2">Update Status</h4>
            <select className="w-full border rounded-lg px-3 py-2 text-sm" value={order.status} onChange={(e) => onUpdateStatus(order.id, e.target.value)}>
              {statusFlow.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        )}

        {order.status === 'Delivered' && (
          <button className="w-full border border-green-600 text-green-600 rounded-lg py-2 text-sm font-medium hover:bg-green-50">Process Refund</button>
        )}

        <div>
          <h4 className="font-semibold text-gray-800 mb-2">Admin Notes</h4>
          <textarea className="w-full border rounded-lg px-3 py-2 text-sm h-20 resize-none" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add notes about this order..." />
          <button onClick={() => { onAddNote(order.id, note); }} className="mt-2 bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700">Save Note</button>
        </div>
      </div>
    </div>
  );
}

function PaymentGatewayConfig({ gateways, onUpdate }) {
  const gwLogos = { Razorpay: '💳', Stripe: '💜', PayU: '💛', Cashfree: '💰', PayPal: '🅿️' };
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {gateways.map((gw) => (
        <div key={gw.id} className="bg-white rounded-xl border p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-2xl">{gwLogos[gw.name] || '💳'}</span>
              <div>
                <h4 className="font-semibold text-gray-800">{gw.name}</h4>
                <span className={`text-xs px-2 py-0.5 rounded-full ${gw.status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{gw.status}</span>
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={gw.test_mode} onChange={(e) => onUpdate(gw.id, { ...gw, test_mode: e.target.checked })} />
              Test Mode
            </label>
          </div>
          <div className="space-y-2">
            <div>
              <label className="text-xs text-gray-500">Key</label>
              <input className="w-full border rounded-lg px-3 py-2 text-sm font-mono" value={gw.key} onChange={(e) => onUpdate(gw.id, { ...gw, key: e.target.value })} />
            </div>
            <div>
              <label className="text-xs text-gray-500">Secret</label>
              <input type="password" className="w-full border rounded-lg px-3 py-2 text-sm font-mono" value={gw.secret} onChange={(e) => onUpdate(gw.id, { ...gw, secret: e.target.value })} />
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => onUpdate(gw.id, { ...gw, status: gw.status === 'Active' ? 'Inactive' : 'Active' })} className={`flex-1 text-sm py-1.5 rounded-lg ${gw.status === 'Active' ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-green-50 text-green-600 hover:bg-green-100'}`}>
              {gw.status === 'Active' ? 'Deactivate' : 'Activate'}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function ShippingRateForm({ methods, onUpdate, onAdd }) {
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left px-4 py-3">Method</th>
              <th className="text-left px-4 py-3">Carrier</th>
              <th className="text-left px-4 py-3">Cost</th>
              <th className="text-left px-4 py-3">Free Over</th>
              <th className="text-left px-4 py-3">Est. Days</th>
              <th className="text-left px-4 py-3">COD</th>
              <th className="text-left px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {methods.map((m) => (
              <tr key={m.id} className="border-t hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{m.name}</td>
                <td className="px-4 py-3">{m.carrier}</td>
                <td className="px-4 py-3">{currency(m.cost)}</td>
                <td className="px-4 py-3">{m.free_threshold > 0 ? currency(m.free_threshold) : 'Never'}</td>
                <td className="px-4 py-3">{m.est_days} days</td>
                <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded-full ${m.cod_available ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{m.cod_available ? 'Yes' : 'No'}</span></td>
                <td className="px-4 py-3"><button onClick={() => onUpdate(m.id)} className="text-blue-600 text-sm hover:underline">Edit</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button onClick={onAdd} className="bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700">+ Add Shipping Method</button>
    </div>
  );
}

function TaxRateForm({ taxes, onUpdate }) {
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left px-4 py-3">Tax Name</th>
              <th className="text-left px-4 py-3">State</th>
              <th className="text-left px-4 py-3">CGST</th>
              <th className="text-left px-4 py-3">SGST</th>
              <th className="text-left px-4 py-3">IGST</th>
              <th className="text-left px-4 py-3">Cess</th>
              <th className="text-left px-4 py-3">HSN</th>
              <th className="text-left px-4 py-3">Effective</th>
              <th className="text-left px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {taxes.map((t) => (
              <tr key={t.id} className="border-t hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{t.name}</td>
                <td className="px-4 py-3">{t.state}</td>
                <td className="px-4 py-3">{t.cgst}%</td>
                <td className="px-4 py-3">{t.sgst}%</td>
                <td className="px-4 py-3">{t.igst}%</td>
                <td className="px-4 py-3">{t.cess}%</td>
                <td className="px-4 py-3 font-mono text-xs">{t.hsn}</td>
                <td className="px-4 py-3 font-medium">{t.cgst + t.sgst + t.igst + t.cess}%</td>
                <td className="px-4 py-3"><button onClick={() => onUpdate(t.id)} className="text-blue-600 text-sm hover:underline">Edit</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="bg-blue-50 rounded-xl p-4">
        <h4 className="font-semibold text-blue-800 mb-2">GST Calculation Preview</h4>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="bg-white rounded-lg p-3"><p className="text-gray-500">For ₹1,000 product in Maharashtra</p><p className="font-bold mt-1">CGST: ₹{((1000 * 2.5) / 100).toFixed(2)} + SGST: ₹{((1000 * 2.5) / 100).toFixed(2)} = Total ₹{((1000 * 5) / 100).toFixed(2)}</p></div>
          <div className="bg-white rounded-lg p-3"><p className="text-gray-500">For ₹1,000 inter-state</p><p className="font-bold mt-1">IGST: ₹{((1000 * 5) / 100).toFixed(2)} = Total ₹{((1000 * 5) / 100).toFixed(2)}</p></div>
        </div>
      </div>
    </div>
  );
}

function CouponForm({ coupons, onUpdate }) {
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left px-4 py-3">Code</th>
              <th className="text-left px-4 py-3">Name</th>
              <th className="text-left px-4 py-3">Type</th>
              <th className="text-left px-4 py-3">Value</th>
              <th className="text-left px-4 py-3">Min Order</th>
              <th className="text-left px-4 py-3">Usage</th>
              <th className="text-left px-4 py-3">Valid</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-left px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {coupons.map((c) => (
              <tr key={c.id} className="border-t hover:bg-gray-50">
                <td className="px-4 py-3 font-mono font-bold text-blue-600">{c.code}</td>
                <td className="px-4 py-3">{c.name}</td>
                <td className="px-4 py-3"><span className="text-xs px-2 py-0.5 rounded-full bg-gray-100">{c.type === 'pct' ? 'Percentage' : 'Flat'}</span></td>
                <td className="px-4 py-3">{c.type === 'pct' ? c.value + '%' : currency(c.value)}</td>
                <td className="px-4 py-3">{c.min_order > 0 ? currency(c.min_order) : '-'}</td>
                <td className="px-4 py-3">{c.used}/{c.usage_limit}</td>
                <td className="px-4 py-3 text-xs">{fmtDate(c.valid_from)} - {fmtDate(c.valid_to)}</td>
                <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded-full ${c.status === 'Active' ? 'bg-green-100 text-green-700' : c.status === 'Expired' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>{c.status}</span></td>
                <td className="px-4 py-3"><button onClick={() => onUpdate(c.id)} className="text-blue-600 text-sm hover:underline">Edit</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ReturnDetail({ returnItem, onClose, onUpdateStatus }) {
  const statusColors = { 'Pending': 'bg-yellow-100 text-yellow-700', 'Approved': 'bg-green-100 text-green-700', 'Rejected': 'bg-red-100 text-red-700', 'Refunded': 'bg-blue-100 text-blue-700' };
  return (
    <div className="fixed inset-y-0 right-0 w-full max-w-xl bg-white shadow-2xl z-50 overflow-y-auto">
      <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
        <h3 className="text-lg font-bold text-gray-800">Return {returnItem.id}</h3>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
      </div>
      <div className="p-6 space-y-6">
        <div className="flex flex-wrap gap-2">
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${statusColors[returnItem.status] || 'bg-gray-100 text-gray-700'}`}>{returnItem.status}</span>
          <span className="px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-700">Refund: {currency(returnItem.refund_amount)}</span>
        </div>
        <div className="bg-gray-50 rounded-lg p-3 text-sm space-y-1">
          <p><span className="text-gray-500">Order:</span> {returnItem.order_id}</p>
          <p><span className="text-gray-500">Customer:</span> {returnItem.customer}</p>
          <p><span className="text-gray-500">Reason:</span> {returnItem.reason}</p>
        </div>
        <div>
          <h4 className="font-semibold text-gray-800 mb-2">Items</h4>
          {returnItem.items.map((item, i) => (
            <div key={i} className="flex justify-between bg-gray-50 rounded-lg px-3 py-2 text-sm mb-2">
              <span>{item.name} x{item.qty}</span>
              <span className="font-medium">{currency(item.price * item.qty)}</span>
            </div>
          ))}
        </div>
        <div>
          <h4 className="font-semibold text-gray-800 mb-3">Timeline</h4>
          <div className="space-y-3">
            {returnItem.timeline.map((entry, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className={`w-3 h-3 rounded-full mt-1 ${i === returnItem.timeline.length - 1 ? 'bg-blue-600' : 'bg-gray-300'}`}></div>
                <div>
                  <p className="text-sm font-medium text-gray-700">{entry.status}</p>
                  <p className="text-xs text-gray-400">{entry.date}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="flex gap-2">
          {returnItem.status === 'Pending' && (
            <>
              <button onClick={() => onUpdateStatus(returnItem.id, 'Approved')} className="flex-1 bg-green-600 text-white text-sm py-2 rounded-lg hover:bg-green-700">Approve</button>
              <button onClick={() => onUpdateStatus(returnItem.id, 'Rejected')} className="flex-1 bg-red-600 text-white text-sm py-2 rounded-lg hover:bg-red-700">Reject</button>
            </>
          )}
          {returnItem.status === 'Approved' && (
            <button onClick={() => onUpdateStatus(returnItem.id, 'Refunded')} className="w-full bg-blue-600 text-white text-sm py-2 rounded-lg hover:bg-blue-700">Process Refund ({currency(returnItem.refund_amount)})</button>
          )}
        </div>
      </div>
    </div>
  );
}

function ReviewModeration({ reviews, onUpdate }) {
  const [tab, setTab] = useState('pending');
  const filtered = useMemo(() => reviews.filter((r) => tab === 'all' || r.status === tab), [reviews, tab]);

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {['pending', 'approved', 'all'].map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === t ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
            {t === 'all' ? 'All Reviews' : t === 'pending' ? `Pending (${reviews.filter(r => r.status === 'pending').length})` : `Approved (${reviews.filter(r => r.status === 'approved').length})`}
          </button>
        ))}
      </div>
      <div className="space-y-3">
        {filtered.map((review) => (
          <div key={review.id} className="bg-white rounded-xl border p-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-yellow-500 text-sm">{starStr(review.rating)}</span>
                  <span className="text-sm font-semibold text-gray-800">{review.title}</span>
                </div>
                <p className="text-sm text-gray-600 mb-2">{review.text}</p>
                <div className="flex flex-wrap gap-3 text-xs text-gray-500">
                  <span>{review.customer}</span>
                  <span>·</span>
                  <span>{review.product_name}</span>
                  <span>·</span>
                  <span>{fmtDate(review.date)}</span>
                </div>
              </div>
              <div className="flex gap-1 ml-4">
                {review.status === 'pending' && (
                  <>
                    <button onClick={() => onUpdate(review.id, 'approved')} className="bg-green-50 text-green-600 text-xs px-3 py-1.5 rounded-lg hover:bg-green-100">Approve</button>
                    <button onClick={() => onUpdate(review.id, 'rejected')} className="bg-red-50 text-red-600 text-xs px-3 py-1.5 rounded-lg hover:bg-red-100">Reject</button>
                  </>
                )}
                {review.status === 'approved' && (
                  <button onClick={() => onUpdate(review.id, 'rejected')} className="bg-red-50 text-red-600 text-xs px-3 py-1.5 rounded-lg hover:bg-red-100">Unpublish</button>
                )}
                <button onClick={() => onUpdate(review.id, 'deleted')} className="bg-gray-50 text-gray-600 text-xs px-3 py-1.5 rounded-lg hover:bg-gray-100">Delete</button>
              </div>
            </div>
          </div>
        ))}
        {filtered.length === 0 && <p className="text-center text-gray-400 py-8">No reviews in this category.</p>}
      </div>
    </div>
  );
}

function CouponCreateForm({ coupon, onSave, onCancel }) {
  const blank = { code: '', name: '', type: 'flat', value: '', min_order: 0, max_discount: 0, usage_limit: 100, valid_from: '', valid_to: '', status: 'Active' };
  const [form, setForm] = useState(coupon || { ...blank });
  useEffect(() => { setForm(coupon || { ...blank }); }, [coupon]);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h3 className="text-lg font-bold text-gray-800">{coupon ? 'Edit Coupon' : 'Create Coupon'}</h3>
          <button onClick={onCancel} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Coupon Code *</label>
              <input className="w-full border rounded-lg px-3 py-2 text-sm uppercase" value={form.code} onChange={(e) => set('code', e.target.value.toUpperCase())} placeholder="e.g., SAVE20" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
              <input className="w-full border rounded-lg px-3 py-2 text-sm" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Display name" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
              <select className="w-full border rounded-lg px-3 py-2 text-sm" value={form.type} onChange={(e) => set('type', e.target.value)}>
                <option value="flat">Flat Amount</option>
                <option value="pct">Percentage</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Value {form.type === 'pct' ? '(%)' : '(₹)'}</label>
              <input type="number" className="w-full border rounded-lg px-3 py-2 text-sm" value={form.value} onChange={(e) => set('value', e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Min Order (₹)</label>
              <input type="number" className="w-full border rounded-lg px-3 py-2 text-sm" value={form.min_order} onChange={(e) => set('min_order', e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Max Discount (₹)</label>
              <input type="number" className="w-full border rounded-lg px-3 py-2 text-sm" value={form.max_discount} onChange={(e) => set('max_discount', e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Usage Limit</label>
              <input type="number" className="w-full border rounded-lg px-3 py-2 text-sm" value={form.usage_limit} onChange={(e) => set('usage_limit', e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select className="w-full border rounded-lg px-3 py-2 text-sm" value={form.status} onChange={(e) => set('status', e.target.value)}>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
                <option value="Scheduled">Scheduled</option>
                <option value="Expired">Expired</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Valid From</label>
              <input type="date" className="w-full border rounded-lg px-3 py-2 text-sm" value={form.valid_from} onChange={(e) => set('valid_from', e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Valid To</label>
              <input type="date" className="w-full border rounded-lg px-3 py-2 text-sm" value={form.valid_to} onChange={(e) => set('valid_to', e.target.value)} />
            </div>
          </div>
        </div>
        <div className="px-6 py-4 border-t flex justify-end gap-3">
          <button onClick={onCancel} className="px-4 py-2 text-sm text-gray-600 border rounded-lg">Cancel</button>
          <button onClick={() => onSave(form)} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">{coupon ? 'Update' : 'Create'} Coupon</button>
        </div>
      </div>
    </div>
  );
}

function ShippingFormModal({ method, onSave, onCancel }) {
  const blank = { name: '', carrier: '', cost: '', free_threshold: '', est_days: '', cod_available: false };
  const [form, setForm] = useState(method || { ...blank });
  useEffect(() => { setForm(method || { ...blank }); }, [method]);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h3 className="text-lg font-bold text-gray-800">{method ? 'Edit Shipping Method' : 'Add Shipping Method'}</h3>
          <button onClick={onCancel} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Method Name *</label><input className="w-full border rounded-lg px-3 py-2 text-sm" value={form.name} onChange={(e) => set('name', e.target.value)} /></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Carrier *</label><input className="w-full border rounded-lg px-3 py-2 text-sm" value={form.carrier} onChange={(e) => set('carrier', e.target.value)} /></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Cost (₹)</label><input type="number" className="w-full border rounded-lg px-3 py-2 text-sm" value={form.cost} onChange={(e) => set('cost', e.target.value)} /></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Free Over (₹)</label><input type="number" className="w-full border rounded-lg px-3 py-2 text-sm" value={form.free_threshold} onChange={(e) => set('free_threshold', e.target.value)} /></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Est. Days</label><input className="w-full border rounded-lg px-3 py-2 text-sm" value={form.est_days} onChange={(e) => set('est_days', e.target.value)} placeholder="e.g., 3-5" /></div>
            <div className="flex items-center gap-2 pt-6"><input type="checkbox" checked={form.cod_available} onChange={(e) => set('cod_available', e.target.checked)} /><label className="text-sm text-gray-700">COD Available</label></div>
          </div>
        </div>
        <div className="px-6 py-4 border-t flex justify-end gap-3">
          <button onClick={onCancel} className="px-4 py-2 text-sm text-gray-600 border rounded-lg">Cancel</button>
          <button onClick={() => onSave(form)} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">{method ? 'Update' : 'Add'} Method</button>
        </div>
      </div>
    </div>
  );
}

function TaxFormModal({ tax, onSave, onCancel }) {
  const blank = { name: '', state: '', cgst: 0, sgst: 0, igst: 0, cess: 0, hsn: '' };
  const [form, setForm] = useState(tax || { ...blank });
  useEffect(() => { setForm(tax || { ...blank }); }, [tax]);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const effective = form.cgst + form.sgst + form.igst + form.cess;
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h3 className="text-lg font-bold text-gray-800">{tax ? 'Edit Tax Rate' : 'Add Tax Rate'}</h3>
          <button onClick={onCancel} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Tax Name *</label><input className="w-full border rounded-lg px-3 py-2 text-sm" value={form.name} onChange={(e) => set('name', e.target.value)} /></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">State / Region *</label><input className="w-full border rounded-lg px-3 py-2 text-sm" value={form.state} onChange={(e) => set('state', e.target.value)} /></div>
          </div>
          <div className="grid grid-cols-4 gap-3">
            <div><label className="block text-xs text-gray-500 mb-1">CGST %</label><input type="number" step="0.1" className="w-full border rounded-lg px-3 py-2 text-sm" value={form.cgst} onChange={(e) => set('cgst', Number(e.target.value))} /></div>
            <div><label className="block text-xs text-gray-500 mb-1">SGST %</label><input type="number" step="0.1" className="w-full border rounded-lg px-3 py-2 text-sm" value={form.sgst} onChange={(e) => set('sgst', Number(e.target.value))} /></div>
            <div><label className="block text-xs text-gray-500 mb-1">IGST %</label><input type="number" step="0.1" className="w-full border rounded-lg px-3 py-2 text-sm" value={form.igst} onChange={(e) => set('igst', Number(e.target.value))} /></div>
            <div><label className="block text-xs text-gray-500 mb-1">Cess %</label><input type="number" step="0.1" className="w-full border rounded-lg px-3 py-2 text-sm" value={form.cess} onChange={(e) => set('cess', Number(e.target.value))} /></div>
          </div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">HSN Code</label><input className="w-full border rounded-lg px-3 py-2 text-sm" value={form.hsn} onChange={(e) => set('hsn', e.target.value)} placeholder="e.g., 8517" /></div>
          <div className="bg-blue-50 rounded-lg p-3 text-center">
            <p className="text-sm text-blue-700">Effective Tax Rate: <span className="font-bold text-lg">{effective}%</span></p>
          </div>
        </div>
        <div className="px-6 py-4 border-t flex justify-end gap-3">
          <button onClick={onCancel} className="px-4 py-2 text-sm text-gray-600 border rounded-lg">Cancel</button>
          <button onClick={() => onSave(form)} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">{tax ? 'Update' : 'Add'} Rate</button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   MAIN COMPONENT
   ───────────────────────────────────────────────────────── */
export default function EcommercePanel() {
  const [view, setView] = useState('products');
  const [products, setProducts] = useState(MOCK_PRODUCTS);
  const [orders, setOrders] = useState(MOCK_ORDERS);
  const [categories, setCategories] = useState(MOCK_CATEGORIES);
  const [coupons, setCoupons] = useState(MOCK_COUPONS);
  const [returns, setReturns] = useState(MOCK_RETURNS);
  const [reviews, setReviews] = useState(MOCK_REVIEWS);
  const [gateways, setGateways] = useState(MOCK_GATEWAYS);
  const [shippingMethods, setShippingMethods] = useState(MOCK_SHIPPING);
  const [taxes, setTaxes] = useState(MOCK_TAXES);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [showProductForm, setShowProductForm] = useState(false);
  const [industry, setIndustry] = useState('General');
  const [showCatForm, setShowCatForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [showCouponForm, setShowCouponForm] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState(null);
  const [showShippingForm, setShowShippingForm] = useState(false);
  const [editingShipping, setEditingShipping] = useState(null);
  const [showTaxForm, setShowTaxForm] = useState(false);
  const [editingTax, setEditingTax] = useState(null);
  const [selectedReturn, setSelectedReturn] = useState(null);
  const [orderFilters, setOrderFilters] = useState({ status: '', payment_method: '', industry: '', date_from: '', date_to: '' });
  const [validateCode, setValidateCode] = useState('');
  const [validateResult, setValidateResult] = useState(null);

  const navItems = [
    { key: 'products', label: 'Products', icon: '📦' },
    { key: 'orders', label: 'Orders', icon: '📋' },
    { key: 'categories', label: 'Categories', icon: '📁' },
    { key: 'cart', label: 'Carts', icon: '🛒' },
    { key: 'coupons', label: 'Coupons', icon: '🎫' },
    { key: 'returns', label: 'Returns', icon: '↩️' },
    { key: 'reviews', label: 'Reviews', icon: '⭐' },
    { key: 'shipping', label: 'Shipping', icon: '🚚' },
    { key: 'tax', label: 'Tax', icon: '🧾' },
    { key: 'payments', label: 'Payments', icon: '💳' },
    { key: 'inventory', label: 'Inventory', icon: '📊' },
    { key: 'settings', label: 'Settings', icon: '⚙️' },
  ];

  const saveProduct = (form) => {
    if (form.id) {
      setProducts((ps) => ps.map((p) => p.id === form.id ? { ...p, ...form, price: Number(form.price), sale_price: Number(form.sale_price), stock: Number(form.stock), low_stock_threshold: Number(form.low_stock_threshold) } : p));
    } else {
      const newP = { ...form, id: 'p' + Date.now(), price: Number(form.price), sale_price: Number(form.sale_price), stock: Number(form.stock), low_stock_threshold: Number(form.low_stock_threshold) };
      setProducts((ps) => [...ps, newP]);
    }
    setShowProductForm(false);
    setEditingProduct(null);
  };

  const deleteProduct = (id) => { if (confirm('Delete this product?')) setProducts((ps) => ps.filter((p) => p.id !== id)); };

  const saveCategory = (form) => {
    if (form.id) {
      setCategories((cs) => cs.map((c) => c.id === form.id ? form : c));
    } else {
      setCategories((cs) => [...cs, { ...form, id: 'c' + Date.now() }]);
    }
    setShowCatForm(false);
    setEditingCategory(null);
  };

  const deleteCategory = (id) => { if (confirm('Delete this category? Sub-categories will become root categories.')) { setCategories((cs) => cs.map((c) => c.parent === id ? { ...c, parent: null } : c)); setCategories((cs) => cs.filter((c) => c.id !== id)); } };

  const saveCoupon = (form) => {
    if (form.id) {
      setCoupons((cs) => cs.map((c) => c.id === form.id ? form : c));
    } else {
      setCoupons((cs) => [...cs, { ...form, id: 'cp' + Date.now(), used: 0 }]);
    }
    setShowCouponForm(false);
    setEditingCoupon(null);
  };

  const saveShipping = (form) => {
    if (form.id) {
      setShippingMethods((m) => m.map((x) => x.id === form.id ? { ...x, ...form, cost: Number(form.cost), free_threshold: Number(form.free_threshold) } : x));
    } else {
      setShippingMethods((m) => [...m, { ...form, id: 'sh' + Date.now(), cost: Number(form.cost), free_threshold: Number(form.free_threshold) }]);
    }
    setShowShippingForm(false);
    setEditingShipping(null);
  };

  const saveTax = (form) => {
    if (form.id) {
      setTaxes((ts) => ts.map((t) => t.id === form.id ? { ...t, ...form, cgst: Number(form.cgst), sgst: Number(form.sgst), igst: Number(form.igst), cess: Number(form.cess) } : t));
    } else {
      setTaxes((ts) => [...ts, { ...form, id: 'tx' + Date.now(), cgst: Number(form.cgst), sgst: Number(form.sgst), igst: Number(form.igst), cess: Number(form.cess) }]);
    }
    setShowTaxForm(false);
    setEditingTax(null);
  };

  const updateGateway = (id, data) => { setGateways((g) => g.map((x) => x.id === id ? data : x)); };

  const updateReviewStatus = (id, status) => { if (status === 'deleted') { setReviews((r) => r.filter((x) => x.id !== id)); } else { setReviews((r) => r.map((x) => x.id === id ? { ...x, status } : x)); } };

  const updateReturnStatus = (id, status) => { setReturns((r) => r.map((x) => x.id === id ? { ...x, status, timeline: [...x.timeline, { status, date: new Date().toLocaleString('en-IN') }] } : x)); setSelectedReturn(null); };

  const updateOrderStatus = (id, status) => { setOrders((o) => o.map((x) => x.id === id ? { ...x, status, timeline: [...x.timeline, { status, date: new Date().toLocaleString('en-IN') }] } : x)); };

  const addOrderNote = (id, note) => { setOrders((o) => o.map((x) => x.id === id ? { ...x, notes: note } : x)); };

  const filteredOrders = useMemo(() => {
    let list = [...orders];
    if (orderFilters.status) list = list.filter((o) => o.status === orderFilters.status);
    if (orderFilters.payment_method) list = list.filter((o) => o.payment_method === orderFilters.payment_method);
    if (orderFilters.date_from) list = list.filter((o) => o.date >= orderFilters.date_from);
    if (orderFilters.date_to) list = list.filter((o) => o.date <= orderFilters.date_to);
    return list.sort((a, b) => b.date.localeCompare(a.date));
  }, [orders, orderFilters]);

  const validateCoupon = () => {
    const found = coupons.find((c) => c.code === validateCode.trim().toUpperCase());
    if (!found) { setValidateResult({ valid: false, message: 'Coupon not found.' }); }
    else if (found.status !== 'Active') { setValidateResult({ valid: false, message: `Coupon is ${found.status}.` }); }
    else if (new Date() < new Date(found.valid_from)) { setValidateResult({ valid: false, message: 'Coupon not yet valid.' }); }
    else if (new Date() > new Date(found.valid_to)) { setValidateResult({ valid: false, message: 'Coupon expired.' }); }
    else { setValidateResult({ valid: true, coupon: found, message: `Valid! ${found.type === 'pct' ? found.value + '% off' : currency(found.value) + ' off'}. Min order: ${found.min_order > 0 ? currency(found.min_order) : 'None'}.` }); }
  };

  const lowStockProducts = useMemo(() => products.filter((p) => p.stock <= (p.low_stock_threshold || 20)), [products]);

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="flex h-screen">
        {/* Sidebar */}
        <aside className="w-56 bg-white border-r flex flex-col shrink-0">
          <div className="px-4 py-4 border-b">
            <h2 className="text-lg font-bold text-gray-800">E-Commerce</h2>
            <p className="text-xs text-gray-500">Management Panel</p>
          </div>
          <nav className="flex-1 overflow-y-auto py-2">
            {navItems.map((item) => (
              <button key={item.key} onClick={() => setView(item.key)} className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${view === item.key ? 'bg-blue-50 text-blue-700 border-r-2 border-blue-600 font-medium' : 'text-gray-600 hover:bg-gray-50'}`}>
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
          <div className="px-4 py-3 border-t">
            <select className="w-full border rounded-lg px-3 py-2 text-xs" value={industry} onChange={(e) => setIndustry(e.target.value)}>
              {INDUSTRIES.map((ind) => <option key={ind} value={ind}>{ind}</option>)}
            </select>
            <p className="text-xs text-gray-400 mt-1">Industry Mode</p>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-6">
          <header className="mb-6">
            <h1 className="text-2xl font-bold text-gray-800">{navItems.find((n) => n.key === view)?.label}</h1>
            <p className="text-sm text-gray-500 mt-1">Manage your {view.toLowerCase()}</p>
          </header>

          {/* Products View */}
          {view === 'products' && (
            <div>
              <div className="bg-white rounded-xl border p-4 mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-gray-800">{products.length} Products</h3>
                  <p className="text-xs text-gray-500">{products.filter((p) => p.stock <= 0).length} out of stock, {products.filter((p) => p.stock > 0 && p.stock <= (p.low_stock_threshold || 20)).length} low stock</p>
                </div>
                <div className="flex gap-2">
                  <select className="border rounded-lg px-3 py-2 text-sm"><option>Bulk Actions</option><option>Export CSV</option><option>Delete Selected</option></select>
                  <button onClick={() => { setEditingProduct(null); setShowProductForm(true); }} className="bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700">+ Add Product</button>
                </div>
              </div>
              <ProductGrid products={products} categories={categories} onProductClick={(p) => { setSelectedProduct(p); setEditingProduct(p); setShowProductForm(true); }} onEditProduct={(p) => { setEditingProduct(p); setShowProductForm(true); }} />
            </div>
          )}

          {/* Orders View */}
          {view === 'orders' && (
            <div className="space-y-4">
              <div className="bg-white rounded-xl border p-4 flex flex-wrap gap-3">
                <select className="border rounded-lg px-3 py-2 text-sm" value={orderFilters.status} onChange={(e) => setOrderFilters((f) => ({ ...f, status: e.target.value }))}>
                  <option value="">All Status</option>
                  {['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <select className="border rounded-lg px-3 py-2 text-sm" value={orderFilters.payment_method} onChange={(e) => setOrderFilters((f) => ({ ...f, payment_method: e.target.value }))}>
                  <option value="">All Payment</option>
                  {['Razorpay', 'Stripe', 'PayU', 'Cashfree', 'PayPal'].map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
                <input type="date" className="border rounded-lg px-3 py-2 text-sm" value={orderFilters.date_from} onChange={(e) => setOrderFilters((f) => ({ ...f, date_from: e.target.value }))} />
                <input type="date" className="border rounded-lg px-3 py-2 text-sm" value={orderFilters.date_to} onChange={(e) => setOrderFilters((f) => ({ ...f, date_to: e.target.value }))} />
                <span className="text-sm text-gray-500 self-center">{filteredOrders.length} orders</span>
              </div>
              <div className="bg-white rounded-xl border overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left px-4 py-3">Order #</th>
                      <th className="text-left px-4 py-3">Customer</th>
                      <th className="text-left px-4 py-3">Date</th>
                      <th className="text-left px-4 py-3">Items</th>
                      <th className="text-left px-4 py-3">Total</th>
                      <th className="text-left px-4 py-3">Status</th>
                      <th className="text-left px-4 py-3">Payment</th>
                      <th className="text-left px-4 py-3">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((order) => {
                      const statusColor = { 'Pending': 'bg-gray-100 text-gray-700', 'Processing': 'bg-blue-100 text-blue-700', 'Shipped': 'bg-yellow-100 text-yellow-700', 'Delivered': 'bg-green-100 text-green-700', 'Cancelled': 'bg-red-100 text-red-700' };
                      return (
                        <tr key={order.id} className="border-t hover:bg-gray-50 cursor-pointer" onClick={() => setSelectedOrder(order)}>
                          <td className="px-4 py-3 font-mono font-medium text-blue-600">{order.id}</td>
                          <td className="px-4 py-3">{order.customer}</td>
                          <td className="px-4 py-3">{fmtDate(order.date)}</td>
                          <td className="px-4 py-3">{order.items.length} items</td>
                          <td className="px-4 py-3 font-medium">{currency(order.total)}</td>
                          <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded-full ${statusColor[order.status] || 'bg-gray-100 text-gray-700'}`}>{order.status}</span></td>
                          <td className="px-4 py-3">{order.payment_method} <span className="text-xs text-gray-400">({order.payment_status})</span></td>
                          <td className="px-4 py-3"><button className="text-blue-600 text-sm hover:underline">View</button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {filteredOrders.length === 0 && <p className="text-center text-gray-400 py-8">No orders match the filters.</p>}
              </div>
            </div>
          )}

          {/* Categories View */}
          {view === 'categories' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white rounded-xl border p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-gray-800">Category Tree</h3>
                  <button onClick={() => { setEditingCategory(null); setShowCatForm(true); }} className="bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700">+ Add Root Category</button>
                </div>
                <CategoryTree categories={categories} onEdit={(cat) => { setEditingCategory(cat); setShowCatForm(true); }} onDelete={deleteCategory} onAdd={(parentId) => { setEditingCategory({ parent: parentId }); setShowCatForm(true); }} />
              </div>
              <div className="bg-blue-50 rounded-xl p-4">
                <h4 className="font-semibold text-blue-800 mb-3">Category Stats</h4>
                <div className="space-y-2 text-sm">
                  <div className="bg-white rounded-lg p-3"><p className="text-gray-500">Total Categories</p><p className="text-2xl font-bold">{categories.length}</p></div>
                  <div className="bg-white rounded-lg p-3"><p className="text-gray-500">Root Categories</p><p className="text-2xl font-bold">{categories.filter((c) => !c.parent).length}</p></div>
                  <div className="bg-white rounded-lg p-3"><p className="text-gray-500">Sub-Categories</p><p className="text-2xl font-bold">{categories.filter((c) => c.parent).length}</p></div>
                </div>
              </div>
            </div>
          )}

          {/* Cart View */}
          {view === 'cart' && (
            <div>
              <div className="bg-white rounded-xl border p-4 mb-4">
                <h3 className="font-semibold text-gray-800">Active Shopping Carts</h3>
                <p className="text-xs text-gray-500 mt-1">Viewing carts across all active sessions</p>
              </div>
              <CartView carts={[
                { id: 'cart1', customer: 'Rahul Sharma', items_count: 3, total: 5697, created: '2025-01-26', status: 'Active' },
                { id: 'cart2', customer: 'Priya Patel', items_count: 1, total: 899, created: '2025-01-26', status: 'Active' },
                { id: 'cart3', customer: 'Amit Kumar', items_count: 5, total: 8497, created: '2025-01-25', status: 'Abandoned' },
              ]} />
            </div>
          )}

          {/* Coupons View */}
          {view === 'coupons' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-semibold text-gray-800">{coupons.length} Coupons</h3>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => { setEditingCoupon(null); setShowCouponForm(true); }} className="bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700">+ Create Coupon</button>
                </div>
              </div>
              <CouponForm coupons={coupons} onUpdate={(id) => { const c = coupons.find((x) => x.id === id); setEditingCoupon(c); setShowCouponForm(true); }} />
              <div className="bg-white rounded-xl border p-4">
                <h4 className="font-semibold text-gray-800 mb-3">Validate Coupon</h4>
                <div className="flex gap-3">
                  <input className="flex-1 border rounded-lg px-3 py-2 text-sm uppercase" placeholder="Enter coupon code" value={validateCode} onChange={(e) => setValidateCode(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && validateCoupon()} />
                  <button onClick={validateCoupon} className="bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700">Validate</button>
                </div>
                {validateResult && (
                  <div className={`mt-3 p-3 rounded-lg text-sm ${validateResult.valid ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                    <p className="font-medium">{validateResult.valid ? '✓ Valid Coupon' : '✗ Invalid'}</p>
                    <p>{validateResult.message}</p>
                    {validateResult.coupon && <p className="text-xs mt-1">Usage: {validateResult.coupon.used}/{validateResult.coupon.usage_limit} | Valid until {fmtDate(validateResult.coupon.valid_to)}</p>}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Returns View */}
          {view === 'returns' && (
            <div className="space-y-4">
              <h3 className="font-semibold text-gray-800">{returns.length} Returns</h3>
              <div className="bg-white rounded-xl border overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left px-4 py-3">Return #</th>
                      <th className="text-left px-4 py-3">Order</th>
                      <th className="text-left px-4 py-3">Customer</th>
                      <th className="text-left px-4 py-3">Reason</th>
                      <th className="text-left px-4 py-3">Status</th>
                      <th className="text-left px-4 py-3">Refund</th>
                      <th className="text-left px-4 py-3">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {returns.map((r) => (
                      <tr key={r.id} className="border-t hover:bg-gray-50 cursor-pointer" onClick={() => setSelectedReturn(r)}>
                        <td className="px-4 py-3 font-mono font-medium text-blue-600">{r.id}</td>
                        <td className="px-4 py-3">{r.order_id}</td>
                        <td className="px-4 py-3">{r.customer}</td>
                        <td className="px-4 py-3 max-w-[200px] truncate">{r.reason}</td>
                        <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded-full ${r.status === 'Pending' ? 'bg-yellow-100 text-yellow-700' : r.status === 'Approved' ? 'bg-green-100 text-green-700' : r.status === 'Refunded' ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'}`}>{r.status}</span></td>
                        <td className="px-4 py-3 font-medium">{currency(r.refund_amount)}</td>
                        <td className="px-4 py-3"><button className="text-blue-600 text-sm hover:underline">View</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Reviews View */}
          {view === 'reviews' && (
            <div>
              <div className="bg-white rounded-xl border p-4 mb-4">
                <h3 className="font-semibold text-gray-800">{reviews.length} Reviews ({reviews.filter((r) => r.status === 'pending').length} pending)</h3>
              </div>
              <ReviewModeration reviews={reviews} onUpdate={updateReviewStatus} />
            </div>
          )}

          {/* Shipping View */}
          {view === 'shipping' && (
            <div>
              <ShippingRateForm methods={shippingMethods} onUpdate={(id) => { const m = shippingMethods.find((x) => x.id === id); setEditingShipping(m); setShowShippingForm(true); }} onAdd={() => { setEditingShipping(null); setShowShippingForm(true); }} />
            </div>
          )}

          {/* Tax View */}
          {view === 'tax' && (
            <div>
              <div className="bg-white rounded-xl border p-4 mb-4 flex justify-between items-center">
                <h3 className="font-semibold text-gray-800">{taxes.length} Tax Rates</h3>
                <button onClick={() => { setEditingTax(null); setShowTaxForm(true); }} className="bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700">+ Add Tax Rate</button>
              </div>
              <TaxRateForm taxes={taxes} onUpdate={(id) => { const t = taxes.find((x) => x.id === id); setEditingTax(t); setShowTaxForm(true); }} />
            </div>
          )}

          {/* Payments View */}
          {view === 'payments' && (
            <div className="space-y-6">
              <h3 className="font-semibold text-gray-800">Payment Gateways</h3>
              <PaymentGatewayConfig gateways={gateways} onUpdate={updateGateway} />
              <div className="bg-white rounded-xl border overflow-hidden">
                <div className="px-4 py-3 border-b bg-gray-50"><h4 className="font-semibold text-gray-800">Recent Transactions</h4></div>
                <table className="w-full text-sm">
                  <thead><tr><th className="text-left px-4 py-2">Txn ID</th><th className="text-left px-4 py-2">Order</th><th className="text-left px-4 py-2">Gateway</th><th className="text-left px-4 py-2">Amount</th><th className="text-left px-4 py-2">Status</th><th className="text-left px-4 py-2">Date</th></tr></thead>
                  <tbody>
                    {orders.filter((o) => o.payment_status === 'Paid').map((o, i) => (
                      <tr key={i} className="border-t"><td className="px-4 py-2 font-mono text-xs">TXN-{Date.now() + i}</td><td className="px-4 py-2">{o.id}</td><td className="px-4 py-2">{o.payment_method}</td><td className="px-4 py-2 font-medium">{currency(o.total)}</td><td className="px-4 py-2"><span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700">Success</span></td><td className="px-4 py-2">{fmtDate(o.date)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Inventory View */}
          {view === 'inventory' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white rounded-xl border p-4"><p className="text-sm text-gray-500">Total Products</p><p className="text-2xl font-bold">{products.length}</p></div>
                <div className="bg-white rounded-xl border p-4"><p className="text-sm text-gray-500">Low Stock Alerts</p><p className="text-2xl font-bold text-yellow-600">{lowStockProducts.length}</p></div>
                <div className="bg-white rounded-xl border p-4"><p className="text-sm text-gray-500">Out of Stock</p><p className="text-2xl font-bold text-red-600">{products.filter((p) => p.stock <= 0).length}</p></div>
              </div>
              <div className="bg-white rounded-xl border overflow-hidden">
                <div className="px-4 py-3 border-b bg-gray-50"><h4 className="font-semibold text-gray-800">Stock Alerts</h4></div>
                <table className="w-full text-sm">
                  <thead><tr><th className="text-left px-4 py-3">Product</th><th className="text-left px-4 py-3">SKU</th><th className="text-left px-4 py-3">Current Stock</th><th className="text-left px-4 py-3">Threshold</th><th className="text-left px-4 py-3">Status</th></tr></thead>
                  <tbody>
                    {lowStockProducts.map((p) => (
                      <tr key={p.id} className="border-t hover:bg-gray-50">
                        <td className="px-4 py-3 font-medium">{p.name}</td>
                        <td className="px-4 py-3 font-mono text-xs">{p.sku}</td>
                        <td className="px-4 py-3 font-bold text-red-600">{p.stock}</td>
                        <td className="px-4 py-3">{p.low_stock_threshold}</td>
                        <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded-full ${p.stock <= 0 ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>{p.stock <= 0 ? 'Out of Stock' : 'Low Stock'}</span></td>
                      </tr>
                    ))}
                    {lowStockProducts.length === 0 && <tr><td colSpan="5" className="text-center text-gray-400 py-8">All products are well-stocked!</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Settings View */}
          {view === 'settings' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl border p-6 space-y-4">
                <h3 className="font-semibold text-gray-800">General Settings</h3>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Default Currency</label><select className="w-full border rounded-lg px-3 py-2 text-sm"><option>INR (₹)</option><option>USD ($)</option><option>EUR (€)</option><option>GBP (£)</option></select></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Default Tax Class</label><select className="w-full border rounded-lg px-3 py-2 text-sm"><option>GST India</option><option>VAT</option><option>Sales Tax (US)</option><option>None</option></select></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Store Name</label><input className="w-full border rounded-lg px-3 py-2 text-sm" defaultValue="BookMe Store" /></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Store Email</label><input className="w-full border rounded-lg px-3 py-2 text-sm" defaultValue="store@bookme.com" /></div>
              </div>
              <div className="bg-white rounded-xl border p-6 space-y-4">
                <h3 className="font-semibold text-gray-800">Inventory Policy</h3>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Out of Stock Behavior</label><select className="w-full border rounded-lg px-3 py-2 text-sm"><option>Hide from shop</option><option>Allow backorders</option><option>Show but disable checkout</option></select></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Low Stock Alert Threshold (default)</label><input type="number" className="w-full border rounded-lg px-3 py-2 text-sm" defaultValue="20" /></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Auto-archive old orders</label><select className="w-full border rounded-lg px-3 py-2 text-sm"><option>After 12 months</option><option>After 6 months</option><option>Never</option></select></div>
                <div className="flex items-center gap-2"><input type="checkbox" defaultChecked /><label className="text-sm text-gray-700">Enable inventory sync across channels</label></div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Modals */}
      {showProductForm && <ProductForm product={editingProduct} categories={categories} onSave={saveProduct} onCancel={() => { setShowProductForm(false); setEditingProduct(null); }} industry={industry} />}
      {showCatForm && <CategoryFormModal category={editingCategory} onSave={saveCategory} onCancel={() => { setShowCatForm(false); setEditingCategory(null); }} />}
      {showCouponForm && <CouponCreateForm coupon={editingCoupon} onSave={saveCoupon} onCancel={() => { setShowCouponForm(false); setEditingCoupon(null); }} />}
      {showShippingForm && <ShippingFormModal method={editingShipping} onSave={saveShipping} onCancel={() => { setShowShippingForm(false); setEditingShipping(null); }} />}
      {showTaxForm && <TaxFormModal tax={editingTax} onSave={saveTax} onCancel={() => { setShowTaxForm(false); setEditingTax(null); }} />}
      {selectedOrder && <OrderDetail order={selectedOrder} onClose={() => setSelectedOrder(null)} onUpdateStatus={updateOrderStatus} onAddNote={addOrderNote} />}
      {selectedReturn && <ReturnDetail returnItem={selectedReturn} onClose={() => setSelectedReturn(null)} onUpdateStatus={updateReturnStatus} />}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   Category Form Modal (defined after main for reference)
   ───────────────────────────────────────────────────────── */
function CategoryFormModal({ category, onSave, onCancel }) {
  const blank = { name: '', slug: '', parent: null, description: '', icon: '📁', image: '' };
  const [form, setForm] = useState(category || { ...blank });
  useEffect(() => { setForm(category || { ...blank }); }, [category]);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h3 className="text-lg font-bold text-gray-800">{category ? 'Edit Category' : 'New Category'}</h3>
          <button onClick={onCancel} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>
        <div className="p-6 space-y-4">
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Name *</label><input className="w-full border rounded-lg px-3 py-2 text-sm" value={form.name} onChange={(e) => set('name', e.target.value)} /></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Slug</label><input className="w-full border rounded-lg px-3 py-2 text-sm" value={form.slug} onChange={(e) => set('slug', e.target.value.toLowerCase().replace(/\s+/g, '-'))} /></div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Parent Category</label>
            <select className="w-full border rounded-lg px-3 py-2 text-sm" value={form.parent || ''} onChange={(e) => set('parent', e.target.value || null)}>
              <option value="">None (Root)</option>
            </select>
          </div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Description</label><textarea className="w-full border rounded-lg px-3 py-2 text-sm h-20 resize-none" value={form.description} onChange={(e) => set('description', e.target.value)} /></div>
        </div>
        <div className="px-6 py-4 border-t flex justify-end gap-3">
          <button onClick={onCancel} className="px-4 py-2 text-sm text-gray-600 border rounded-lg">Cancel</button>
          <button onClick={() => onSave(form)} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">{category ? 'Update' : 'Create'} Category</button>
        </div>
      </div>
    </div>
  );
}
