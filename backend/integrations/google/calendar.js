const { config } = require('../../config/env');

async function createEvent(eventData) {
  return { id: 'cal_event_123', ...eventData, status: 'created' };
}

async function updateEvent(eventId, eventData) {
  return { id: eventId, ...eventData, status: 'updated' };
}

async function deleteEvent(eventId) {
  return { deleted: true, id: eventId };
}

async function listEvents(calendarId, { startDate, endDate }) {
  return { events: [], calendarId };
}

module.exports = { createEvent, updateEvent, deleteEvent, listEvents };
