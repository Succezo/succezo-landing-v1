const express = require('express');
const path = require('path');
const fs = require('fs');

const router = express.Router();

function loadRoutes(dir, base = '') {
  if (!fs.existsSync(dir)) return;

  fs.readdirSync(dir).forEach(entry => {
    const fullPath = path.join(dir, entry);
    const stat = fs.statSync(fullPath);

    if (stat.isDirectory()) {
      loadRoutes(fullPath, `${base}/${entry}`);
      return;
    }

    if (!entry.endsWith('.js') || entry === 'index.js') return;

    try {
      const route = require(fullPath);
      const routeName = entry.replace('.js', '');
      const mountPath = `${base}/${routeName}`;
      router.use(mountPath, route);
    } catch (err) {
      console.error(`Failed to load route ${fullPath}:`, err.message);
    }
  });
}

loadRoutes(__dirname);

module.exports = router;
