const express = require('express');
const router = express.Router();
const { auth } = require('../../middlewares/auth');

router.get('/', auth, (req, res) => {
  res.json({ accounts: [] });
});

router.post('/', auth, (req, res) => {
  res.status(201).json({ created: true });
});

router.get('/:id', auth, (req, res) => {
  res.json({ account: null });
});

router.delete('/:id', auth, (req, res) => {
  res.json({ deleted: true });
});

router.post('/:id/sync', auth, (req, res) => {
  res.json({ synced: true });
});

module.exports = router;
