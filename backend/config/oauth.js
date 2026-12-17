const { config } = require('./env');

module.exports = {
  google: {
    clientId: config.GOOGLE_CLIENT_ID,
    clientSecret: config.GOOGLE_CLIENT_SECRET,
    callbackUrl: config.GOOGLE_CALLBACK_URL,
  },
  meta: {
    appId: config.META_APP_ID,
    appSecret: config.META_APP_SECRET,
    callbackUrl: config.META_CALLBACK_URL,
  },
  linkedin: {
    clientId: config.LINKEDIN_CLIENT_ID,
    clientSecret: config.LINKEDIN_CLIENT_SECRET,
    callbackUrl: config.LINKEDIN_CALLBACK_URL,
  },
  twitter: {
    apiKey: config.TWITTER_API_KEY,
    apiSecret: config.TWITTER_API_SECRET,
  },
  github: {
    clientId: config.GITHUB_CLIENT_ID,
    clientSecret: config.GITHUB_CLIENT_SECRET,
  },
};
