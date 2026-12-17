const express = require('express');
const router = express.Router();
const { auth } = require('../../middlewares/auth');

router.get('/', auth, (req, res) => {
  res.json({ forms: [] });
});

router.get('/:id', auth, (req, res) => {
  res.json({ form: null });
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

router.post('/:id/submissions', (req, res) => {
  res.status(201).json({ submitted: true });
});

router.get('/:id/submissions', auth, (req, res) => {
  res.json({ submissions: [] });
});

module.exports = router;
