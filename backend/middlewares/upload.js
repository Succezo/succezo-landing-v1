const multer = require('multer');
const path = require('path');
const { config } = require('../config/env');

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, config.STORAGE_LOCAL_UPLOAD_DIR || './uploads');
  },
  filename: function (req, file, cb) {
    const unique = Date.now() + '_' + Math.random().toString(36).slice(2);
    cb(null, unique + path.extname(file.originalname));
  },
});

const fileFilter = function (req, file, cb) {
  const allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf', 'video/mp4'];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type'));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 50 * 1024 * 1024 },
});

module.exports = upload;
