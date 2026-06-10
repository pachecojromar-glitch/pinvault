// src/app.js  —  PinVault REST API
require('dotenv').config();
const express = require('express');
const cors    = require('cors');

const authRoutes     = require('./routes/auth');
const pinsRoutes     = require('./routes/pins');
const commentsRoutes = require('./routes/comments');
const usersRoutes    = require('./routes/users');

const app  = express();
const PORT = process.env.PORT || 3001;

// ─── MIDDLEWARES GLOBALES ─────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// Log básico de peticiones (desarrollo)
if (process.env.NODE_ENV !== 'production') {
  app.use((req, _res, next) => {
    console.log(`${new Date().toISOString().slice(11,19)}  ${req.method.padEnd(6)} ${req.path}`);
    next();
  });
}

// ─── RUTAS ────────────────────────────────────────────────────────────────────
app.use('/api/auth',                authRoutes);
app.use('/api/pins',                pinsRoutes);
app.use('/api/pins',                commentsRoutes);   // nested: /api/pins/:pinId/comments
app.use('/api/users',               usersRoutes);

// Health check
app.get('/api/health', (_req, res) =>
  res.json({ status: 'ok', app: 'PinVault API', time: new Date().toISOString() })
);

// 404
app.use((_req, res) => res.status(404).json({ error: 'Ruta no encontrada.' }));

// Error handler global
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Error interno del servidor.' });
});

// ─── INICIAR SERVIDOR ─────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 PinVault API corriendo en http://localhost:${PORT}`);
  console.log(`   Health: http://localhost:${PORT}/api/health\n`);
});

module.exports = app;
