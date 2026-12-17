/**
 * Shipment & Logistics Integration Patch
 * Multi-carrier: FedEx, UPS, DHL, USPS, local couriers
 * Tracking, rates, labels, delivery management, returns
 */

module.exports = {
  async up(_, db) {
    // ── Shipping Carriers ──────────────────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS shipping_carriers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL, -- 'fedex','ups','dhl','usps','blue_dart','delhivery','india_post'
      display_name TEXT,
      api_key TEXT, -- encrypted
      api_secret TEXT, -- encrypted
      api_endpoint TEXT,
      account_number TEXT,
      status TEXT DEFAULT 'inactive',
      supported_services_json TEXT, -- ['express','standard','overnight','same_day']
      supported_countries_json TEXT, -- ['US','IN','GB',...]
      tracking_url_template TEXT, -- e.g. "https://track.example.com/{tracking_number}"
      label_format TEXT DEFAULT 'pdf', -- 'pdf','png','zpl'
      config_json TEXT,
      last_synced_at DATETIME,
      error_message TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Shipping Services ──────────────────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS shipping_services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      carrier_id INTEGER NOT NULL,
      carrier_service_code TEXT NOT NULL, -- e.g. 'FEDEX_GROUND','UPS_2DA'
      name TEXT NOT NULL, -- 'FedEx Ground','UPS 2nd Day Air'
      description TEXT,
      estimated_delivery_min_days INTEGER,
      estimated_delivery_max_days INTEGER,
      is_express INTEGER DEFAULT 0,
      is_international INTEGER DEFAULT 0,
      is_signature_required INTEGER DEFAULT 0,
      base_rate_cents INTEGER,
      config_json TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Shipments ──────────────────────────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS shipments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      carrier_id INTEGER,
      carrier_service_code TEXT,
      tracking_number TEXT UNIQUE,
      tracking_url TEXT,
      status TEXT DEFAULT 'label_created', -- 'label_created','picked_up','in_transit','out_for_delivery','delivered','failed','returned','cancelled'
      sender_address_json TEXT,
      recipient_address_json TEXT,
      package_details_json TEXT, -- [{weight,dimensions,items}]
      label_url TEXT,
      label_format TEXT DEFAULT 'pdf',
      shipping_cost_cents INTEGER DEFAULT 0,
      insurance_cents INTEGER DEFAULT 0,
      signature_required INTEGER DEFAULT 0,
      pickup_scheduled_at DATETIME,
      estimated_delivery DATETIME,
      actual_delivery DATETIME,
      delivery_signature_json TEXT,
      tracking_events_json TEXT, -- [{timestamp,status,location,description}]
      metadata_json TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Tracking Events ────────────────────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS tracking_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shipment_id INTEGER NOT NULL,
      carrier_tracking_id TEXT,
      status TEXT NOT NULL, -- 'picked_up','in_transit','out_for_delivery','delivered','exception','returned'
      location TEXT, -- city, state
      description TEXT, -- human-readable event
      event_timestamp DATETIME,
      raw_response_json TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Rate Quotes ────────────────────────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS shipping_rate_quotes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER,
      carrier_id INTEGER NOT NULL,
      carrier_service_code TEXT NOT NULL,
      rate_cents INTEGER NOT NULL,
      currency TEXT DEFAULT 'USD',
      estimated_delivery_min DATETIME,
      estimated_delivery_max DATETIME,
      transit_days INTEGER,
      request_params_json TEXT,
      response_json TEXT,
      expires_at DATETIME,
      selected INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Labels ─────────────────────────────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS shipping_labels (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shipment_id INTEGER NOT NULL,
      carrier_id INTEGER NOT NULL,
      tracking_number TEXT,
      label_url TEXT NOT NULL,
      label_format TEXT DEFAULT 'pdf',
      label_size TEXT DEFAULT '4x6', -- '4x6','6x4','8x11'
      commercial_invoice_url TEXT,
      customs_declaration_url TEXT,
      raw_response_json TEXT,
      cost_cents INTEGER DEFAULT 0,
      printed_count INTEGER DEFAULT 0,
      voided INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Pickup Requests ────────────────────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS pickup_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      carrier_id INTEGER NOT NULL,
      shipment_id INTEGER,
      address_json TEXT NOT NULL,
      contact_name TEXT,
      contact_phone TEXT,
      scheduled_date TEXT NOT NULL,
      scheduled_time_start TEXT,
      scheduled_time_end TEXT,
      status TEXT DEFAULT 'scheduled', -- 'scheduled','confirmed','picked_up','cancelled','missed'
      carrier_pickup_id TEXT,
      confirmation_number TEXT,
      notes TEXT,
      metadata_json TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Returns / RMA ──────────────────────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS return_shipments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      original_shipment_id INTEGER,
      carrier_id INTEGER,
      tracking_number TEXT UNIQUE,
      return_reason TEXT,
      return_condition TEXT, -- 'new','like_new','good','fair','poor'
      refund_amount_cents INTEGER,
      restocking_fee_cents INTEGER DEFAULT 0,
      status TEXT DEFAULT 'requested', -- 'requested','label_created','in_transit','received','inspected','refunded','rejected'
      label_url TEXT,
      return_label_url TEXT,
      received_at DATETIME,
      inspected_at DATETIME,
      refund_processed_at DATETIME,
      metadata_json TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Zones ──────────────────────────────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS shipping_zones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      countries_json TEXT, -- ['US','CA','GB']
      states_json TEXT, -- for country-specific zones
      postal_codes_json TEXT, -- zip code ranges
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    await db.exec(`CREATE TABLE IF NOT EXISTS shipping_zone_rates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      zone_id INTEGER NOT NULL,
      carrier_service_code TEXT,
      min_weight_kg REAL DEFAULT 0,
      max_weight_kg REAL,
      min_value_cents INTEGER DEFAULT 0,
      rate_cents INTEGER NOT NULL,
      free_shipping_above_cents INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Seed Default Carriers ──────────────────────────────
    const carriers = [
      { name: 'fedex', display_name: 'FedEx', supported_services: ['FEDEX_GROUND','FEDEX_EXPRESS_SAVER','FEDEX_2_DAY','FEDEX_STANDARD_OVERNIGHT','FEDEX_FIRST_OVERNIGHT','FEDEX_INTERNATIONAL','FEDEX_INTERNATIONAL_ECONOMY'], supported_countries: ['US','CA','GB','DE','FR','AU','IN','JP'], tracking_url_template: 'https://www.fedex.com/apps/fedextrack/?trackingnumbers={tracking_number}', label_format: 'pdf' },
      { name: 'ups', display_name: 'UPS', supported_services: ['UPS_GROUND','UPS_3_DAY_SELECT','UPS_2ND_DAY_AIR','UPS_NEXT_DAY_AIR','UPS_WORLDWIDE_EXPEDITED','UPS_STANDARD'], supported_countries: ['US','CA','GB','DE','FR','AU','IN','JP','CN'], tracking_url_template: 'https://www.ups.com/track?tracknum={tracking_number}', label_format: 'pdf' },
      { name: 'dhl', display_name: 'DHL Express', supported_services: ['DHL_EXPRESS','DHL_EXPRESS_9AM','DHL_EXPRESS_10_30AM','DHL_EXPRESS_12PM','DHL_PARCEL_STANDARD'], supported_countries: ['US','CA','GB','DE','FR','AU','IN','JP','CN','BR'], tracking_url_template: 'https://www.dhl.com/global-en/home/tracking.html?tracking-id={tracking_number}', label_format: 'pdf' },
      { name: 'usps', display_name: 'USPS', supported_services: ['USPS_FIRST_CLASS','USPS_PRIORITY','USPS_PRIORITY_EXPRESS','USPS_PARCEL_SELECT','USPS_MEDIA_MAIL'], supported_countries: ['US'], tracking_url_template: 'https://tools.usps.com/go/TrackConfirmAction?qtc_tLabels1={tracking_number}', label_format: 'pdf' },
      { name: 'blue_dart', display_name: 'Blue Dart', supported_services: ['BLUEDART_PREMIUM','BLUEDART_SMART','BLUEDART_BULK'], supported_countries: ['IN'], tracking_url_template: 'https://www.bluedart.com/tracking/{tracking_number}', label_format: 'pdf' },
      { name: 'delhivery', display_name: 'Delhivery', supported_services: ['DELHIVERY_EXPRESS','DELHIVERY_STANDARD','DELHIVERY_PAYMENT'], supported_countries: ['IN'], tracking_url_template: 'https://www.delhivery.com/track/package/{tracking_number}', label_format: 'pdf' },
      { name: 'local', display_name: 'Local Courier', supported_services: ['SAME_DAY','NEXT_DAY','STANDARD'], supported_countries: [], tracking_url_template: '', label_format: 'pdf' },
    ];

    const insertCarrier = db.prepare(`INSERT OR IGNORE INTO shipping_carriers (name, display_name, supported_services_json, supported_countries_json, tracking_url_template, label_format) VALUES (?, ?, ?, ?, ?, ?)`);
    carriers.forEach(c => {
      insertCarrier.run(c.name, c.display_name, JSON.stringify(c.supported_services), JSON.stringify(c.supported_countries), c.tracking_url_template, c.label_format);
    });

    // ── Shipment Routes ────────────────────────────────────
    const shipmentRoutes = {
      'GET /api/shipments/carriers': { auth: 'admin', fn: 'ShippingController.carriers' },
      'POST /api/shipments/carriers': { auth: 'admin', fn: 'ShippingController.createCarrier' },
      'PUT /api/shipments/carriers/:id': { auth: 'admin', fn: 'ShippingController.updateCarrier' },
      'POST /api/shipments/carriers/:id/test': { auth: 'admin', fn: 'ShippingController.testCarrier' },

      'GET /api/shipments/services': { auth: 'admin', fn: 'ShippingController.services' },
      'POST /api/shipments/services': { auth: 'admin', fn: 'ShippingController.createService' },

      'GET /api/shipments/rates': { auth: 'admin', fn: 'ShippingController.getRates' },
      'POST /api/shipments/rates': { auth: 'admin', fn: 'ShippingController.getRates' },

      'GET /api/shipments': { auth: 'admin', fn: 'ShippingController.list' },
      'GET /api/shipments/:id': { auth: 'admin', fn: 'ShippingController.get' },
      'POST /api/shipments': { auth: 'admin', fn: 'ShippingController.create' },
      'POST /api/shipments/:id/label': { auth: 'admin', fn: 'ShippingController.generateLabel' },
      'POST /api/shipments/:id/void-label': { auth: 'admin', fn: 'ShippingController.voidLabel' },
      'POST /api/shipments/:id/track': { auth: 'admin', fn: 'ShippingController.track' },
      'POST /api/shipments/:id/cancel': { auth: 'admin', fn: 'ShippingController.cancel' },

      'GET /api/shipments/tracking/:tracking_number': { auth: 'public', fn: 'ShippingController.publicTrack' },

      'POST /api/shipments/pickup': { auth: 'admin', fn: 'ShippingController.schedulePickup' },
      'PUT /api/shipments/pickup/:id': { auth: 'admin', fn: 'ShippingController.updatePickup' },
      'DELETE /api/shipments/pickup/:id': { auth: 'admin', fn: 'ShippingController.cancelPickup' },

      'GET /api/shipments/returns': { auth: 'admin', fn: 'ShippingController.listReturns' },
      'POST /api/shipments/returns': { auth: 'admin', fn: 'ShippingController.createReturn' },
      'POST /api/shipments/returns/:id/label': { auth: 'admin', fn: 'ShippingController.generateReturnLabel' },
      'POST /api/shipments/returns/:id/inspect': { auth: 'admin', fn: 'ShippingController.inspectReturn' },
      'POST /api/shipments/returns/:id/refund': { auth: 'admin', fn: 'ShippingController.processReturnRefund' },

      'GET /api/shipments/zones': { auth: 'admin', fn: 'ShippingController.zones' },
      'POST /api/shipments/zones': { auth: 'admin', fn: 'ShippingController.createZone' },
      'POST /api/shipments/zones/:id/rates': { auth: 'admin', fn: 'ShippingController.addZoneRate' },

      'GET /api/shipments/webhooks/:carrier': { auth: 'none', fn: 'ShippingWebhookController.receive' },
    };

    const storeShipmentRoute = db.prepare(`INSERT OR REPLACE INTO api_routes_stub (route, method, auth, fn) VALUES (?, ?, ?, ?)`);
    Object.entries(shipmentRoutes).forEach(([route, config]) => {
      const [method, path] = route.split(' ');
      storeShipmentRoute.run(path, method, config.auth, config.fn);
    });

    // Store shipment stubs
    const shipmentStubs = {
      ShippingController: {
        carriers: `SELECT * FROM shipping_carriers ORDER BY display_name`,
        createCarrier: `INSERT INTO shipping_carriers (name, display_name, supported_services_json, supported_countries_json, tracking_url_template, label_format) VALUES (?, ?, ?, ?, ?, ?)`,
        updateCarrier: `UPDATE shipping_carriers SET api_key = ?, api_secret = ?, api_endpoint = ?, config_json = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
        testCarrier: `SELECT * FROM shipping_carriers WHERE id = ?`,
        services: `SELECT s.*, c.display_name as carrier_name FROM shipping_services s JOIN shipping_carriers c ON s.carrier_id = c.id ORDER BY c.name, s.name`,
        createService: `INSERT INTO shipping_services (carrier_id, carrier_service_code, name, description, estimated_delivery_min_days, estimated_delivery_max_days, is_express, is_international) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        getRates: `SELECT r.*, c.display_name, s.name as service_name FROM shipping_rate_quotes r JOIN shipping_carriers c ON r.carrier_id = c.id JOIN shipping_services s ON s.carrier_service_code = r.carrier_service_code AND s.carrier_id = c.id WHERE r.order_id = ? AND r.expires_at > CURRENT_TIMESTAMP ORDER BY r.rate_cents ASC`,
        list: `SELECT sh.*, c.display_name as carrier_name FROM shipments sh LEFT JOIN shipping_carriers c ON sh.carrier_id = c.id ORDER BY sh.created_at DESC LIMIT ? OFFSET ?`,
        get: `SELECT sh.*, c.display_name as carrier_name FROM shipments sh LEFT JOIN shipping_carriers c ON sh.carrier_id = c.id WHERE sh.id = ?`,
        create: `INSERT INTO shipments (order_id, carrier_id, carrier_service_code, tracking_number, status, sender_address_json, recipient_address_json, package_details_json, shipping_cost_cents) VALUES (?, ?, ?, ?, 'label_created', ?, ?, ?, ?)`,
        generateLabel: `UPDATE shipments SET label_url = ?, label_format = ?, status = 'picked_up' WHERE id = ?`,
        voidLabel: `UPDATE shipments SET status = 'cancelled' WHERE id = ?`,
        track: `SELECT * FROM tracking_events WHERE shipment_id = ? ORDER BY event_timestamp DESC`,
        cancel: `UPDATE shipments SET status = 'cancelled' WHERE id = ?`,
        publicTrack: `SELECT sh.*, te.* FROM shipments sh LEFT JOIN tracking_events te ON sh.id = te.shipment_id WHERE sh.tracking_number = ? ORDER BY te.event_timestamp DESC`,
        schedulePickup: `INSERT INTO pickup_requests (carrier_id, shipment_id, address_json, scheduled_date, status) VALUES (?, ?, ?, ?, 'scheduled')`,
        updatePickup: `UPDATE pickup_requests SET status = ? WHERE id = ?`,
        cancelPickup: `UPDATE pickup_requests SET status = 'cancelled' WHERE id = ?`,
        listReturns: `SELECT rs.*, sh.tracking_number FROM return_shipments rs LEFT JOIN shipments sh ON rs.original_shipment_id = sh.id ORDER BY rs.created_at DESC`,
        createReturn: `INSERT INTO return_shipments (order_id, original_shipment_id, return_reason, return_condition, refund_amount_cents, status) VALUES (?, ?, ?, ?, ?, 'requested')`,
        generateReturnLabel: `UPDATE return_shipments SET return_label_url = ?, status = 'label_created' WHERE id = ?`,
        inspectReturn: `UPDATE return_shipments SET status = 'inspected', inspected_at = CURRENT_TIMESTAMP, return_condition = ? WHERE id = ?`,
        processReturnRefund: `UPDATE return_shipments SET status = 'refunded', refund_processed_at = CURRENT_TIMESTAMP WHERE id = ?`,
        zones: `SELECT z.*, (SELECT COUNT(*) FROM shipping_zone_rates WHERE zone_id = z.id) as rate_count FROM shipping_zones z WHERE z.is_active = 1 ORDER BY z.name`,
        createZone: `INSERT INTO shipping_zones (name, countries_json, states_json, postal_codes_json) VALUES (?, ?, ?, ?)`,
        addZoneRate: `INSERT INTO shipping_zone_rates (zone_id, carrier_service_code, min_weight_kg, max_weight_kg, min_value_cents, rate_cents, free_shipping_above_cents) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      },
      ShippingWebhookController: {
        receive: `UPDATE shipments SET tracking_events_json = json_insert(COALESCE(tracking_events_json, '[]'), '$.[#]', ?), status = ?, updated_at = CURRENT_TIMESTAMP WHERE tracking_number = ?`,
      },
    };

    for (const [controller, methods] of Object.entries(shipmentStubs)) {
      for (const [method, sql] of Object.entries(methods)) {
        await db.run(`INSERT OR REPLACE INTO code_stubs (name, code, type) VALUES (?, ?, ?)`,
          `${controller}.${method}`, sql, 'shipment');
      }
    }

    return { shipments: Object.keys(shipmentRoutes).length, carriers: carriers.length };
  }
};
