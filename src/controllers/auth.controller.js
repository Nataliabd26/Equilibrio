const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

const authController = {};

const COOKIE_NAME = 'token';
const SALT_ROUNDS = 12;

function getCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 1000 * 60 * 60 * 24 * 7, // 7 días
  };
}

function signToken(usuario) {
  return jwt.sign(
    {
      id: usuario.id,
      nombre: usuario.nombre,
      email: usuario.email,
    },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

authController.register = async (req, res) => {
  try {
    const nombre = (req.body.nombre || '').trim();
    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password || '';

    if (!nombre || !email || !password) {
      return res.status(400).json({ message: 'Nombre, correo y contraseña obligatorios.' });
    }

    if (password.length < 8) {
      return res.status(400).json({ message: 'La contraseña debe tener al menos 8 caracteres.' });
    }

    const existente = db.prepare('SELECT id FROM usuarios WHERE email = ?').get(email);
    if (existente) {
      return res.status(409).json({ message: 'Ya existe una cuenta registrada con ese correo.' });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const info = db
      .prepare('INSERT INTO usuarios (nombre, email, password_hash) VALUES (?, ?, ?)')
      .run(nombre, email, passwordHash);

    const usuario = {
      id: info.lastInsertRowid,
      nombre,
      email,
    };

    const token = signToken(usuario);
    res.cookie(COOKIE_NAME, token, getCookieOptions());

    return res.status(201).json({
      message: 'Cuenta creada correctamente',
      usuario,
    });
  } catch (error) {
    console.error('Error en registro:', error);
    return res.status(500).json({ message: 'Error al registrar el usuario.' });
  }
};

authController.login = async (req, res) => {
  try {
    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password || '';

    if (!email || !password) {
      return res.status(400).json({ message: 'Introduce tu correo y contraseña.' });
    }

    const usuarioDB = db
      .prepare('SELECT id, nombre, email, password_hash FROM usuarios WHERE email = ?')
      .get(email);

    if (!usuarioDB) {
      return res.status(401).json({ message: 'Credenciales incorrectas.' });
    }

    const passwordValida = await bcrypt.compare(password, usuarioDB.password_hash);
    if (!passwordValida) {
      return res.status(401).json({ message: 'Credenciales incorrectas.' });
    }

    const usuario = {
      id: usuarioDB.id,
      nombre: usuarioDB.nombre,
      email: usuarioDB.email,
    };

    const token = signToken(usuario);
    res.cookie(COOKIE_NAME, token, getCookieOptions());

    return res.json({
      message: 'Inicio de sesión correcto',
      usuario,
    });
  } catch (error) {
    console.error('Error en login:', error);
    return res.status(500).json({ message: 'Error al iniciar sesión.' });
  }
};

authController.logout = (req, res) => {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  });
  return res.json({ message: 'Sesión cerrada correctamente.' });
};

authController.me = (req, res) => {
  return res.json({ usuario: req.usuario });
};

module.exports = authController;