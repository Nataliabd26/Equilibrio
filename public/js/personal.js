let planesCache = [];
let emocionesCache = [];
let registroEditando = null; // { tipo: 'planes' | 'emociones', id: number }

/**
 * Escapa caracteres especiales para evitar inyección HTML (XSS)
 * al insertar datos provenientes de la base de datos en el DOM.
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
 * Si el backend responde 401 (no autenticado o token caducado),
 * redirige al usuario a login.html para que inicie sesión.
 */
function manejarRespuestaAuth(res) {
    if (res.status === 401) {
        window.location.href = 'login.html';
        return true;
    }
    return false;
}

/**
 * Asigna la fecha de hoy por defecto al campo de fecha de tareas.
 */
function ponerFechaHoy() {
    const inputFecha = document.getElementById('fechaPlanPersonal');
    if (inputFecha) {
        inputFecha.value = new Date().toISOString().split('T')[0];
    }
}

/**
 * Renderiza el formulario inline de edición sobre la tarjeta seleccionada.
 */
function renderizarFormularioEdicion(registro, tipo) {
    if (tipo === 'planes') {
        return `
            <form class="panel-edicion-inline" onsubmit="guardarEdicionPersonal(event, 'planes', ${Number(registro.id)})">
                <label>Tarea</label>
                <input type="text" name="tarea" value="${escaparHTML(registro.tarea || '')}" required>
                <label>Fecha</label>
                <input type="date" name="fecha" value="${escaparHTML(registro.fecha || '')}" required>
                <label>Hora</label>
                <input type="time" name="hora" value="${escaparHTML(registro.hora || '')}">
                <div class="acciones-inline">
                    <button type="submit">Guardar</button>
                    <button type="button" class="btn-secundario" onclick="cancelarEdicionPersonal()">Cancelar</button>
                </div>
            </form>`;
    }

    const emocionActual = String(registro.emocion || '').toLowerCase();
    return `
        <form class="panel-edicion-inline" onsubmit="guardarEdicionPersonal(event, 'emociones', ${Number(registro.id)})">
            <label>Emoción</label>
            <select name="emocion">
                <option value="calma" ${emocionActual === 'calma' ? 'selected' : ''}>Calma 🌿</option>
                <option value="alegria" ${emocionActual === 'alegria' ? 'selected' : ''}>Alegría ✨</option>
                <option value="cansancio" ${emocionActual === 'cansancio' ? 'selected' : ''}>Cansancio ☁️</option>
                <option value="estres" ${emocionActual === 'estres' ? 'selected' : ''}>Estrés 🔥</option>
                <option value="gratitud" ${emocionActual === 'gratitud' ? 'selected' : ''}>Gratitud 🙏</option>
                <option value="decepcion" ${emocionActual === 'decepcion' ? 'selected' : ''}>Decepción 😔</option>
                <option value="enfado" ${emocionActual === 'enfado' ? 'selected' : ''}>Enfado 😡</option>
            </select>
            <label>Mini Diario</label>
            <textarea name="descripcion" rows="3">${escaparHTML(registro.descripcion || '')}</textarea>
            <input type="hidden" name="fecha" value="${escaparHTML(registro.fecha || '')}">
            <div class="acciones-inline">
                <button type="submit">Guardar</button>
                <button type="button" class="btn-secundario" onclick="cancelarEdicionPersonal()">Cancelar</button>
            </div>
        </form>`;
}

/**
 * Pinta las listas de planes y emociones con los iconos de lápiz (editar)
 * y papelera (borrar) alineados a la derecha de cada tarjeta.
 */
function pintarListasPersonales() {
    // 1. Actualizar contador de planes y última emoción registrada
    const elCountPlanes = document.getElementById('count-planes');
    const elLastVibe = document.getElementById('last-vibe');

    if (elCountPlanes) {
        elCountPlanes.innerText = planesCache.length;
    }

    if (elLastVibe) {
        elLastVibe.innerText = emocionesCache.length > 0
            ? emocionesCache[emocionesCache.length - 1].emocion
            : '--';
    }

    // 2. Pintar Planes (Agenda) del usuario
    const contenedorPlanes = document.getElementById('lista-planes-personal');
    if (contenedorPlanes) {
        contenedorPlanes.innerHTML = planesCache.length > 0
            ? planesCache.map((p) => {
                const idSeguro = Number(p.id);
                const horaTexto = p.hora ? ` | ⏰ ${escaparHTML(p.hora)}` : '';
                const editandoEsta = registroEditando &&
                    registroEditando.tipo === 'planes' &&
                    Number(registroEditando.id) === idSeguro;

                return `
                    <div class="tarjeta item-personal">
                        <div class="item-personal-contenido">
                            <p><strong>${escaparHTML(p.tarea)}</strong></p>
                            <small>📅 ${escaparHTML(p.fecha)}${horaTexto}</small>
                            ${editandoEsta ? renderizarFormularioEdicion(p, 'planes') : ''}
                        </div>
                        <div class="item-personal-acciones">
                            <button type="button" class="btn-icono-accion" title="Editar tarea" aria-label="Editar tarea" onclick="abrirEdicionPersonal('planes', ${idSeguro})">✏️</button>
                            <button type="button" class="btn-icono-accion btn-icono-borrar" title="Borrar tarea" aria-label="Borrar tarea" onclick="borrarRegistroPersonal('planes', ${idSeguro})">🗑️</button>
                        </div>
                    </div>`;
            }).join('')
            : '<p>No hay tareas.</p>';
    }

    // 3. Pintar Emociones (Diario) del usuario
    const contenedorEmociones = document.getElementById('lista-emociones-personal');
    if (contenedorEmociones) {
        contenedorEmociones.innerHTML = emocionesCache.length > 0
            ? emocionesCache.map((e) => {
                const idSeguro = Number(e.id);
                const editandoEsta = registroEditando &&
                    registroEditando.tipo === 'emociones' &&
                    Number(registroEditando.id) === idSeguro;

                return `
                    <div class="tarjeta item-personal" style="border-left: 4px solid var(--acento);">
                        <div class="item-personal-contenido">
                            <p><strong>${escaparHTML(String(e.emocion || '').toUpperCase())}</strong></p>
                            <p>"${escaparHTML(e.descripcion || '')}"</p>
                            <small>${escaparHTML(e.fecha || '')}</small>
                            ${editandoEsta ? renderizarFormularioEdicion(e, 'emociones') : ''}
                        </div>
                        <div class="item-personal-acciones">
                            <button type="button" class="btn-icono-accion" title="Editar nota" aria-label="Editar nota" onclick="abrirEdicionPersonal('emociones', ${idSeguro})">✏️</button>
                            <button type="button" class="btn-icono-accion btn-icono-borrar" title="Borrar nota" aria-label="Borrar nota" onclick="borrarRegistroPersonal('emociones', ${idSeguro})">🗑️</button>
                        </div>
                    </div>`;
            }).join('')
            : '<p>Diario vacío.</p>';
    }
}

/**
 * Carga los planes y emociones del usuario autenticado desde SQLite.
 */
async function cargarDatosPersonales() {
    try {
        const res = await fetch('/api/todo', { credentials: 'include' });
        if (manejarRespuestaAuth(res)) return;

        if (!res.ok) {
            throw new Error(`Error HTTP ${res.status}`);
        }

        const data = await res.json();
        planesCache = Array.isArray(data.planes) ? data.planes : [];
        emocionesCache = Array.isArray(data.emociones) ? data.emociones : [];

        pintarListasPersonales();
    } catch (e) {
        console.error('Error al cargar datos personales:', e);
    }
}

/**
 * Abre la edición inline para la tarea o nota seleccionada.
 */
window.abrirEdicionPersonal = (tipo, id) => {
    registroEditando = { tipo, id: Number(id) };
    pintarListasPersonales();
};

/**
 * Cancela la edición inline activa.
 */
window.cancelarEdicionPersonal = () => {
    registroEditando = null;
    pintarListasPersonales();
};

/**
 * Envía los cambios de un plan o emoción específica al backend.
 */
window.guardarEdicionPersonal = async (event, tipo, id) => {
    event.preventDefault();
    const datos = Object.fromEntries(new FormData(event.target));

    try {
        const res = await fetch(`/api/actualizar/${encodeURIComponent(tipo)}/${encodeURIComponent(id)}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify(datos)
        });

        if (manejarRespuestaAuth(res)) return;

        if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            alert(errData.message || 'No se pudo actualizar el registro');
            return;
        }

        registroEditando = null;
        await cargarDatosPersonales();
    } catch (error) {
        console.error('Error al actualizar registro:', error);
        alert('Error de conexión al actualizar');
    }
};

/**
 * Elimina una tarea o nota concreta tras confirmar.
 */
window.borrarRegistroPersonal = async (tipo, id) => {
    if (!confirm('¿Seguro que quieres eliminar este registro?')) return;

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

        if (registroEditando && registroEditando.tipo === tipo && Number(registroEditando.id) === Number(id)) {
            registroEditando = null;
        }

        await cargarDatosPersonales();
    } catch (error) {
        console.error('Error al eliminar registro:', error);
        alert('Error de conexión al eliminar');
    }
};

// Inicialización al cargar la página
document.addEventListener('DOMContentLoaded', async () => {
    if (typeof window.verificarSesion === 'function') {
        const usuario = await window.verificarSesion(true);
        if (!usuario) return;
    }

    ponerFechaHoy();

    const btnAbrirInsertar = document.getElementById('btnAbrirInsertar');
    const panelInsertar = document.getElementById('panelInsertarPersonal');
    if (btnAbrirInsertar && panelInsertar) {
        btnAbrirInsertar.addEventListener('click', () => {
            const estaVisible = panelInsertar.style.display !== 'none';
            panelInsertar.style.display = estaVisible ? 'none' : 'block';
        });
    }

    const formPlan = document.getElementById('formPlanPersonal');
    if (formPlan) {
        formPlan.addEventListener('submit', async (e) => {
            e.preventDefault();
            const datos = Object.fromEntries(new FormData(e.target));

            try {
                const res = await fetch('/api/planes', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify(datos)
                });
                if (manejarRespuestaAuth(res)) return;

                if (res.ok) {
                    e.target.reset();
                    ponerFechaHoy();
                    await cargarDatosPersonales();
                } else {
                    const errData = await res.json().catch(() => ({}));
                    alert(errData.message || 'No se pudo guardar la tarea');
                }
            } catch (error) {
                console.error('Error al guardar tarea:', error);
                alert('Error de conexión al guardar la tarea');
            }
        });
    }

    const formEmocion = document.getElementById('formEmocionPersonal');
    if (formEmocion) {
        formEmocion.addEventListener('submit', async (e) => {
            e.preventDefault();
            const datos = Object.fromEntries(new FormData(e.target));

            try {
                const res = await fetch('/api/emociones', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify(datos)
                });
                if (manejarRespuestaAuth(res)) return;

                if (res.ok) {
                    e.target.reset();
                    await cargarDatosPersonales();
                } else {
                    const errData = await res.json().catch(() => ({}));
                    alert(errData.message || 'No se pudo guardar la nota');
                }
            } catch (error) {
                console.error('Error al guardar nota:', error);
                alert('Error de conexión al guardar la nota');
            }
        });
    }

    await cargarDatosPersonales();
});