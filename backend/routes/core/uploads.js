const express = require('express');
const router = express.Router();
const { auth } = require('../../middlewares/auth');
const upload = require('../../middlewares/upload');

router.post('/image', auth, upload.single('image'), (req, res) => {
  res.json({ url: req.file ? req.file.path : null });
});

router.post('/bulk', auth, upload.array('files', 10), (req, res) => {
  res.json({ files: req.files || [] });
});

module.exports = router;
