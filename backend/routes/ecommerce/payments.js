const express = require('express');
const router = express.Router();
const { auth } = require('../../middlewares/auth');

router.post('/initialize', auth, (req, res) => {
  res.json({ orderId: null, paymentUrl: null });
});

router.post('/verify', (req, res) => {
  res.json({ verified: true });
});

router.post('/refund', auth, (req, res) => {
  res.json({ refunded: true });
});

router.get('/methods', auth, (req, res) => {
  res.json({ methods: [] });
});

module.exports = router;
