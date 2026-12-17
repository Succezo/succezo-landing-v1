const express = require('express');
const router = express.Router();
const { auth } = require('../../middlewares/auth');

router.get('/', auth, (req, res) => {
  res.json({ platforms: [] });
});

router.post('/', auth, (req, res) => {
  res.status(201).json({ created: true });
});

router.get('/:id', auth, (req, res) => {
  res.json({ platform: null });
});

module.exports = router;
