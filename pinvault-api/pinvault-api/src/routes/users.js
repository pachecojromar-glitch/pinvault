// src/routes/users.js
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { db, wrap } = require('../db/database');
const { requireAuth } = require('../middleware/auth');

// ── GET /api/users/:username ──────────────────────────────────────────────────
router.get('/:username', async (req, res) => {
  try {
    const user = await wrap.findOne(db.users, { username: req.params.username });
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado.' });

    // Contar pins del usuario
    const pinCount = await wrap.count(db.pins, { userId: user._id });

    res.json({ user: { ...sanitizeUser(user), pinCount } });
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener usuario.' });
  }
});

// ── GET /api/users/:username/pins ─────────────────────────────────────────────
router.get('/:username/pins', async (req, res) => {
  try {
    const user = await wrap.findOne(db.users, { username: req.params.username });
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado.' });

    const pins = await wrap.find(db.pins, { userId: user._id }, { createdAt: -1 });
    res.json({ pins: pins.map(p => formatPin(p)) });
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener pins del usuario.' });
  }
});

// ── GET /api/users/:username/saved ────────────────────────────────────────────
router.get('/:username/saved', requireAuth, async (req, res) => {
  try {
    const user = await wrap.findOne(db.users, { username: req.params.username });
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado.' });

    // Solo el propio usuario puede ver sus guardados
    if (user._id !== req.user.id) {
      return res.status(403).json({ error: 'No autorizado.' });
    }

    const saves   = await wrap.find(db.saves, { userId: user._id });
    const pinIds  = saves.map(s => s.pinId);
    const pinList = await Promise.all(pinIds.map(id => wrap.findOne(db.pins, { _id: id })));
    const pins    = pinList.filter(Boolean);

    res.json({ pins: pins.map(p => ({ ...formatPin(p), isSaved: true })) });
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener pins guardados.' });
  }
});

// ── PUT /api/users/me  (editar perfil) ────────────────────────────────────────
router.put('/me', requireAuth, async (req, res) => {
  try {
    const { displayName, bio, password, newPassword } = req.body;
    const user = await wrap.findOne(db.users, { _id: req.user.id });
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado.' });

    const updates = {};
    if (displayName) updates.displayName = displayName.trim();
    if (bio !== undefined) updates.bio = bio.trim();

    // Cambio de contraseña
    if (newPassword) {
      if (!password) return res.status(400).json({ error: 'Debes ingresar tu contraseña actual.' });
      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) return res.status(401).json({ error: 'Contraseña actual incorrecta.' });
      if (newPassword.length < 6) return res.status(400).json({ error: 'La nueva contraseña debe tener al menos 6 caracteres.' });
      updates.passwordHash = await bcrypt.hash(newPassword, 12);
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'No hay cambios que aplicar.' });
    }

    await wrap.update(db.users, { _id: req.user.id }, { $set: updates });
    const updated = await wrap.findOne(db.users, { _id: req.user.id });
    res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    res.status(500).json({ error: 'Error al actualizar perfil.' });
  }
});

// Helpers
function sanitizeUser(user) {
  const { passwordHash, ...safe } = user;
  return { ...safe, id: safe._id };
}

function formatPin(pin) {
  return {
    id:          pin._id,
    title:       pin.title,
    description: pin.description,
    imageUrl:    pin.imageUrl,
    category:    pin.category,
    tags:        pin.tags || [],
    userId:      pin.userId,
    username:    pin.username,
    displayName: pin.displayName,
    likes:       pin.likes || 0,
    saves:       pin.saves || 0,
    createdAt:   pin.createdAt,
  };
}

module.exports = router;
