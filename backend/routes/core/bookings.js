const express = require('express');
const router = express.Router();
const { auth } = require('../../middlewares/auth');

router.get('/', auth, (req, res) => {
  res.json({ bookings: [] });
});

router.get('/:id', auth, (req, res) => {
  res.json({ booking: null });
});

router.post('/', (req, res) => {
  res.status(201).json({ created: true });
});

router.put('/:id', auth, (req, res) => {
  res.json({ updated: true });
});

router.delete('/:id', auth, (req, res) => {
  res.json({ deleted: true });
});

router.patch('/:id/status', auth, (req, res) => {
  res.json({ updated: true });
});

module.exports = router;
