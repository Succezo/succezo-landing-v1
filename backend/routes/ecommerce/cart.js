const express = require('express');
const router = express.Router();
const { auth } = require('../../middlewares/auth');

router.get('/', auth, (req, res) => {
  res.json({ items: [] });
});

router.post('/items', (req, res) => {
  res.status(201).json({ added: true });
});

router.delete('/items/:id', (req, res) => {
  res.json({ removed: true });
});

router.post('/checkout', auth, (req, res) => {
  res.json({ checkoutUrl: '/checkout' });
});

module.exports = router;
