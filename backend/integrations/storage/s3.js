const { config } = require('../../config/env');

async function uploadFile({ key, body, contentType }) {
  return {
    Location: `https://${config.AWS_S3_BUCKET}.s3.${config.AWS_REGION}.amazonaws.com/${key}`,
    Key: key,
    Bucket: config.AWS_S3_BUCKET,
  };
}

async function getSignedUrl(key, expiresIn = 3600) {
  return `https://${config.AWS_S3_BUCKET}.s3.${config.AWS_REGION}.amazonaws.com/${key}?signed=${Date.now()}`;
}

async function deleteFile(key) {
  return { deleted: true, key };
}

module.exports = { uploadFile, getSignedUrl, deleteFile };
