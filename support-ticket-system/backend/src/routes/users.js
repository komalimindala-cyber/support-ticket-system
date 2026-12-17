const express = require('express');
const pool = require('../db');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticate, authorize('agent'), async (req, res) => {
  const [rows] = await pool.query(
    "SELECT id, name, email, role, created_at FROM users WHERE role IN ('agent','customer') ORDER BY name"
  );
  res.json(rows);
});

module.exports = router;
