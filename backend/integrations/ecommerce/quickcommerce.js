async function createOrder({ customerId, items, deliveryAddress }) {
  return { id: 'qc_' + Date.now(), status: 'pending', eta: 30 };
}

async function getOrderStatus(orderId) {
  return { id: orderId, status: 'in_transit', eta: 15 };
}

module.exports = { createOrder, getOrderStatus };
