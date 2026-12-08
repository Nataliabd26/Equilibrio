function mostrarAvisoAuth(texto, esError = false) {
    const caja = document.getElementById('mensaje-auth');
    if (!caja) {
        alert(texto);
        return;
    }
    caja.style.display = 'block';
    caja.style.borderLeft = esError ? '4px solid #c97a7e' : '4px solid var(--acento)';
    caja.innerHTML = `<p><strong>${esError ? 'Aviso:' : 'Listo:'}</strong> ${texto}</p>`;
}

function actualizarInterfazSesion(usuario) {
    const enlacesPrivados = document.getElementById('enlacesPrivados');
    const btnIrLogin = document.getElementById('btnIrLogin');
    const nav = document.getElementById('navPrincipal') || document.querySelector('nav');

    if (usuario) {
        // Usuario autenticado: mostrar menú privado (Personal y Buscador) y ocultar botón de login
        if (enlacesPrivados) {
            enlacesPrivados.innerHTML = `
                <a href="personal.html" class="nav-privado">Personal</a> |
                <a href="buscador.html" class="nav-privado">Buscador</a>
            `;
            enlacesPrivados.style.display = 'inline-flex';
        }
        if (btnIrLogin) {
            btnIrLogin.style.display = 'none';
        }

        // Colocar "Hola <Nombre>" (en --acento) y "Cerrar sesión" a la derecha del navPrincipal
        if (nav && !document.getElementById('sesionNav')) {
            const contenedorSesion = document.createElement('div');
            contenedorSesion.id = 'sesionNav';
            contenedorSesion.className = 'nav-sesion';

            const saludo = document.createElement('span');
            saludo.className = 'saludo-usuario-nav';
            saludo.textContent = `Hola ${usuario.nombre}`;

            const btnLogout = document.createElement('button');
            btnLogout.id = 'btnLogout';
            btnLogout.type = 'button';
            btnLogout.className = 'btn-cerrar-sesion-nav';
            btnLogout.textContent = 'Cerrar sesión';
            btnLogout.addEventListener('click', async () => {
                await fetch('/api/auth/logout', {
                    method: 'POST',
                    credentials: 'include'
                });
                window.location.href = 'login.html';
            });

            contenedorSesion.appendChild(saludo);
            contenedorSesion.appendChild(btnLogout);
            nav.appendChild(contenedorSesion);
        }
    } else {
        // Sin sesión: ocultar enlaces privados y mostrar botón de iniciar sesión si existe
        if (enlacesPrivados) {
            enlacesPrivados.style.display = 'none';
        }
        if (btnIrLogin) {
            btnIrLogin.style.display = '';
        }
        const sesionNav = document.getElementById('sesionNav');
        if (sesionNav) {
            sesionNav.remove();
        }
    }
}

// Si estamos en login.html, conectamos los formularios de login y registro
const formLogin = document.getElementById('formLogin');
if (formLogin) {
    formLogin.addEventListener('submit', async (e) => {
        e.preventDefault();
        const datos = Object.fromEntries(new FormData(e.target));

        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(datos)
            });
            const data = await res.json();

            if (res.ok) {
                window.location.href = 'personal.html';
            } else {
                mostrarAvisoAuth(data.message || 'No se pudo iniciar sesión', true);
            }
        } catch (err) {
            mostrarAvisoAuth('Error de conexión con el servidor', true);
        }
    });
}

const formRegistro = document.getElementById('formRegistro');
if (formRegistro) {
    formRegistro.addEventListener('submit', async (e) => {
        e.preventDefault();
        const datos = Object.fromEntries(new FormData(e.target));

        try {
            const res = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(datos)
            });
            const data = await res.json();

            if (res.ok) {
                window.location.href = 'personal.html';
            } else {
                mostrarAvisoAuth(data.message || 'No se pudo crear la cuenta', true);
            }
        } catch (err) {
            mostrarAvisoAuth('Error de conexión con el servidor', true);
        }
    });
}

/**
 * Comprueba si hay sesión activa consultando /api/auth/me.
 * Si `requiereSesion` es true y no hay sesión, redirige a login.html.
 */
window.verificarSesion = async function (requiereSesion = false) {
    try {
        const res = await fetch('/api/auth/me', { credentials: 'include' });
        if (!res.ok) {
            actualizarInterfazSesion(null);
            if (requiereSesion) {
                window.location.href = 'login.html';
            }
            return null;
        }

        const { usuario } = await res.json();
        actualizarInterfazSesion(usuario);
        return usuario;
    } catch (err) {
        actualizarInterfazSesion(null);
        if (requiereSesion) {
            window.location.href = 'login.html';
        }
        return null;
    }
};

// En páginas públicas o de acceso (como index.html), ajustamos la interfaz al cargar
document.addEventListener('DOMContentLoaded', () => {
    const requiereAuth = document.body && document.body.dataset.requiereAuth === 'true';
    if (!requiereAuth && !document.getElementById('formLogin')) {
        window.verificarSesion(false);
    }
});