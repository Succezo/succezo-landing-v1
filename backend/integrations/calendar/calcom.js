const { config } = require('../../config/env');

function createBooking({ eventTypeId, start, name, email, guests, timezone, metadata }) {
  return {
    id: 'cal_' + Date.now(),
    uid: 'cal_' + Date.now(),
    eventTypeId,
    startTime: start,
    name,
    email,
    status: 'ACCEPTED',
  };
}

function getAvailability({ eventTypeId, startTime, endTime }) {
  return { slots: [] };
}

function cancelBooking(bookingId) {
  return { cancelled: true, bookingId };
}

module.exports = { createBooking, getAvailability, cancelBooking };
