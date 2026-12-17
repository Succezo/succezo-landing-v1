const { config } = require('./env');

module.exports = {
  provider: config.EMAIL_PROVIDER || 'smtp',
  from: {
    email: config.EMAIL_FROM || 'noreply@bookme.com',
    name: config.EMAIL_FROM_NAME || 'BookMe',
  },
  replyTo: config.EMAIL_REPLY_TO,
  templatesDir: config.EMAIL_TEMPLATES_DIR || './email-templates',
  providers: {
    smtp: {
      host: config.SMTP_HOST,
      port: config.SMTP_PORT || 587,
      secure: config.SMTP_SECURE === 'true',
      auth: {
        user: config.SMTP_USER,
        pass: config.SMTP_PASS,
      },
    },
    sendgrid: {
      apiKey: config.SENDGRID_API_KEY,
      from: config.SENDGRID_FROM,
    },
    mailgun: {
      apiKey: config.MAILGUN_API_KEY,
      domain: config.MAILGUN_DOMAIN,
      from: config.MAILGUN_FROM,
    },
    postmark: {
      serverToken: config.POSTMARK_SERVER_TOKEN,
      from: config.POSTMARK_FROM,
    },
  },
};
