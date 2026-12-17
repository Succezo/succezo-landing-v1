const { config } = require('../../config/env');

async function createShipment({ orderId, name, phone, address, city, state, country, pincode, items, paymentMode }) {
  return {
    order_id: orderId,
    waybill: 'DH' + Date.now(),
    status: 'Manifested',
  };
}

async function trackShipment(waybill) {
  return { waybill, status: 'In Transit', scans: [] };
}

module.exports = { createShipment, trackShipment };
