const express  = require('express');
const bcrypt   = require('bcryptjs');
const jwt      = require('jsonwebtoken');
const { z }    = require('zod');
const db       = require('../db/client');
const config   = require('../config');
const { createError } = require('../middleware/errorHandler');

const router = express.Router();

const registerSchema = z.object({
  email:    z.string().email(),
  password: z.string().min(8),
  name:     z.string().min(1),
});

const loginSchema = z.object({
  email:    z.string().email(),
  password: z.string().min(1),
});

router.post('/register', async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);
    const hash = await bcrypt.hash(data.password, 12);

    const { rows } = await db.query(
      `INSERT INTO users (email, password, name) VALUES ($1,$2,$3)
       RETURNING id, email, name, created_at`,
      [data.email, hash, data.name]
    );

    const user = rows[0];
    const token = jwt.sign(
      { sub: user.id, email: user.email },
      config.jwtSecret,
      { expiresIn: config.jwtExpiry }
    );

    res.status(201).json({ user: { id: user.id, email: user.email, name: user.name }, token });
  } catch (err) {
    if (err.code === '23505') {
      return next(createError(409, 'EMAIL_EXISTS', 'Email already registered'));
    }
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body);
    const { rows } = await db.query('SELECT * FROM users WHERE email = $1', [data.email]);
    const user = rows[0];

    if (!user || !(await bcrypt.compare(data.password, user.password))) {
      return next(createError(401, 'INVALID_CREDENTIALS', 'Invalid email or password'));
    }

    const token = jwt.sign(
      { sub: user.id, email: user.email },
      config.jwtSecret,
      { expiresIn: config.jwtExpiry }
    );

    res.json({ user: { id: user.id, email: user.email, name: user.name }, token });
  } catch (err) {
    next(err);
  }
});

router.get('/me', require('../middleware/auth').authMiddleware, async (req, res, next) => {
  try {
    const { rows } = await db.query(
      'SELECT id, email, name, created_at FROM users WHERE id = $1',
      [req.user.id]
    );
    if (!rows[0]) return next(createError(404, 'NOT_FOUND', 'User not found'));
    res.json({ user: rows[0] });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
