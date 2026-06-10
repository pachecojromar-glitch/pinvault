// src/routes/pins.js
const router = require('express').Router();
const { db, wrap } = require('../db/database');
const { requireAuth, optionalAuth } = require('../middleware/auth');

// ── GET /api/pins  (feed paginado, filtro por categoría) ──────────────────────
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { page = 1, limit = 20, category, search } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const lim  = Math.min(parseInt(limit), 50);

    let query = {};
    if (category) query.category = category;
    if (search) {
      const re = new RegExp(search, 'i');
      query.$or = [
        { title: re },
        { description: re },
        { tags: { $elemMatch: re } },
      ];
    }

    const allPins = await wrap.find(db.pins, query, { createdAt: -1 });
    const total   = allPins.length;
    const pins    = allPins.slice(skip, skip + lim);

    // Enriquecer con isSaved del usuario autenticado
    let savedSet = new Set();
    let likedSet = new Set();
    if (req.user) {
      const saves = await wrap.find(db.saves, { userId: req.user.id });
      const likes = await wrap.find(db.likes, { userId: req.user.id });
      savedSet = new Set(saves.map(s => s.pinId));
      likedSet = new Set(likes.map(l => l.pinId));
    }

    const enriched = pins.map(p => formatPin(p, savedSet, likedSet));

    res.json({
      pins: enriched,
      pagination: {
        page: parseInt(page),
        limit: lim,
        total,
        pages: Math.ceil(total / lim),
      },
    });
  } catch (err) {
    console.error('GET /pins error:', err);
    res.status(500).json({ error: 'Error al obtener pins.' });
  }
});

// ── GET /api/pins/:id ─────────────────────────────────────────────────────────
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const pin = await wrap.findOne(db.pins, { _id: req.params.id });
    if (!pin) return res.status(404).json({ error: 'Pin no encontrado.' });

    let isSaved = false, isLiked = false;
    if (req.user) {
      isSaved = !!(await wrap.findOne(db.saves, { userId: req.user.id, pinId: pin._id }));
      isLiked = !!(await wrap.findOne(db.likes, { userId: req.user.id, pinId: pin._id }));
    }

    res.json({ pin: formatPin(pin, new Set(isSaved ? [pin._id] : []), new Set(isLiked ? [pin._id] : [])) });
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener pin.' });
  }
});

// ── POST /api/pins ────────────────────────────────────────────────────────────
router.post('/', requireAuth, async (req, res) => {
  try {
    const { title, description, imageUrl, category, tags } = req.body;
    if (!title || !imageUrl) {
      return res.status(400).json({ error: 'title e imageUrl son requeridos.' });
    }

    // Obtener datos del autor
    const author = await wrap.findOne(db.users, { _id: req.user.id });

    const pin = await wrap.insert(db.pins, {
      title: title.trim(),
      description: description?.trim() || '',
      imageUrl,
      category: category || 'General',
      tags: Array.isArray(tags) ? tags : [],
      userId: req.user.id,
      username: author.username,
      displayName: author.displayName,
      likes: 0,
      saves: 0,
    });

    res.status(201).json({ pin: formatPin(pin) });
  } catch (err) {
    console.error('POST /pins error:', err);
    res.status(500).json({ error: 'Error al crear pin.' });
  }
});

// ── PUT /api/pins/:id ─────────────────────────────────────────────────────────
router.put('/:id', requireAuth, async (req, res) => {
  try {
    const pin = await wrap.findOne(db.pins, { _id: req.params.id });
    if (!pin) return res.status(404).json({ error: 'Pin no encontrado.' });
    if (pin.userId !== req.user.id) return res.status(403).json({ error: 'No autorizado.' });

    const { title, description, category, tags } = req.body;
    const updates = {};
    if (title)       updates.title = title.trim();
    if (description !== undefined) updates.description = description.trim();
    if (category)    updates.category = category;
    if (tags)        updates.tags = tags;

    await wrap.update(db.pins, { _id: pin._id }, { $set: updates });
    const updated = await wrap.findOne(db.pins, { _id: pin._id });
    res.json({ pin: formatPin(updated) });
  } catch (err) {
    res.status(500).json({ error: 'Error al actualizar pin.' });
  }
});

// ── DELETE /api/pins/:id ──────────────────────────────────────────────────────
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const pin = await wrap.findOne(db.pins, { _id: req.params.id });
    if (!pin) return res.status(404).json({ error: 'Pin no encontrado.' });
    if (pin.userId !== req.user.id) return res.status(403).json({ error: 'No autorizado.' });

    await Promise.all([
      wrap.remove(db.pins,     { _id: pin._id }, {}),
      wrap.remove(db.comments, { pinId: pin._id }, { multi: true }),
      wrap.remove(db.saves,    { pinId: pin._id }, { multi: true }),
      wrap.remove(db.likes,    { pinId: pin._id }, { multi: true }),
    ]);

    res.json({ message: 'Pin eliminado correctamente.' });
  } catch (err) {
    res.status(500).json({ error: 'Error al eliminar pin.' });
  }
});

// ── POST /api/pins/:id/like  (toggle) ─────────────────────────────────────────
router.post('/:id/like', requireAuth, async (req, res) => {
  try {
    const pin = await wrap.findOne(db.pins, { _id: req.params.id });
    if (!pin) return res.status(404).json({ error: 'Pin no encontrado.' });

    const existing = await wrap.findOne(db.likes, { userId: req.user.id, pinId: pin._id });
    let liked;
    if (existing) {
      await wrap.remove(db.likes, { _id: existing._id }, {});
      await wrap.update(db.pins, { _id: pin._id }, { $inc: { likes: -1 } });
      liked = false;
    } else {
      await wrap.insert(db.likes, { userId: req.user.id, pinId: pin._id });
      await wrap.update(db.pins, { _id: pin._id }, { $inc: { likes: 1 } });
      liked = true;
    }

    const updated = await wrap.findOne(db.pins, { _id: pin._id });
    res.json({ liked, likes: updated.likes });
  } catch (err) {
    res.status(500).json({ error: 'Error al dar like.' });
  }
});

// ── POST /api/pins/:id/save  (toggle) ─────────────────────────────────────────
router.post('/:id/save', requireAuth, async (req, res) => {
  try {
    const pin = await wrap.findOne(db.pins, { _id: req.params.id });
    if (!pin) return res.status(404).json({ error: 'Pin no encontrado.' });

    const existing = await wrap.findOne(db.saves, { userId: req.user.id, pinId: pin._id });
    let saved;
    if (existing) {
      await wrap.remove(db.saves, { _id: existing._id }, {});
      await wrap.update(db.pins, { _id: pin._id }, { $inc: { saves: -1 } });
      saved = false;
    } else {
      await wrap.insert(db.saves, { userId: req.user.id, pinId: pin._id });
      await wrap.update(db.pins, { _id: pin._id }, { $inc: { saves: 1 } });
      saved = true;
    }

    const updated = await wrap.findOne(db.pins, { _id: pin._id });
    res.json({ saved, saves: updated.saves });
  } catch (err) {
    res.status(500).json({ error: 'Error al guardar pin.' });
  }
});

// Helper: normalizar pin para respuesta
function formatPin(pin, savedSet = new Set(), likedSet = new Set()) {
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
    isSaved:     savedSet.has(pin._id),
    isLiked:     likedSet.has(pin._id),
    createdAt:   pin.createdAt,
    updatedAt:   pin.updatedAt,
  };
}

module.exports = router;
