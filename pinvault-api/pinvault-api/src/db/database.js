// src/db/database.js
// ─────────────────────────────────────────────────────────────────────────────
// Base de datos embebida NeDB — crea archivos .db en /data
// No requiere servidor externo (PostgreSQL, MySQL, etc.)
// ─────────────────────────────────────────────────────────────────────────────
const Datastore = require('@seald-io/nedb');
const path = require('path');
const fs = require('fs');

const DB_DIR = process.env.DB_DIR || './data';

// Crear directorio de datos si no existe
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

// Colecciones (equivalente a tablas en SQL)
const db = {
  users: new Datastore({
    filename: path.join(DB_DIR, 'users.db'),
    autoload: true,
    timestampData: true,          // agrega createdAt / updatedAt automático
  }),
  pins: new Datastore({
    filename: path.join(DB_DIR, 'pins.db'),
    autoload: true,
    timestampData: true,
  }),
  comments: new Datastore({
    filename: path.join(DB_DIR, 'comments.db'),
    autoload: true,
    timestampData: true,
  }),
  saves: new Datastore({
    filename: path.join(DB_DIR, 'saves.db'),   // tabla pivot users ↔ pins
    autoload: true,
  }),
  likes: new Datastore({
    filename: path.join(DB_DIR, 'likes.db'),
    autoload: true,
  }),
};

// ─── ÍNDICES ÚNICOS ───────────────────────────────────────────────────────────
db.users.ensureIndex({ fieldName: 'email',    unique: true });
db.users.ensureIndex({ fieldName: 'username', unique: true });
db.saves.ensureIndex({ fieldName: 'userId' });
db.saves.ensureIndex({ fieldName: 'pinId' });
db.likes.ensureIndex({ fieldName: 'userId' });
db.likes.ensureIndex({ fieldName: 'pinId' });
db.pins.ensureIndex({ fieldName: 'userId' });
db.comments.ensureIndex({ fieldName: 'pinId' });

// ─── PROMISIFY HELPERS ────────────────────────────────────────────────────────
// NeDB es callback-based; estos helpers devuelven Promises para async/await
const wrap = {
  find:    (col, query, sort = {})   => new Promise((res, rej) => col.find(query).sort(sort).exec((e, d) => e ? rej(e) : res(d))),
  findOne: (col, query)              => new Promise((res, rej) => col.findOne(query, (e, d) => e ? rej(e) : res(d))),
  insert:  (col, doc)                => new Promise((res, rej) => col.insert(doc, (e, d) => e ? rej(e) : res(d))),
  update:  (col, query, update, opt) => new Promise((res, rej) => col.update(query, update, opt || {}, (e, n) => e ? rej(e) : res(n))),
  remove:  (col, query, opt)         => new Promise((res, rej) => col.remove(query, opt || {}, (e, n) => e ? rej(e) : res(n))),
  count:   (col, query)              => new Promise((res, rej) => col.count(query, (e, n) => e ? rej(e) : res(n))),
};

module.exports = { db, wrap };
