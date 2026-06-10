// src/db/seed.js
// Ejecutar: node src/db/seed.js
// Carga datos de prueba en la base de datos embebida
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { db, wrap } = require('./database');

async function seed() {
  console.log('🌱 Iniciando seed de PinVault...\n');

  // Limpiar colecciones
  await Promise.all([
    wrap.remove(db.users,    {}, { multi: true }),
    wrap.remove(db.pins,     {}, { multi: true }),
    wrap.remove(db.comments, {}, { multi: true }),
    wrap.remove(db.saves,    {}, { multi: true }),
    wrap.remove(db.likes,    {}, { multi: true }),
  ]);
  console.log('✔ Colecciones limpiadas');

  // ─── USUARIOS ──────────────────────────────────────────────────────────────
  const hash = await bcrypt.hash('demo1234', 12);
  const users = await Promise.all([
    wrap.insert(db.users, { username: 'alexmoreno',    displayName: 'Alex Moreno',    email: 'alex@demo.com',   passwordHash: hash, bio: 'Arquitecto y fotógrafo. Quito, EC.',   followers: 1240, following: 88 }),
    wrap.insert(db.users, { username: 'sofiavalencia', displayName: 'Sofía Valencia', email: 'sofia@demo.com',  passwordHash: hash, bio: 'Diseñadora de marca y color.', followers: 3400, following: 200 }),
    wrap.insert(db.users, { username: 'carlosquito',   displayName: 'Carlos Q.',      email: 'carlos@demo.com', passwordHash: hash, bio: 'Fotógrafo callejero.',            followers: 870,  following: 55 }),
    wrap.insert(db.users, { username: 'lunaarts',      displayName: 'Luna Arts',      email: 'luna@demo.com',   passwordHash: hash, bio: 'Ilustradora. Tinta y acuarela.',    followers: 5600, following: 310 }),
  ]);
  console.log(`✔ ${users.length} usuarios creados  (contraseña de todos: demo1234)`);

  // ─── PINS ──────────────────────────────────────────────────────────────────
  const PINS_DATA = [
    { u: 0, title: 'Arquitectura minimalista en Japón',   description: 'Diseño interior de una residencia en Kyoto que fusiona el wabi-sabi con el modernismo contemporáneo.',          category: 'Arquitectura', tags: ['minimalismo','japón','diseño'],     imageUrl: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=600&q=80', likes: 2341, saves: 892 },
    { u: 1, title: 'Paleta otoñal para branding',         description: 'Exploración de colores cálidos para identidad de marca. Terracota, mostaza y verde salvia.',                    category: 'Diseño',       tags: ['branding','color','otoño'],        imageUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80', likes: 1876, saves: 654 },
    { u: 0, title: 'Receta: pasta al limón con alcaparras',description: 'Una receta sencilla pero elegante. El secreto está en el aceite de oliva extra virgen.',                       category: 'Gastronomía',  tags: ['pasta','receta','italiano'],       imageUrl: 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=600&q=80', likes: 3201, saves: 1102 },
    { u: 2, title: 'Fotografía callejera — Quito antiguo',description: 'Recorrido fotográfico por el Centro Histórico de Quito al amanecer. Luz dorada sobre la piedra colonial.',       category: 'Fotografía',   tags: ['quito','calle','amanecer'],        imageUrl: 'https://images.unsplash.com/photo-1558618047-3c4a13eb6e2e?w=600&q=80', likes: 4512, saves: 2001 },
    { u: 1, title: 'Setup de trabajo remoto minimalista', description: 'Un escritorio limpio potencia la concentración. Monitor ultrawide, teclado mecánico y planta de escritorio.',   category: 'Tecnología',   tags: ['setup','productividad','remote'],  imageUrl: 'https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=600&q=80', likes: 5832, saves: 3410 },
    { u: 3, title: 'Ilustración — formas orgánicas en tinta',description:'Serie usando tinta y acuarela sobre papel de algodón. Formas que evocan el movimiento del agua.',              category: 'Arte',         tags: ['ilustración','tinta','acuarela'],   imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&q=80', likes: 6741, saves: 4200 },
    { u: 2, title: 'Senderismo en el Cotopaxi',           description: 'Ruta de acceso al refugio del Cotopaxi a 4800 msnm. Equipo esencial y guía de preparación física.',           category: 'Aventura',     tags: ['senderismo','ecuador','volcán'],   imageUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=600&q=80', likes: 2980, saves: 1320 },
    { u: 3, title: 'Moda sostenible — lino natural',      description: 'Looks para el día a día usando telas naturales y tintes vegetales. Moda que cuida el planeta.',               category: 'Moda',         tags: ['sostenible','lino','moda'],        imageUrl: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600&q=80', likes: 3887, saves: 1750 },
    { u: 0, title: 'Dashboard UI — dark mode',            description: 'Exploración de interfaz analítica con modo oscuro. Jerarquía clara y microinteracciones sutiles.',             category: 'Diseño',       tags: ['ui','dashboard','darkmode'],       imageUrl: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600&q=80', likes: 7123, saves: 5001 },
    { u: 1, title: 'Jardín vertical interior',            description: 'Cómo crear un muro verde en espacios pequeños. Plantas suculentas y helechos en estructura modular.',          category: 'Hogar',        tags: ['plantas','hogar','diy'],           imageUrl: 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=600&q=80', likes: 4321, saves: 2100 },
    { u: 2, title: 'Café specialty en Cuenca',            description: 'Los mejores cafés de especialidad en Cuenca, Ecuador. Proceso, origen y notas de cata de granos locales.',    category: 'Gastronomía',  tags: ['café','cuenca','specialty'],       imageUrl: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600&q=80', likes: 2156, saves: 876 },
    { u: 3, title: 'Tipografía editorial — portadas',     description: 'Composiciones tipográficas para portadas de revista. Contraste entre serif clásico y sans-serif geométrico.', category: 'Diseño',       tags: ['tipografía','editorial','diseño'],  imageUrl: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=600&q=80', likes: 5432, saves: 3200 },
  ];

  const pins = await Promise.all(PINS_DATA.map(d =>
    wrap.insert(db.pins, {
      title: d.title, description: d.description,
      imageUrl: d.imageUrl, category: d.category, tags: d.tags,
      userId: users[d.u]._id, username: users[d.u].username, displayName: users[d.u].displayName,
      likes: d.likes, saves: d.saves,
    })
  ));
  console.log(`✔ ${pins.length} pins creados`);

  // ─── COMENTARIOS ───────────────────────────────────────────────────────────
  const COMMENTS_DATA = [
    { pin: 0, u: 1, text: '¡Impresionante! La forma en que la luz entra por las celosías crea esa atmósfera tan única del wabi-sabi.',                           likes: 24 },
    { pin: 0, u: 2, text: 'Viví en Kyoto 6 meses y esto captura perfectamente la esencia del diseño residencial japonés.',                                       likes: 18 },
    { pin: 0, u: 3, text: '¿Sabes el nombre del arquitecto? Me gustaría ver más proyectos de este estilo.',                                                      likes: 7 },
    { pin: 4, u: 0, text: '¿Qué monitor es ese? La relación de aspecto parece perfecta para desarrollo.',                                                        likes: 31 },
    { pin: 4, u: 2, text: 'El cable management está impecable. ¿Usaste pasacables o simplemente organización?',                                                  likes: 15 },
    { pin: 3, u: 1, text: 'El Centro Histórico al amanecer es mágico. Esta foto captura exactamente esa magia.',                                                  likes: 42 },
  ];

  const comments = await Promise.all(COMMENTS_DATA.map(d =>
    wrap.insert(db.comments, {
      pinId: pins[d.pin]._id, userId: users[d.u]._id,
      username: users[d.u].username, displayName: users[d.u].displayName,
      text: d.text, likes: d.likes,
    })
  ));
  console.log(`✔ ${comments.length} comentarios creados`);

  console.log('\n✅ Seed completado exitosamente.');
  console.log('   Usuarios de prueba: alex@demo.com | sofia@demo.com | carlos@demo.com | luna@demo.com');
  console.log('   Contraseña para todos: demo1234\n');
  process.exit(0);
}

seed().catch(err => { console.error('❌ Error en seed:', err); process.exit(1); });
