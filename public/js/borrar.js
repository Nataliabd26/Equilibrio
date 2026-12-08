/**
 * Escapa caracteres especiales para evitar inyección HTML (XSS)
 * al insertar valores de la base de datos en la tabla.
 */
function escaparHTML(texto = '') {
    return String(texto)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * Comprueba si la respuesta del servidor indica falta de sesión (401)
 * y, si es así, redirige al usuario a login.html.
 */
function manejarRespuestaAuth(res) {
    if (res.status === 401) {
        window.location.href = 'login.html';
        return true;
    }
    return false;
}

/**
 * Carga los planes y emociones del usuario autenticado desde la API
 * y rellena la tabla de borrado con sus registros.
 */
async function cargarListaBorrar() {
    try {
        // Incluimos credentials: 'include' para enviar la cookie httpOnly del JWT
        const res = await fetch('/api/todo', { credentials: 'include' });

        // Redirigir a login si la sesión no es válida o ha expirado
        if (manejarRespuestaAuth(res)) return;

        if (!res.ok) {
            throw new Error(`Error HTTP ${res.status}`);
        }

        const { planes = [], emociones = [] } = await res.json();
        const tabla = document.getElementById('listaBorrar');
        if (!tabla) return;

        tabla.innerHTML = '';

        // Pintar filas correspondientes a los planes del usuario
        planes.forEach((p) => agregarFila(tabla, 'planes', p.id, p.tarea));

        // Pintar filas correspondientes a las emociones del usuario
        emociones.forEach((e) => agregarFila(tabla, 'emociones', e.id, e.emocion));
    } catch (error) {
        console.error('Error al cargar registros para borrar:', error);
    }
}

/**
 * Añade una fila a la tabla indicando tipo, ID, información y botón de eliminar.
 */
function agregarFila(tabla, tipo, id, info) {
    const tipoSeguro = escaparHTML(tipo);
    const idSeguro = Number(id);
    const infoSegura = escaparHTML(info);

    tabla.innerHTML += `
        <tr>
            <td>${tipoSeguro}</td>
            <td>#${idSeguro}</td>
            <td>${infoSegura}</td>
            <td><button type="button" onclick="borrar('${tipoSeguro}', ${idSeguro})">Eliminar</button></td>
        </tr>`;
}

/**
 * Solicita al backend la eliminación del registro indicado (validando
 * en servidor que pertenece al usuario autenticado) y recarga la tabla.
 */
window.borrar = async (tipo, id) => {
    if (confirm('¿Seguro?')) {
        try {
            const res = await fetch(`/api/eliminar/${encodeURIComponent(tipo)}/${encodeURIComponent(id)}`, {
                method: 'DELETE',
                credentials: 'include'
            });

            if (manejarRespuestaAuth(res)) return;

            if (!res.ok) {
                const errData = await res.json().catch(() => ({}));
                alert(errData.message || 'No se pudo eliminar el registro');
                return;
            }

            await cargarListaBorrar();
        } catch (error) {
            console.error('Error al eliminar el registro:', error);
            alert('Error de conexión al eliminar el registro');
        }
    }
};

// Verificar sesión activa antes de cargar los registros protegidos
document.addEventListener('DOMContentLoaded', async () => {
    if (typeof window.verificarSesion === 'function') {
        const usuario = await window.verificarSesion(true);
        if (!usuario) return;
    }

    await cargarListaBorrar();
});