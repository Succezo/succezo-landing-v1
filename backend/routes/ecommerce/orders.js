const express = require('express');
const router = express.Router();
const { auth } = require('../../middlewares/auth');

router.get('/', auth, (req, res) => {
  res.json({ orders: [] });
});

router.get('/:id', auth, (req, res) => {
  res.json({ order: null });
});

router.post('/', (req, res) => {
  res.status(201).json({ created: true });
});

router.put('/:id', auth, (req, res) => {
  res.json({ updated: true });
});

router.get('/:id/items', auth, (req, res) => {
  res.json({ items: [] });
});

module.exports = router;
