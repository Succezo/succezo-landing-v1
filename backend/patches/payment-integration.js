/**
 * Payment Integration Patch
 * Multi-gateway: Stripe, PayPal, Razorpay, invoices, refunds, subscriptions, analytics
 */

module.exports = {
  async up(_, db) {
    // ── Payment Gateways ───────────────────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS payment_gateways (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL, -- 'stripe','paypal','razorpay','cashfree','paystack'
      display_name TEXT,
      status TEXT DEFAULT 'inactive', -- 'active','inactive','error'
      config_json TEXT, -- encrypted keys, webhook secrets
      supported_methods_json TEXT, -- ['card','bank_transfer','wallet','upi']
      supported_currencies_json TEXT, -- ['USD','EUR','INR',...]
      webhook_url TEXT,
      webhook_secret TEXT,
      last_synced_at DATETIME,
      error_message TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    await db.exec(`CREATE TABLE IF NOT EXISTS payment_methods (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER,
      gateway TEXT NOT NULL,
      gateway_customer_id TEXT, -- Stripe customer ID, PayPal payer ID
      type TEXT NOT NULL, -- 'card','bank_account','wallet','upi','apple_pay','google_pay'
      last_four TEXT, -- last 4 digits of card
      brand TEXT, -- 'visa','mastercard','amex'
      exp_month INTEGER,
      exp_year INTEGER,
      is_default INTEGER DEFAULT 0,
      is_verified INTEGER DEFAULT 0,
      billing_address_json TEXT,
      gateway_token TEXT, -- token for charging
      metadata_json TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Transactions ───────────────────────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS payment_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      gateway TEXT NOT NULL,
      gateway_txn_id TEXT,
      customer_id INTEGER,
      booking_id INTEGER,
      order_id INTEGER,
      invoice_id INTEGER,
      type TEXT NOT NULL, -- 'payment','refund','transfer','subscription','dispute'
      status TEXT NOT NULL, -- 'pending','processing','succeeded','failed','cancelled','refunded','disputed'
      amount_cents INTEGER NOT NULL,
      currency TEXT DEFAULT 'USD',
      fee_cents INTEGER DEFAULT 0,
      tax_cents INTEGER DEFAULT 0,
      net_cents INTEGER DEFAULT 0,
      payment_method_type TEXT, -- 'card','bank','wallet','cash'
      payment_method_last_four TEXT,
      description TEXT,
      metadata_json TEXT,
      gateway_response_json TEXT,
      error_code TEXT,
      error_message TEXT,
      processed_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Subscriptions / Recurring Payments ─────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS subscriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      plan_id TEXT NOT NULL,
      gateway TEXT NOT NULL,
      gateway_subscription_id TEXT,
      status TEXT NOT NULL, -- 'trialing','active','past_due','cancelled','expired','incomplete'
      current_period_start DATETIME,
      current_period_end DATETIME,
      cancel_at_period_end INTEGER DEFAULT 0,
      cancelled_at DATETIME,
      trial_end DATETIME,
      amount_cents INTEGER NOT NULL,
      currency TEXT DEFAULT 'USD',
      interval TEXT DEFAULT 'month', -- 'day','week','month','year'
      interval_count INTEGER DEFAULT 1,
      metadata_json TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    await db.exec(`CREATE TABLE IF NOT EXISTS subscription_invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      subscription_id INTEGER NOT NULL,
      gateway_invoice_id TEXT,
      status TEXT NOT NULL, -- 'draft','open','paid','void','uncollectible'
      amount_cents INTEGER NOT NULL,
      currency TEXT DEFAULT 'USD',
      due_date DATETIME,
      paid_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Refunds ────────────────────────────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS refunds (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      gateway TEXT NOT NULL,
      gateway_refund_id TEXT,
      transaction_id INTEGER NOT NULL,
      customer_id INTEGER,
      amount_cents INTEGER NOT NULL,
      currency TEXT DEFAULT 'USD',
      reason TEXT, -- 'requested_by_customer','duplicate','fraudulent','other'
      description TEXT,
      status TEXT DEFAULT 'pending', -- 'pending','succeeded','failed','cancelled'
      metadata_json TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      processed_at DATETIME
    )`);

    // ── Invoices ───────────────────────────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      booking_id INTEGER,
      order_id INTEGER,
      subscription_id INTEGER,
      invoice_number TEXT UNIQUE NOT NULL,
      status TEXT NOT NULL, -- 'draft','sent','paid','overdue','cancelled'
      subtotal_cents INTEGER NOT NULL,
      tax_cents INTEGER DEFAULT 0,
      discount_cents INTEGER DEFAULT 0,
      total_cents INTEGER NOT NULL,
      currency TEXT DEFAULT 'USD',
      due_date DATETIME,
      paid_at DATETIME,
      payment_method TEXT,
      items_json TEXT, -- line items
      billing_address_json TEXT,
      notes TEXT,
      pdf_url TEXT,
      sent_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Payment Plans / Installments ───────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS payment_plans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      booking_id INTEGER,
      name TEXT NOT NULL,
      status TEXT DEFAULT 'active', -- 'active','completed','cancelled'
      total_amount_cents INTEGER NOT NULL,
      currency TEXT DEFAULT 'USD',
      installments_json TEXT, -- [{amount, due_date, status}]
      paid_amount_cents INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Disputes / Chargebacks ─────────────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS payment_disputes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      gateway TEXT NOT NULL,
      gateway_dispute_id TEXT,
      transaction_id INTEGER NOT NULL,
      customer_id INTEGER,
      amount_cents INTEGER NOT NULL,
      currency TEXT DEFAULT 'USD',
      reason TEXT,
      status TEXT DEFAULT 'needs_response', -- 'needs_response','under_review','won','lost'
      evidence_json TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      resolved_at DATETIME
    )`);

    // ── Receipts ───────────────────────────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS payment_receipts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      transaction_id INTEGER NOT NULL,
      customer_id INTEGER NOT NULL,
      receipt_number TEXT UNIQUE NOT NULL,
      amount_cents INTEGER NOT NULL,
      currency TEXT DEFAULT 'USD',
      payment_method TEXT,
      pdf_url TEXT,
      emailed INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Seed Default Gateways ──────────────────────────────
    const gateways = [
      { name: 'stripe', display_name: 'Stripe', supported_methods: ['card','apple_pay','google_pay','link'], supported_currencies: ['USD','EUR','GBP','INR','AUD','CAD'] },
      { name: 'paypal', display_name: 'PayPal', supported_methods: ['paypal','card','venmo'], supported_currencies: ['USD','EUR','GBP'] },
      { name: 'razorpay', display_name: 'Razorpay', supported_methods: ['card','netbanking','wallet','upi'], supported_currencies: ['INR'] },
      { name: 'cashfree', display_name: 'Cashfree', supported_methods: ['card','netbanking','wallet','upi'], supported_currencies: ['INR'] },
      { name: 'paystack', display_name: 'Paystack', supported_methods: ['card','bank','mobile_money'], supported_currencies: ['NGN','USD','GHS','ZAR'] },
    ];

    const insertGateway = db.prepare(`INSERT OR IGNORE INTO payment_gateways (name, display_name, status, supported_methods_json, supported_currencies_json) VALUES (?, ?, 'inactive', ?, ?)`);
    gateways.forEach(g => {
      insertGateway.run(g.name, g.display_name, JSON.stringify(g.supported_methods), JSON.stringify(g.supported_currencies));
    });

    // ── Payment Routes ─────────────────────────────────────
    const paymentsRouter = {
      // Gateway management
      'GET /api/payments/gateways': { auth: 'admin', fn: 'PaymentGatewayController.list' },
      'POST /api/payments/gateways': { auth: 'admin', fn: 'PaymentGatewayController.create' },
      'PUT /api/payments/gateways/:id': { auth: 'admin', fn: 'PaymentGatewayController.update' },
      'POST /api/payments/gateways/:id/test': { auth: 'admin', fn: 'PaymentGatewayController.test' },
      'POST /api/payments/gateways/:id/activate': { auth: 'admin', fn: 'PaymentGatewayController.activate' },

      // Payment methods
      'GET /api/payments/methods': { auth: 'customer', fn: 'PaymentMethodController.list' },
      'POST /api/payments/methods': { auth: 'customer', fn: 'PaymentMethodController.create' },
      'DELETE /api/payments/methods/:id': { auth: 'customer', fn: 'PaymentMethodController.delete' },
      'POST /api/payments/methods/:id/default': { auth: 'customer', fn: 'PaymentMethodController.setDefault' },

      // Transactions
      'GET /api/payments/transactions': { auth: 'admin', fn: 'PaymentTransactionController.list' },
      'GET /api/payments/transactions/:id': { auth: 'customer', fn: 'PaymentTransactionController.get' },
      'POST /api/payments/transactions': { auth: 'customer', fn: 'PaymentTransactionController.create' },
      'POST /api/payments/transactions/:id/refund': { auth: 'admin', fn: 'PaymentTransactionController.refund' },
      'GET /api/payments/transactions/stats': { auth: 'admin', fn: 'PaymentTransactionController.stats' },
      'GET /api/payments/transactions/export': { auth: 'admin', fn: 'PaymentTransactionController.export' },

      // Invoices
      'GET /api/payments/invoices': { auth: 'customer', fn: 'InvoiceController.list' },
      'GET /api/payments/invoices/:id': { auth: 'customer', fn: 'InvoiceController.get' },
      'POST /api/payments/invoices': { auth: 'admin', fn: 'InvoiceController.create' },
      'POST /api/payments/invoices/:id/send': { auth: 'admin', fn: 'InvoiceController.send' },
      'POST /api/payments/invoices/:id/mark-paid': { auth: 'admin', fn: 'InvoiceController.markPaid' },
      'GET /api/payments/invoices/:id/pdf': { auth: 'customer', fn: 'InvoiceController.pdf' },

      // Receipts
      'GET /api/payments/receipts/:id': { auth: 'customer', fn: 'ReceiptController.get' },
      'POST /api/payments/receipts/:id/email': { auth: 'customer', fn: 'ReceiptController.email' },

      // Refunds
      'GET /api/payments/refunds': { auth: 'admin', fn: 'RefundController.list' },
      'POST /api/payments/refunds': { auth: 'admin', fn: 'RefundController.create' },
      'POST /api/payments/refunds/:id/approve': { auth: 'admin', fn: 'RefundController.approve' },
      'POST /api/payments/refunds/:id/reject': { auth: 'admin', fn: 'RefundController.reject' },

      // Subscriptions
      'GET /api/payments/subscriptions': { auth: 'customer', fn: 'SubscriptionController.list' },
      'POST /api/payments/subscriptions': { auth: 'customer', fn: 'SubscriptionController.create' },
      'PUT /api/payments/subscriptions/:id': { auth: 'customer', fn: 'SubscriptionController.update' },
      'POST /api/payments/subscriptions/:id/cancel': { auth: 'customer', fn: 'SubscriptionController.cancel' },
      'GET /api/payments/subscriptions/:id/invoices': { auth: 'customer', fn: 'SubscriptionController.invoices' },

      // Disputes
      'GET /api/payments/disputes': { auth: 'admin', fn: 'DisputeController.list' },
      'POST /api/payments/disputes/:id/accept': { auth: 'admin', fn: 'DisputeController.accept' },
      'POST /api/payments/disputes/:id/evidence': { auth: 'admin', fn: 'DisputeController.addEvidence' },

      // Webhooks
      'POST /api/payments/webhooks/stripe': { auth: 'none', fn: 'PaymentWebhookController.stripe' },
      'POST /api/payments/webhooks/paypal': { auth: 'none', fn: 'PaymentWebhookController.paypal' },
      'POST /api/payments/webhooks/razorpay': { auth: 'none', fn: 'PaymentWebhookController.razorpay' },

      // Plans
      'GET /api/payments/plans': { auth: 'public', fn: 'PaymentPlanController.list' },
      'POST /api/payments/plans': { auth: 'admin', fn: 'PaymentPlanController.create' },
      'PUT /api/payments/plans/:id': { auth: 'admin', fn: 'PaymentPlanController.update' },

      // Checkout session
      'POST /api/payments/checkout/session': { auth: 'customer', fn: 'CheckoutController.create' },
      'GET /api/payments/checkout/confirm/:id': { auth: 'public', fn: 'CheckoutController.confirm' },
    };

    // Store routes for loader
    await db.exec(`CREATE TABLE IF NOT EXISTS api_routes_stub (route TEXT PRIMARY KEY, method TEXT, auth TEXT, fn TEXT)`);
    const storeRoute = db.prepare(`INSERT OR REPLACE INTO api_routes_stub (route, method, auth, fn) VALUES (?, ?, ?, ?)`);
    Object.entries(paymentsRouter).forEach(([route, config]) => {
      const [method, path] = route.split(' ');
      storeRoute.run(path, method, config.auth, config.fn);
    });

    // ── Implementation Stubs (to be wired into Express) ────
    await db.exec(`CREATE TABLE IF NOT EXISTS code_stubs (name TEXT PRIMARY KEY, code TEXT, type TEXT)`);

    const stubs = {
      PaymentGatewayController: {
        list: `SELECT * FROM payment_gateways ORDER BY name`,
        create: `INSERT INTO payment_gateways (name, display_name, status, supported_methods_json, supported_currencies_json) VALUES (?, ?, ?, ?, ?)`,
        update: `UPDATE payment_gateways SET config_json = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
        test: `SELECT * FROM payment_gateways WHERE id = ?`,
        activate: `UPDATE payment_gateways SET status = 'active', error_message = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      },
      PaymentMethodController: {
        list: `SELECT * FROM payment_methods WHERE customer_id = ? ORDER BY is_default DESC, created_at DESC`,
        create: `INSERT INTO payment_methods (customer_id, gateway, type, last_four, brand, exp_month, exp_year, gateway_token, is_default) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        delete: `DELETE FROM payment_methods WHERE id = ? AND customer_id = ?`,
        setDefault: `UPDATE payment_methods SET is_default = 0 WHERE customer_id = ?; UPDATE payment_methods SET is_default = 1 WHERE id = ?`,
      },
      PaymentTransactionController: {
        list: `SELECT t.*, c.name as customer_name FROM payment_transactions t LEFT JOIN customers c ON t.customer_id = c.id ORDER BY t.created_at DESC LIMIT ? OFFSET ?`,
        get: `SELECT * FROM payment_transactions WHERE id = ?`,
        create: `INSERT INTO payment_transactions (gateway, gateway_txn_id, customer_id, type, status, amount_cents, currency, description, metadata_json) VALUES (?, ?, ?, ?, 'pending', ?, ?, ?, ?)`,
        refund: `INSERT INTO refunds (gateway, transaction_id, customer_id, amount_cents, currency, reason, status) SELECT gateway, ?, customer_id, ?, currency, ?, 'pending' FROM payment_transactions WHERE id = ?`,
        stats: `SELECT status, COUNT(*) as count, SUM(amount_cents) as total FROM payment_transactions WHERE created_at >= ? GROUP BY status`,
        export: `SELECT * FROM payment_transactions WHERE created_at BETWEEN ? AND ? ORDER BY created_at DESC`,
      },
      InvoiceController: {
        list: `SELECT * FROM invoices WHERE customer_id = ? ORDER BY created_at DESC`,
        get: `SELECT * FROM invoices WHERE id = ?`,
        create: `INSERT INTO invoices (customer_id, invoice_number, status, subtotal_cents, tax_cents, discount_cents, total_cents, currency, due_date, items_json) VALUES (?, ?, 'draft', ?, ?, ?, ?, ?, ?, ?)`,
        send: `UPDATE invoices SET status = 'sent', sent_at = CURRENT_TIMESTAMP WHERE id = ?`,
        markPaid: `UPDATE invoices SET status = 'paid', paid_at = CURRENT_TIMESTAMP WHERE id = ?`,
      },
      ReceiptController: {
        get: `SELECT * FROM payment_receipts WHERE id = ?`,
        email: `UPDATE payment_receipts SET emailed = 1 WHERE id = ?`,
      },
      RefundController: {
        list: `SELECT r.*, t.gateway_txn_id FROM refunds r JOIN payment_transactions t ON r.transaction_id = t.id ORDER BY r.created_at DESC`,
        create: `INSERT INTO refunds (gateway, transaction_id, customer_id, amount_cents, currency, reason, description, status) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
        approve: `UPDATE refunds SET status = 'succeeded', processed_at = CURRENT_TIMESTAMP WHERE id = ?`,
        reject: `UPDATE refunds SET status = 'cancelled' WHERE id = ?`,
      },
      SubscriptionController: {
        list: `SELECT * FROM subscriptions WHERE customer_id = ? ORDER BY created_at DESC`,
        create: `INSERT INTO subscriptions (customer_id, plan_id, gateway, status, current_period_start, current_period_end, amount_cents, currency, interval) VALUES (?, ?, ?, 'active', ?, ?, ?, ?, ?)`,
        update: `UPDATE subscriptions SET amount_cents = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND customer_id = ?`,
        cancel: `UPDATE subscriptions SET status = 'cancelled', cancelled_at = CURRENT_TIMESTAMP, cancel_at_period_end = 1 WHERE id = ? AND customer_id = ?`,
        invoices: `SELECT * FROM subscription_invoices WHERE subscription_id = ? ORDER BY created_at DESC`,
      },
      DisputeController: {
        list: `SELECT d.*, t.amount_cents as txn_amount FROM payment_disputes d JOIN payment_transactions t ON d.transaction_id = t.id ORDER BY d.created_at DESC`,
        accept: `UPDATE payment_disputes SET status = 'lost', resolved_at = CURRENT_TIMESTAMP WHERE id = ?`,
        addEvidence: `UPDATE payment_disputes SET evidence_json = json_insert(evidence_json, '$.[#]', ?) WHERE id = ?`,
      },
      PaymentPlanController: {
        list: `SELECT * FROM payment_plans WHERE customer_id = ? ORDER BY created_at DESC`,
        create: `INSERT INTO payment_plans (customer_id, name, total_amount_cents, currency, installments_json) VALUES (?, ?, ?, ?, ?)`,
        update: `UPDATE payment_plans SET paid_amount_cents = ?, status = ? WHERE id = ? AND customer_id = ?`,
      },
      CheckoutController: {
        create: `INSERT INTO payment_transactions (gateway, customer_id, type, status, amount_cents, currency, description, metadata_json) VALUES (?, ?, 'payment', 'pending', ?, ?, ?, ?)`,
        confirm: `SELECT * FROM payment_transactions WHERE gateway_txn_id = ?`,
      },
      PaymentWebhookController: {
        stripe: `UPDATE payment_transactions SET status = ?, gateway_response_json = ?, processed_at = CURRENT_TIMESTAMP WHERE gateway = 'stripe' AND gateway_txn_id = ?`,
        paypal: `UPDATE payment_transactions SET status = ?, gateway_response_json = ?, processed_at = CURRENT_TIMESTAMP WHERE gateway = 'paypal' AND gateway_txn_id = ?`,
        razorpay: `UPDATE payment_transactions SET status = ?, gateway_response_json = ?, processed_at = CURRENT_TIMESTAMP WHERE gateway = 'razorpay' AND gateway_txn_id = ?`,
      },
    };

    for (const [controller, methods] of Object.entries(stubs)) {
      for (const [method, sql] of Object.entries(methods)) {
        await db.run(`INSERT OR REPLACE INTO code_stubs (name, code, type) VALUES (?, ?, ?)`,
          `${controller}.${method}`, sql, 'payment');
      }
    }

    return { payments: Object.keys(paymentsRouter).length, gateways: gateways.length };
  }
};
