const express = require('express');
const router = express.Router();
const { auth } = require('../../middlewares/auth');

router.get('/', auth, (req, res) => {
  res.json({ sitemaps: [] });
});

router.post('/generate', auth, (req, res) => {
  res.json({ generated: true });
});

router.get('/xml', (req, res) => {
  res.type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?><urlset></urlset>');
});

module.exports = router;
