const express = require('express');
const router = express.Router();
const { auth } = require('../../middlewares/auth');

router.get('/', auth, (req, res) => {
  res.json({ backlinks: [] });
});

router.post('/scan', auth, (req, res) => {
  res.json({ scanStarted: true });
});

router.delete('/:id', auth, (req, res) => {
  res.json({ deleted: true });
});

module.exports = router;
