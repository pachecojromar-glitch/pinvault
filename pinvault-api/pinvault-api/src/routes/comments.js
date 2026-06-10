// src/routes/comments.js
const router = require('express').Router();
const { db, wrap } = require('../db/database');
const { requireAuth } = require('../middleware/auth');

// ── GET /api/pins/:pinId/comments ─────────────────────────────────────────────
router.get('/:pinId/comments', async (req, res) => {
  try {
    const comments = await wrap.find(db.comments, { pinId: req.params.pinId }, { createdAt: 1 });
    res.json({ comments: comments.map(formatComment) });
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener comentarios.' });
  }
});

// ── POST /api/pins/:pinId/comments ────────────────────────────────────────────
router.post('/:pinId/comments', requireAuth, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'El comentario no puede estar vacío.' });
    }

    const pin = await wrap.findOne(db.pins, { _id: req.params.pinId });
    if (!pin) return res.status(404).json({ error: 'Pin no encontrado.' });

    const author = await wrap.findOne(db.users, { _id: req.user.id });

    const comment = await wrap.insert(db.comments, {
      pinId:       req.params.pinId,
      userId:      req.user.id,
      username:    author.username,
      displayName: author.displayName,
      text:        text.trim(),
      likes:       0,
    });

    res.status(201).json({ comment: formatComment(comment) });
  } catch (err) {
    res.status(500).json({ error: 'Error al agregar comentario.' });
  }
});

// ── DELETE /api/pins/:pinId/comments/:id ──────────────────────────────────────
router.delete('/:pinId/comments/:id', requireAuth, async (req, res) => {
  try {
    const comment = await wrap.findOne(db.comments, { _id: req.params.id });
    if (!comment) return res.status(404).json({ error: 'Comentario no encontrado.' });
    if (comment.userId !== req.user.id) return res.status(403).json({ error: 'No autorizado.' });

    await wrap.remove(db.comments, { _id: comment._id }, {});
    res.json({ message: 'Comentario eliminado.' });
  } catch (err) {
    res.status(500).json({ error: 'Error al eliminar comentario.' });
  }
});

function formatComment(c) {
  return {
    id:          c._id,
    pinId:       c.pinId,
    userId:      c.userId,
    username:    c.username,
    displayName: c.displayName,
    text:        c.text,
    likes:       c.likes || 0,
    createdAt:   c.createdAt,
  };
}

module.exports = router;
