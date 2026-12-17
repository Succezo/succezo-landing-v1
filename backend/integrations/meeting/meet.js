function createMeeting({ summary, start, end }) {
  return {
    id: 'meet_' + Date.now(),
    summary,
    start,
    end,
    hangoutLink: 'https://meet.google.com/' + Date.now(),
  };
}

module.exports = { createMeeting };
