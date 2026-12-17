const express = require('express');
const router = express.Router();
const { auth } = require('../../middlewares/auth');

router.get('/sites', auth, (req, res) => {
  res.json({ sites: [] });
});

router.get('/sites/:site/performance', auth, (req, res) => {
  res.json({ performance: {} });
});

router.post('/sites/:site/sitemaps', auth, (req, res) => {
  res.json({ submitted: true });
});

router.get('/sites/:site/inspect', auth, (req, res) => {
  res.json({ inspection: {} });
});

module.exports = router;
