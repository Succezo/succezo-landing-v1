const express = require('express');
const router = express.Router();
const { auth } = require('../../middlewares/auth');

router.get('/', auth, (req, res) => {
  res.json({ keywords: [] });
});

router.post('/', auth, (req, res) => {
  res.status(201).json({ created: true });
});

router.get('/:id', auth, (req, res) => {
  res.json({ keyword: null });
});

router.put('/:id', auth, (req, res) => {
  res.json({ updated: true });
});

router.delete('/:id', auth, (req, res) => {
  res.json({ deleted: true });
});

module.exports = router;
