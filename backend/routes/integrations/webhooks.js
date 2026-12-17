const express = require('express');
const router = express.Router();

router.post('/webhook/:service', (req, res) => {
  res.json({ received: true });
});

router.post('/oauth/callback', (req, res) => {
  res.json({ success: true });
});

router.post('/sync/:integration', (req, res) => {
  res.json({ synced: true });
});

module.exports = router;
