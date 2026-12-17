const express = require('express');
const router = express.Router();
const { auth } = require('../../middlewares/auth');

router.get('/', auth, (req, res) => {
  res.json({ companies: [] });
});

router.get('/:id', auth, (req, res) => {
  res.json({ company: null });
});

router.post('/', auth, (req, res) => {
  res.status(201).json({ created: true });
});

router.put('/:id', auth, (req, res) => {
  res.json({ updated: true });
});

router.delete('/:id', auth, (req, res) => {
  res.json({ deleted: true });
});

router.get('/:id/contacts', auth, (req, res) => {
  res.json({ contacts: [] });
});

router.get('/:id/deals', auth, (req, res) => {
  res.json({ deals: [] });
});

module.exports = router;
