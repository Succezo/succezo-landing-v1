const express = require('express');
const router = express.Router();
const { auth } = require('../../middlewares/auth');

router.get('/', auth, (req, res) => {
  res.json({ prescriptions: [] });
});

router.get('/:id', auth, (req, res) => {
  res.json({ prescription: null });
});

router.post('/', auth, (req, res) => {
  res.status(201).json({ created: true });
});

router.put('/:id', auth, (req, res) => {
  res.json({ updated: true });
});

router.post('/:id/dispense', auth, (req, res) => {
  res.json({ dispensed: true });
});

module.exports = router;
