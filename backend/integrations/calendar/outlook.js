function createEvent(eventData) {
  return { id: 'outlook_event_' + Date.now(), ...eventData };
}

function updateEvent(eventId, eventData) {
  return { id: eventId, ...eventData, status: 'updated' };
}

function deleteEvent(eventId) {
  return { deleted: true, id: eventId };
}

function listEvents(calendarId, options) {
  return { events: [], calendarId };
}

module.exports = { createEvent, updateEvent, deleteEvent, listEvents };
