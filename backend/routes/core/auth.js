const express = require('express');
const router = express.Router();
const { auth, authorize } = require('../../middlewares/auth');
const { validateRequest } = require('../../middlewares/validate');

const allowed = ['ADMIN', 'USER', 'MANAGER'];

router.get('/', auth, authorize(...allowed), (req, res) => {
  res.json({ users: [] });
});

router.get('/:id', auth, authorize(...allowed), (req, res) => {
  res.json({ user: null });
});

router.put('/:id', auth, authorize('ADMIN', 'MANAGER'), (req, res) => {
  res.json({ updated: true });
});

router.delete('/:id', auth, authorize('ADMIN'), (req, res) => {
  res.json({ deleted: true });
});

module.exports = router;
