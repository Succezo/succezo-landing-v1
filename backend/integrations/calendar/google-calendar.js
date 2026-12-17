const googleCalendar = require('../google/calendar');

function createEvent(eventData) {
  return googleCalendar.createEvent(eventData);
}

function updateEvent(eventId, eventData) {
  return googleCalendar.updateEvent(eventId, eventData);
}

function deleteEvent(eventId) {
  return googleCalendar.deleteEvent(eventId);
}

function listEvents(calendarId, options) {
  return googleCalendar.listEvents(calendarId, options);
}

module.exports = { createEvent, updateEvent, deleteEvent, listEvents };
