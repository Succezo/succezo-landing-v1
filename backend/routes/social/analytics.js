const express = require('express');
const router = express.Router();
const { auth } = require('../../middlewares/auth');

router.get('/', auth, (req, res) => {
  res.json({ analytics: [] });
});

router.get('/accounts/:accountId', auth, (req, res) => {
  res.json({ analytics: [] });
});

router.get('/campaigns/:campaignId', auth, (req, res) => {
  res.json({ analytics: {} });
});

module.exports = router;
