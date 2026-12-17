const express = require('express');
const router = express.Router();
const { auth } = require('../../middlewares/auth');

router.get('/', auth, (req, res) => {
  res.json({ interactions: [] });
});

router.post('/check', auth, (req, res) => {
  res.json({ interactions: [] });
});

router.get('/:id', auth, (req, res) => {
  res.json({ interaction: null });
});

module.exports = router;
