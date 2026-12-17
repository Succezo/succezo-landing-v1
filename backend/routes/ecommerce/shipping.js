const express = require('express');
const router = express.Router();
const { auth } = require('../../middlewares/auth');

router.get('/', auth, (req, res) => {
  res.json({ methods: [] });
});

router.post('/rates', auth, (req, res) => {
  res.json({ rates: [] });
});

router.post('/shipments', auth, (req, res) => {
  res.status(201).json({ created: true });
});

router.get('/track/:trackingNumber', (req, res) => {
  res.json({ status: null });
});

module.exports = router;
