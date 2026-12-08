/**
 * Si el servidor responde 401 (no autenticado o token caducado),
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
 * Asigna la fecha actual (YYYY-MM-DD) por defecto al campo fechaHoy.
 */
function establecerFechaHoy() {
    const inputFecha = document.getElementById('fechaHoy');
    if (inputFecha) {
        inputFecha.value = new Date().toISOString().split('T')[0];
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    // Verificar sesión activa antes de inicializar los formularios
    if (typeof window.verificarSesion === 'function') {
        const usuario = await window.verificarSesion(true);
        if (!usuario) return;
    }

    // Poner fecha de hoy por defecto
    establecerFechaHoy();

    // Enviar Plan
    const formPlan = document.getElementById('formPlan');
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
                    alert('Tarea guardada');
                    e.target.reset();
                    establecerFechaHoy();
                } else {
                    const errData = await res.json().catch(() => ({}));
                    alert(errData.message || 'No se pudo guardar la tarea');
                }
            } catch (error) {
                console.error('Error al guardar el plan:', error);
                alert('Error de conexión al guardar la tarea');
            }
        });
    }

    // Enviar Emoción
    const formEmocion = document.getElementById('formEmocion');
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
                    alert('Emoción guardada');
                    e.target.reset();
                } else {
                    const errData = await res.json().catch(() => ({}));
                    alert(errData.message || 'No se pudo guardar la emoción');
                }
            } catch (error) {
                console.error('Error al guardar la emoción:', error);
                alert('Error de conexión al guardar la emoción');
            }
        });
    }
});