const { config } = require('../../config/env');

async function createShipment({ orderId, customerName, customerPhone, shippingAddress, items, paymentMethod }) {
  return {
    order_id: orderId,
    shipment_id: 'sr_' + Date.now(),
    awb_code: 'AWB' + Date.now(),
    courier_name: 'Delhivery',
    status: 'NEW',
  };
}

async function trackShipment(shipmentId) {
  return { shipment_id: shipmentId, status: 'IN_TRANSIT', tracking_data: {} };
}

async function cancelShipment(shipmentId) {
  return { cancelled: true, shipment_id: shipmentId };
}

module.exports = { createShipment, trackShipment, cancelShipment };
