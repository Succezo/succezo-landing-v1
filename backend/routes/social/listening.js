const express = require('express');
const router = express.Router();
const { auth } = require('../../middlewares/auth');

router.get('/', auth, (req, res) => {
  res.json({ mentions: [] });
});

router.post('/keywords', auth, (req, res) => {
  res.status(201).json({ created: true });
});

router.get('/keywords/:keyword', auth, (req, res) => {
  res.json({ mentions: [] });
});

module.exports = router;
