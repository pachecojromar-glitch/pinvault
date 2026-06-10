// src/routes/auth.js
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { db, wrap } = require('../db/database');
const { signToken } = require('../middleware/auth');

// ── POST /api/auth/register ───────────────────────────────────────────────────
router.post('/register', async (req, res) => {
  try {
    const { username, displayName, email, password } = req.body;

    // Validaciones básicas
    if (!username || !displayName || !email || !password) {
      return res.status(400).json({ error: 'Todos los campos son requeridos.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres.' });
    }
    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      return res.status(400).json({ error: 'El username solo puede contener letras, números y guión bajo.' });
    }

    // Verificar duplicados
    const existing = await wrap.findOne(db.users, { $or: [{ email }, { username }] });
    if (existing) {
      const field = existing.email === email ? 'correo' : 'nombre de usuario';
      return res.status(409).json({ error: `Este ${field} ya está en uso.` });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await wrap.insert(db.users, {
      username,
      displayName,
      email,
      passwordHash,
      bio: '',
      followers: 0,
      following: 0,
    });

    const token = signToken({ id: user._id, username: user.username });
    res.status(201).json({
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    console.error('register error:', err);
    res.status(500).json({ error: 'Error al registrar usuario.' });
  }
});

// ── POST /api/auth/login ──────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email y contraseña son requeridos.' });
    }

    const user = await wrap.findOne(db.users, { email });
    if (!user) return res.status(401).json({ error: 'Correo o contraseña incorrectos.' });

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return res.status(401).json({ error: 'Correo o contraseña incorrectos.' });

    const token = signToken({ id: user._id, username: user.username });
    res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    console.error('login error:', err);
    res.status(500).json({ error: 'Error al iniciar sesión.' });
  }
});

// ── GET /api/auth/me ──────────────────────────────────────────────────────────
const { requireAuth } = require('../middleware/auth');
router.get('/me', requireAuth, async (req, res) => {
  try {
    const user = await wrap.findOne(db.users, { _id: req.user.id });
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado.' });
    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener usuario.' });
  }
});

// Remover campos sensibles antes de enviar
function sanitizeUser(user) {
  const { passwordHash, ...safe } = user;
  return { ...safe, id: safe._id };
}

module.exports = router;
