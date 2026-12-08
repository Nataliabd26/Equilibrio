const express = require('express');
const router = express.Router();
const controller = require('../controllers/index.controller');
const authMiddleware = require('../middlewares/authMiddleware');

router.get('/', controller.index);

// Rutas protegidas por autenticación JWT
router.get('/api/todo', authMiddleware, controller.obtenerTodo);
router.post('/api/planes', authMiddleware, controller.insertarPlan);
router.post('/api/emociones', authMiddleware, controller.insertarEmocion);
router.put('/api/actualizar/:tipo/:id', authMiddleware, controller.actualizar);
router.delete('/api/eliminar/:tipo/:id', authMiddleware, controller.eliminar);

module.exports = router;