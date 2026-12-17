const express = require('express');
const router = express.Router();
const { auth } = require('../../middlewares/auth');

router.get('/transactions', auth, (req, res) => {
  res.json({ transactions: [] });
});

router.post('/transactions', auth, (req, res) => {
  res.status(201).json({ created: true });
});

router.get('/transactions/:id', auth, (req, res) => {
  res.json({ transaction: null });
});

module.exports = router;
