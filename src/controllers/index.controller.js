const path = require('path');
// Importamos la instancia de SQLite ya configurada (con foreign_keys y tablas creadas)
const db = require('../config/db');

const controller = {};

// Lista blanca de emociones permitidas para validar entradas desde el cliente
const EMOCIONES_VALIDAS = [
    'calma',
    'alegria',
    'estres',
    'cansancio',
    'gratitud',
    'decepcion',
    'enfado'
];

/**
 * Valida que el parámetro dinámico :tipo corresponda únicamente
 * a una tabla permitida ('planes' o 'emociones') para evitar inyección SQL.
 */
function validarTipo(tipo) {
    if (tipo === 'planes') return 'planes';
    if (tipo === 'emociones') return 'emociones';
    return null;
}

/**
 * 1. PÁGINA DE INICIO
 * Envía el archivo index.html cuando el usuario accede a la raíz.
 */
controller.index = (req, res) => {
    res.sendFile(path.join(__dirname, '../../public/index.html'));
};

/**
 * 2. OBTENER TODO (API)
 * Recupera únicamente los planes y emociones del usuario autenticado (req.usuario.id).
 */
controller.obtenerTodo = (req, res) => {
    try {
        const usuarioId = req.usuario.id;

        // Consultamos solo los planes pertenecientes al usuario autenticado
        const planes = db
            .prepare(`
                SELECT id, tarea, fecha, hora, creado_en
                FROM planes
                WHERE usuario_id = ?
                ORDER BY fecha ASC, hora ASC, id ASC
            `)
            .all(usuarioId);

        // Consultamos solo las emociones pertenecientes al usuario autenticado
        const emociones = db
            .prepare(`
                SELECT id, emocion, descripcion, fecha, creado_en
                FROM emociones
                WHERE usuario_id = ?
                ORDER BY fecha ASC, id ASC
            `)
            .all(usuarioId);

        return res.json({ planes, emociones });
    } catch (error) {
        console.error('Error al obtener datos de SQLite:', error);
        return res.status(500).json({ message: 'Error al leer la base de datos' });
    }
};

/**
 * 3. INSERTAR PLAN
 * Guarda una nueva tarea asociada al usuario autenticado y devuelve su lista actualizada.
 */
controller.insertarPlan = (req, res) => {
    try {
        const usuarioId = req.usuario.id;
        const tarea = (req.body.tarea || '').trim();
        const fecha = (req.body.fecha || '').trim();
        const hora = (req.body.hora || '').trim();

        // Validación básica de campos obligatorios
        if (!tarea || !fecha) {
            return res.status(400).json({ message: 'La tarea y la fecha son obligatorias' });
        }

        // Insertamos el plan vinculándolo mediante usuario_id
        const resultado = db
            .prepare(`
                INSERT INTO planes (usuario_id, tarea, fecha, hora)
                VALUES (?, ?, ?, ?)
            `)
            .run(usuarioId, tarea, fecha, hora);

        // Recuperamos la lista actualizada solo de este usuario
        const planes = db
            .prepare(`
                SELECT id, tarea, fecha, hora, creado_en
                FROM planes
                WHERE usuario_id = ?
                ORDER BY fecha ASC, hora ASC, id ASC
            `)
            .all(usuarioId);

        return res.status(201).json({
            message: 'Plan guardado con éxito',
            id: resultado.lastInsertRowid,
            planes
        });
    } catch (error) {
        console.error('Error al guardar el plan en SQLite:', error);
        return res.status(500).json({ message: 'Error al guardar el plan' });
    }
};

/**
 * 4. INSERTAR EMOCIÓN
 * Guarda un registro emocional y su nota de diario asociada al usuario autenticado.
 */
controller.insertarEmocion = (req, res) => {
    try {
        const usuarioId = req.usuario.id;
        const emocion = (req.body.emocion || '').trim().toLowerCase();
        const descripcion = (req.body.descripcion || '').trim();
        // Si no llega fecha desde el formulario, asignamos la fecha actual (YYYY-MM-DD)
        const fecha = (req.body.fecha || '').trim() || new Date().toISOString().split('T')[0];

        // Comprobamos que la emoción esté dentro de las opciones permitidas
        if (!emocion || !EMOCIONES_VALIDAS.includes(emocion)) {
            return res.status(400).json({ message: 'Selecciona una emoción válida' });
        }

        // Insertamos la emoción vinculada al usuario autenticado
        const resultado = db
            .prepare(`
                INSERT INTO emociones (usuario_id, emocion, descripcion, fecha)
                VALUES (?, ?, ?, ?)
            `)
            .run(usuarioId, emocion, descripcion, fecha);

        // Recuperamos la lista actualizada solo de este usuario
        const emociones = db
            .prepare(`
                SELECT id, emocion, descripcion, fecha, creado_en
                FROM emociones
                WHERE usuario_id = ?
                ORDER BY fecha ASC, id ASC
            `)
            .all(usuarioId);

        return res.status(201).json({
            message: 'Emoción registrada correctamente',
            id: resultado.lastInsertRowid,
            emociones
        });
    } catch (error) {
        console.error('Error al registrar la emoción en SQLite:', error);
        return res.status(500).json({ message: 'Error al registrar la emoción' });
    }
};

/**
 * 5. ACTUALIZAR REGISTRO
 * Modifica un plan o emoción concreto SIEMPRE comprobando que pertenece a req.usuario.id.
 */
controller.actualizar = (req, res) => {
    try {
        const usuarioId = req.usuario.id;
        const tabla = validarTipo(req.params.tipo);
        const idNum = parseInt(req.params.id, 10);

        if (!tabla || Number.isNaN(idNum)) {
            return res.status(400).json({ message: 'Tipo o ID no válido' });
        }

        if (tabla === 'planes') {
            // Buscamos el plan verificando tanto id como usuario_id (anti-IDOR)
            const actual = db
                .prepare('SELECT id, tarea, fecha, hora FROM planes WHERE id = ? AND usuario_id = ?')
                .get(idNum, usuarioId);

            if (!actual) {
                return res.status(404).json({ message: 'Registro no encontrado en planes' });
            }

            const tarea = (req.body.tarea ?? actual.tarea).trim();
            const fecha = (req.body.fecha ?? actual.fecha).trim();
            const hora = (req.body.hora ?? actual.hora).trim();

            if (!tarea || !fecha) {
                return res.status(400).json({ message: 'La tarea y la fecha son obligatorias' });
            }

            db.prepare(`
                UPDATE planes
                SET tarea = ?, fecha = ?, hora = ?
                WHERE id = ? AND usuario_id = ?
            `).run(tarea, fecha, hora, idNum, usuarioId);

            const datos = db
                .prepare('SELECT id, tarea, fecha, hora FROM planes WHERE id = ? AND usuario_id = ?')
                .get(idNum, usuarioId);

            return res.json({ message: 'Registro actualizado', datos });
        }

        // Rama para 'emociones': comprobamos pertenencia con id y usuario_id
        const actual = db
            .prepare('SELECT id, emocion, descripcion, fecha FROM emociones WHERE id = ? AND usuario_id = ?')
            .get(idNum, usuarioId);

        if (!actual) {
            return res.status(404).json({ message: 'Registro no encontrado en emociones' });
        }

        const emocion = (req.body.emocion ?? actual.emocion).trim().toLowerCase();
        const descripcion = (req.body.descripcion ?? actual.descripcion).trim();
        const fecha = (req.body.fecha ?? actual.fecha).trim();

        if (!emocion || !EMOCIONES_VALIDAS.includes(emocion)) {
            return res.status(400).json({ message: 'Selecciona una emoción válida' });
        }

        db.prepare(`
            UPDATE emociones
            SET emocion = ?, descripcion = ?, fecha = ?
            WHERE id = ? AND usuario_id = ?
        `).run(emocion, descripcion, fecha, idNum, usuarioId);

        const datos = db
            .prepare('SELECT id, emocion, descripcion, fecha FROM emociones WHERE id = ? AND usuario_id = ?')
            .get(idNum, usuarioId);

        return res.json({ message: 'Registro actualizado', datos });
    } catch (error) {
        console.error('Error al actualizar en SQLite:', error);
        return res.status(500).json({ message: 'Error en el servidor' });
    }
};

/**
 * 6. ELIMINAR REGISTRO
 * Elimina un plan o emoción solo si existe y pertenece a req.usuario.id.
 */
controller.eliminar = (req, res) => {
    try {
        const usuarioId = req.usuario.id;
        const tabla = validarTipo(req.params.tipo);
        const idNum = parseInt(req.params.id, 10);

        if (!tabla || Number.isNaN(idNum)) {
            return res.status(400).json({ message: 'Tipo o ID no válido' });
        }

        // Eliminamos filtrando por id y usuario_id para evitar borrar registros de terceros
        const resultado = db
            .prepare(`DELETE FROM ${tabla} WHERE id = ? AND usuario_id = ?`)
            .run(idNum, usuarioId);

        if (resultado.changes === 0) {
            return res.status(404).json({ message: `ID no encontrado en ${tabla}` });
        }

        return res.json({ message: `Eliminado correctamente de ${tabla}` });
    } catch (error) {
        console.error('Error al eliminar en SQLite:', error);
        return res.status(500).json({ message: 'Error al eliminar' });
    }
};

module.exports = controller;