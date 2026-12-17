const { config } = require('../../config/env');

function sendMessage({ webhookUrl, title, text, color }) {
  return { sent: true, statusCode: 204 };
}

function createMeeting({ subject, startDateTime, endDateTime }) {
  return {
    id: 'teams_' + Date.now(),
    subject,
    joinUrl: 'https://teams.microsoft.com/l/meetup-join/' + Date.now(),
  };
}

module.exports = { sendMessage, createMeeting };
