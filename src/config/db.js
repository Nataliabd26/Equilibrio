const path = require('path');
const Database = require('better-sqlite3');

// Cargar variables de entorno si se ejecuta este módulo de forma aislada
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

// Ruta del archivo de base de datos SQLite en src/equilibrio.db
const dbPath = path.join(__dirname, '../equilibrio.db');
const db = new Database(dbPath);

// Activar claves foráneas (necesario en SQLite para FOREIGN KEY y ON DELETE CASCADE)
db.pragma('foreign_keys = ON');

// Crear tablas si aún no existen
db.exec(`
  CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    creado_en TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS planes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER NOT NULL,
    tarea TEXT NOT NULL,
    fecha TEXT NOT NULL,
    hora TEXT DEFAULT '',
    creado_en TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS emociones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER NOT NULL,
    emocion TEXT NOT NULL,
    descripcion TEXT DEFAULT '',
    fecha TEXT NOT NULL,
    creado_en TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_planes_usuario ON planes(usuario_id);
  CREATE INDEX IF NOT EXISTS idx_emociones_usuario ON emociones(usuario_id);
`);

module.exports = db;