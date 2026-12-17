const express = require('express');
const router = express.Router();

router.get('/providers', (req, res) => {
  res.json({ providers: [] });
});

router.get('/accounts', (req, res) => {
  res.json({ accounts: [] });
});

router.post('/connect', (req, res) => {
  res.json({ authUrl: null });
});

router.post('/disconnect/:id', (req, res) => {
  res.json({ disconnected: true });
});

module.exports = router;
