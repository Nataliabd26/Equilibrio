const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const express = require('express');
const cookieParser = require('cookie-parser');

// Inicializa la conexión a SQLite y crea las tablas si no existen
require('./config/db');

const authRoutes = require('./routes/auth.routes');
const indexRoutes = require('./routes/index.routes');

const app = express();

// Middlewares globales
app.use(express.json());
app.use(cookieParser());

// Archivos estáticos de la carpeta public
app.use(express.static(path.join(__dirname, '../public')));

// Rutas de autenticación y API
app.use('/api/auth', authRoutes);
app.use('/', indexRoutes);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor a la espera de conexiones en http://localhost:${PORT}`);
});