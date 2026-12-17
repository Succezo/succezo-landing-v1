const { config } = require('./env');

const providers = {
  local: {
    enabled: config.STORAGE_LOCAL_ENABLED !== 'false',
    uploadDir: config.STORAGE_LOCAL_UPLOAD_DIR || './uploads',
    baseUrl: config.STORAGE_LOCAL_BASE_URL || '/uploads',
  },
  s3: {
    enabled: config.STORAGE_S3_ENABLED === 'true',
    region: config.AWS_REGION || 'us-east-1',
    bucket: config.AWS_S3_BUCKET,
    accessKeyId: config.AWS_ACCESS_KEY_ID,
    secretAccessKey: config.AWS_SECRET_ACCESS_KEY,
    endpoint: config.AWS_S3_ENDPOINT,
  },
  cloudinary: {
    enabled: config.STORAGE_CLOUDINARY_ENABLED === 'true',
    cloudName: config.CLOUDINARY_CLOUD_NAME,
    apiKey: config.CLOUDINARY_API_KEY,
    apiSecret: config.CLOUDINARY_API_SECRET,
  },
};

const defaultProvider = config.STORAGE_DEFAULT_PROVIDER || 'local';

function getProvider(name) {
  return providers[name] || providers[defaultProvider];
}

module.exports = { providers, defaultProvider, getProvider };
