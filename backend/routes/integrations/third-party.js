const express = require('express');
const router = express.Router();
const { auth } = require('../../middlewares/auth');

router.get('/third-party', auth, (req, res) => {
  res.json({ integrations: [] });
});

router.post('/third-party/connect', auth, (req, res) => {
  res.json({ connected: true });
});

router.delete('/third-party/:id', auth, (req, res) => {
  res.json({ disconnected: true });
});

module.exports = router;
