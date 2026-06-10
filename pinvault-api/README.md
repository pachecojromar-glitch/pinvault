# PinVault API — Documentación

## Stack

| Componente | Tecnología |
|------------|-----------|
| Runtime    | Node.js + Express |
| Base de datos | **NeDB** (embebida, archivos `.db` locales — sin servidor externo) |
| Autenticación | JWT (Bearer token) |
| Seguridad  | bcryptjs (hash de contraseñas) |

La base de datos **vive dentro de la API** en el directorio `./data/`. No requiere instalar PostgreSQL, MySQL ni nada externo.

---

## Instalación y arranque

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar variables de entorno
cp .env.example .env
# Editar .env y cambiar JWT_SECRET por un valor seguro

# 3. Cargar datos de prueba (opcional)
npm run seed

# 4. Iniciar servidor
npm start
# → http://localhost:3001
```

---

## Estructura del proyecto

```
pinvault-api/
├── data/                  ← archivos .db (BD embebida, se crean automáticamente)
│   ├── users.db
│   ├── pins.db
│   ├── comments.db
│   ├── saves.db
│   └── likes.db
├── src/
│   ├── app.js             ← entrada principal (servidor Express)
│   ├── db/
│   │   ├── database.js    ← inicialización NeDB + helpers async/await
│   │   └── seed.js        ← datos de prueba
│   ├── middleware/
│   │   └── auth.js        ← JWT: requireAuth / optionalAuth / signToken
│   └── routes/
│       ├── auth.js        ← registro, login, perfil propio
│       ├── pins.js        ← CRUD pins + like + save
│       ├── comments.js    ← comentarios por pin
│       └── users.js       ← perfil público + pins de usuario
├── .env
├── .env.example
└── package.json
```

---

## Variables de entorno (.env)

| Variable       | Descripción                         | Default |
|----------------|-------------------------------------|---------|
| `PORT`         | Puerto del servidor                 | `3001`  |
| `JWT_SECRET`   | Secreto para firmar tokens JWT      | *(requerido)* |
| `JWT_EXPIRES_IN` | Duración del token               | `7d`    |
| `DB_DIR`       | Ruta del directorio de datos        | `./data` |

---

## Endpoints

### Autenticación

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| POST | `/api/auth/register` | — | Registrar nuevo usuario |
| POST | `/api/auth/login` | — | Iniciar sesión |
| GET  | `/api/auth/me` | ✅ JWT | Datos del usuario autenticado |

#### POST /api/auth/register
```json
// Body
{ "username": "omar_s", "displayName": "Omar Segura", "email": "omar@ejemplo.com", "password": "mipass123" }

// Respuesta 201
{ "token": "eyJ...", "user": { "id": "...", "username": "omar_s", "displayName": "Omar Segura", ... } }
```

#### POST /api/auth/login
```json
// Body
{ "email": "omar@ejemplo.com", "password": "mipass123" }

// Respuesta 200
{ "token": "eyJ...", "user": { ... } }
```

---

### Pins

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| GET    | `/api/pins` | Opcional | Feed de pins (paginado, filtros) |
| GET    | `/api/pins/:id` | Opcional | Detalle de un pin |
| POST   | `/api/pins` | ✅ JWT | Crear pin |
| PUT    | `/api/pins/:id` | ✅ JWT | Editar pin (solo autor) |
| DELETE | `/api/pins/:id` | ✅ JWT | Eliminar pin (solo autor) |
| POST   | `/api/pins/:id/like` | ✅ JWT | Toggle like |
| POST   | `/api/pins/:id/save` | ✅ JWT | Toggle guardar |

#### GET /api/pins — parámetros de query
| Parámetro | Tipo | Descripción |
|-----------|------|-------------|
| `page` | number | Página (default: 1) |
| `limit` | number | Items por página (máx 50, default: 20) |
| `category` | string | Filtrar por categoría |
| `search` | string | Buscar en título, descripción y tags |

```bash
GET /api/pins?page=1&limit=12&category=Diseño
GET /api/pins?search=quito
```

#### POST /api/pins
```json
// Body
{
  "title": "Mi primer pin",
  "description": "Descripción opcional",
  "imageUrl": "https://...",
  "category": "Fotografía",
  "tags": ["viaje", "quito"]
}
```

#### POST /api/pins/:id/like  —  Toggle (ida y vuelta)
```json
// Respuesta
{ "liked": true, "likes": 2342 }
```

---

### Comentarios

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| GET    | `/api/pins/:pinId/comments` | — | Listar comentarios de un pin |
| POST   | `/api/pins/:pinId/comments` | ✅ JWT | Agregar comentario |
| DELETE | `/api/pins/:pinId/comments/:id` | ✅ JWT | Eliminar comentario (solo autor) |

---

### Usuarios

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| GET    | `/api/users/:username` | — | Perfil público |
| GET    | `/api/users/:username/pins` | — | Pins del usuario |
| GET    | `/api/users/:username/saved` | ✅ JWT | Pins guardados (solo propio) |
| PUT    | `/api/users/me` | ✅ JWT | Editar perfil / cambiar contraseña |

---

## Uso del token JWT

Todas las rutas marcadas con ✅ JWT requieren el header:

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6...
```

---

## Modelo de datos

### users
```
_id, username, displayName, email, passwordHash, bio, followers, following, createdAt, updatedAt
```

### pins
```
_id, title, description, imageUrl, category, tags[], userId, username, displayName, likes, saves, createdAt, updatedAt
```

### comments
```
_id, pinId, userId, username, displayName, text, likes, createdAt
```

### saves  (tabla pivote)
```
_id, userId, pinId
```

### likes  (tabla pivote)
```
_id, userId, pinId
```

---

## Conectar el front-end (pinvault)

Reemplazar el objeto `DB` en `js/app.js` con llamadas `fetch` a esta API.

Ejemplo de login:
```javascript
const res = await fetch('http://localhost:3001/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password })
});
const { token, user } = await res.json();
sessionStorage.setItem('pv_token', token);
sessionStorage.setItem('pv_session', JSON.stringify(user));
```

Ejemplo de cargar pins:
```javascript
const token = sessionStorage.getItem('pv_token');
const res = await fetch('http://localhost:3001/api/pins?page=1&limit=20', {
  headers: token ? { Authorization: `Bearer ${token}` } : {}
});
const { pins, pagination } = await res.json();
```
