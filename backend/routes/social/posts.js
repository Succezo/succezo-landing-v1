const express = require('express');
const router = express.Router();
const { auth } = require('../../middlewares/auth');

router.get('/', auth, (req, res) => {
  res.json({ posts: [] });
});

router.get('/:id', auth, (req, res) => {
  res.json({ post: null });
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

router.post('/:id/publish', auth, (req, res) => {
  res.json({ published: true });
});

module.exports = router;
