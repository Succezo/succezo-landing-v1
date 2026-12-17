const { config } = require('./env');

const client = {
  url: config.REDIS_URL || 'redis://localhost:6379',
  socket: {
    reconnectStrategy: (retries) => Math.min(retries * 50, 500),
  },
  legacyMode: true,
};

module.exports = { client, clientUrl: config.REDIS_URL };
