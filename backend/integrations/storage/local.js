const fs = require('fs');
const path = require('path');
const { config } = require('../../config/env');

function saveFile({ buffer, originalname, mimetype }) {
  const uploadDir = config.STORAGE_LOCAL_UPLOAD_DIR || './uploads';
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  const filename = `${Date.now()}_${originalname}`;
  const filepath = path.join(uploadDir, filename);
  fs.writeFileSync(filepath, buffer);
  return { path: filepath, filename, url: `${config.STORAGE_LOCAL_BASE_URL}/${filename}` };
}

function deleteFile(filepath) {
  if (fs.existsSync(filepath)) {
    fs.unlinkSync(filepath);
    return { deleted: true };
  }
  return { deleted: false };
}

module.exports = { saveFile, deleteFile };
