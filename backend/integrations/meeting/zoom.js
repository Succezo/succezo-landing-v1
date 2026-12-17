const { config } = require('../../config/env');

function createMeeting({ topic, startTime, duration, agenda, settings }) {
  return {
    id: Date.now(),
    topic,
    start_time: startTime,
    duration,
    join_url: 'https://zoom.us/j/' + Date.now(),
    start_url: 'https://zoom.us/s/' + Date.now(),
  };
}

function updateMeeting(meetingId, updates) {
  return { id: meetingId, ...updates, status: 'updated' };
}

function deleteMeeting(meetingId) {
  return { deleted: true, id: meetingId };
}

module.exports = { createMeeting, updateMeeting, deleteMeeting };
