const form = document.getElementById('formBusqueda');
const tabla = document.getElementById('cuerpoTabla');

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
 * Si el servidor responde 401 (no autenticado o sesión caducada),
 * redirige al usuario a login.html.
 */
function manejarRespuestaAuth(res) {
    if (res.status === 401) {
        window.location.href = 'login.html';
        return true;
    }
    return false;
}

/**
 * Busca en los planes y emociones del usuario autenticado
 * según la palabra clave introducida en el input.
 */
async function buscar() {
    try {
        const inputBusqueda = document.getElementById('inputBusqueda');
        const texto = (inputBusqueda ? inputBusqueda.value : '').toLowerCase();

        // Enviamos cookies para que el backend devuelva solo los registros del usuario en sesión
        const res = await fetch('/api/todo', { credentials: 'include' });
        if (manejarRespuestaAuth(res)) return;

        if (!res.ok) {
            throw new Error(`Error HTTP ${res.status}`);
        }

        const { planes = [], emociones = [] } = await res.json();
        if (!tabla) return;

        tabla.innerHTML = '';

        // Mostrar Planes que coincidan
        planes
            .filter((p) => String(p.tarea || '').toLowerCase().includes(texto))
            .forEach((p) => {
                tabla.innerHTML += `
                    <tr>
                        <td>📅 Plan</td>
                        <td>${escaparHTML(p.fecha || '')}</td>
                        <td>${escaparHTML(p.tarea || '')}</td>
                    </tr>`;
            });

        // Mostrar Emociones que coincidan
        emociones
            .filter((e) =>
                String(e.emocion || '').toLowerCase().includes(texto) ||
                String(e.descripcion || '').toLowerCase().includes(texto)
            )
            .forEach((e) => {
                tabla.innerHTML += `
                    <tr>
                        <td>✨ Vibe</td>
                        <td>${escaparHTML(e.fecha || '')}</td>
                        <td><strong>${escaparHTML(e.emocion || '')}</strong>: ${escaparHTML(e.descripcion || '')}</td>
                    </tr>`;
            });
    } catch (error) {
        console.error('Error al buscar registros:', error);
    }
}

if (form) {
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        buscar();
    });
}

// Verificar sesión activa antes de ejecutar la carga inicial
document.addEventListener('DOMContentLoaded', async () => {
    if (typeof window.verificarSesion === 'function') {
        const usuario = await window.verificarSesion(true);
        if (!usuario) return;
    }

    await buscar(); // Carga inicial
});