const btnCargar = document.getElementById('btnCargar');
const formEdit = document.getElementById('formEdit');
const contenedor = document.getElementById('contenedorInputs');
const tabla = document.getElementById('listaActualizar');

/**
 * Escapa caracteres especiales para evitar inyección HTML (XSS)
 * al insertar valores de la base de datos en el DOM.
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
 * Comprueba si el servidor responde 401 (sin sesión o token caducado)
 * y redirige a login.html si ocurre.
 */
function manejarRespuestaAuth(res) {
    if (res.status === 401) {
        window.location.href = 'login.html';
        return true;
    }
    return false;
}

/**
 * Carga todos los registros del usuario autenticado para que vea los ids disponibles
 */
async function cargarLista() {
    try {
        const res = await fetch('/api/todo', { credentials: 'include' });
        if (manejarRespuestaAuth(res)) return;

        if (!res.ok) {
            throw new Error(`Error HTTP ${res.status}`);
        }

        const { planes = [], emociones = [] } = await res.json();
        if (!tabla) return;
        tabla.innerHTML = '';

        // Renderizar Planes
        planes.forEach((p) => {
            const fila = document.createElement('tr');
            const idSeguro = Number(p.id);
            fila.innerHTML = `
                <td>planes</td>
                <td>#${idSeguro}</td>
                <td>${escaparHTML(p.tarea)}</td>
                <td><button type="button" onclick="prepararEdicion('planes', ${idSeguro})">EDITAR</button></td>
            `;
            tabla.appendChild(fila);
        });

        // Renderizar Emociones
        emociones.forEach((e) => {
            const fila = document.createElement('tr');
            const idSeguro = Number(e.id);
            fila.innerHTML = `
                <td>emociones</td>
                <td>#${idSeguro}</td>
                <td><strong>${escaparHTML(e.emocion)}</strong>: ${escaparHTML(e.descripcion || '')}</td>
                <td><button type="button" onclick="prepararEdicion('emociones', ${idSeguro})">EDITAR</button></td>
            `;
            tabla.appendChild(fila);
        });
    } catch (error) {
        console.error('Error al cargar la lista:', error);
    }
}

/**
 * Carga los datos de un registro específico en el formulario
 */
window.prepararEdicion = async (tipo, id) => {
    try {
        // Sincronizar el selector y el input de arriba por si el usuario los usa
        document.getElementById('tipoActualizar').value = tipo;
        document.getElementById('idActualizar').value = id;

        const res = await fetch('/api/todo', { credentials: 'include' });
        if (manejarRespuestaAuth(res)) return;

        if (!res.ok) {
            throw new Error(`Error HTTP ${res.status}`);
        }

        const data = await res.json();
        const lista = Array.isArray(data[tipo]) ? data[tipo] : [];
        const registro = lista.find((x) => Number(x.id) === Number(id));

        if (registro) {
            formEdit.style.display = 'block';
            if (tipo === 'planes') {
                contenedor.innerHTML = `
                    <label for="campo1">Tarea:</label>
                    <input type="text" id="campo1" value="${escaparHTML(registro.tarea)}" required>
                    <label for="campo2">Hora:</label>
                    <input type="time" id="campo2" value="${escaparHTML(registro.hora || '')}">
                    <input type="hidden" id="fechaPlan" value="${escaparHTML(registro.fecha || '')}">
                `;
            } else {
                const emocionActual = String(registro.emocion || '').toLowerCase();
                contenedor.innerHTML = `
                    <label for="campo2">Emoción:</label>
                    <select id="campo2">
                        <option value="calma" ${emocionActual === 'calma' ? 'selected' : ''}>Calma 🌿</option>
                        <option value="alegria" ${emocionActual === 'alegria' ? 'selected' : ''}>Alegría ✨</option>
                        <option value="cansancio" ${emocionActual === 'cansancio' ? 'selected' : ''}>Cansancio ☁️</option>
                        <option value="estres" ${emocionActual === 'estres' ? 'selected' : ''}>Estrés 🔥</option>
                        <option value="gratitud" ${emocionActual === 'gratitud' ? 'selected' : ''}>Gratitud 🙏</option>
                        <option value="decepcion" ${emocionActual === 'decepcion' ? 'selected' : ''}>Decepción 🌧️</option>
                        <option value="enfado" ${emocionActual === 'enfado' ? 'selected' : ''}>Enfado ⚡</option>
                    </select>
                    <label for="campo1">Descripción / Diario:</label>
                    <textarea id="campo1" rows="4">${escaparHTML(registro.descripcion || '')}</textarea>
                    <input type="hidden" id="fechaEmo" value="${escaparHTML(registro.fecha || '')}">
                `;
            }
            formEdit.scrollIntoView({ behavior: 'smooth' });
        } else {
            alert('No se encontró el registro');
        }
    } catch (error) {
        console.error('Error al preparar la edición:', error);
    }
};

/**
 * Evento para el botón de búsqueda
 */
if (btnCargar) {
    btnCargar.addEventListener('click', () => {
        const tipo = document.getElementById('tipoActualizar').value;
        const id = document.getElementById('idActualizar').value;
        if (id) {
            window.prepararEdicion(tipo, parseInt(id, 10));
        } else {
            alert('Por favor, introduce un ID');
        }
    });
}

/**
 * Envío de los datos actualizados al servidor
 */
if (formEdit) {
    formEdit.addEventListener('submit', async (e) => {
        e.preventDefault();
        const tipo = document.getElementById('tipoActualizar').value;
        const id = document.getElementById('idActualizar').value;

        let body = {};
        if (tipo === 'planes') {
            body = {
                tarea: document.getElementById('campo1').value,
                hora: document.getElementById('campo2').value,
                fecha: document.getElementById('fechaPlan').value
            };
        } else {
            body = {
                descripcion: document.getElementById('campo1').value,
                emocion: document.getElementById('campo2').value,
                fecha: document.getElementById('fechaEmo').value
            };
        }

        try {
            const res = await fetch(`/api/actualizar/${encodeURIComponent(tipo)}/${encodeURIComponent(id)}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(body)
            });

            if (manejarRespuestaAuth(res)) return;

            if (res.ok) {
                alert('¡Cambios guardados con éxito! ✨');
                formEdit.style.display = 'none';
                document.getElementById('idActualizar').value = '';
                await cargarLista(); // Refrescar tabla visual
            } else {
                const errData = await res.json().catch(() => ({}));
                alert(errData.message || 'Error al actualizar');
            }
        } catch (error) {
            console.error('Error en la petición:', error);
        }
    });
}

// Verificar sesión y realizar carga inicial al entrar en la página
document.addEventListener('DOMContentLoaded', async () => {
    if (typeof window.verificarSesion === 'function') {
        const usuario = await window.verificarSesion(true);
        if (!usuario) return;
    }

    await cargarLista();
});