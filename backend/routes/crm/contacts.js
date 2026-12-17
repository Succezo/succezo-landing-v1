const express = require('express');
const router = express.Router();
const { auth } = require('../../middlewares/auth');

router.get('/', auth, (req, res) => {
  res.json({ contacts: [] });
});

router.get('/:id', auth, (req, res) => {
  res.json({ contact: null });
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

router.post('/:id/activities', auth, (req, res) => {
  res.status(201).json({ created: true });
});

router.get('/:id/activities', auth, (req, res) => {
  res.json({ activities: [] });
});

router.post('/merge', auth, (req, res) => {
  res.json({ merged: true });
});

module.exports = router;
