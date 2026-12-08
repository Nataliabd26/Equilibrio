# Equilibrio — Planificador emocional

Aplicación web full-stack desarrollada con **Node.js**, **Express**, **SQLite (`better-sqlite3`)** y **JavaScript vanilla** para organizar tareas diarias y llevar un diario emocional privado por usuario.

---

## Descripción

**Equilibrio** combina la gestión de tareas y hábitos con el seguimiento del bienestar emocional. Cada persona cuenta con su propio espacio privado donde planificar su agenda y registrar cómo se siente sin que sus datos sean accesibles por otros usuarios.

---

## Funcionalidades principales

* **Registro e inicio de sesión:** creación de cuentas y autenticación de usuarios con contraseñas cifradas mediante `bcrypt`, tokens **JWT** almacenados en cookies `httpOnly` y cierre de sesión seguro.
* **Aislamiento de datos por usuario:** cada tarea (`planes`) y cada entrada del diario (`emociones`) está vinculada al `usuario_id` correspondiente, garantizando que cada cuenta solo consulte, edite o elimine sus propios registros.
* **Espacio Personal (`personal.html`):**
  * Resumen rápido con el total de tareas en agenda y el último estado emocional registrado.
  * Panel desplegable (`+ Insertar`) para añadir nuevas tareas o notas al diario sin salir de la vista principal.
  * Edición inline (`✏️`) y eliminación directa (`🗑️`) en cada tarjeta de tarea o entrada del diario.
* **Buscador (`buscador.html`):** filtrado rápido de planes y emociones propias por palabra clave.
* **Diseño minimalista y legible:** estética cálida en tonos suaves (`#FDFBFA`, `#B1D4D0`, `#4F5141`) con tipografía ampliada para facilitar la lectura.

---

## Tecnologías utilizadas

* **Backend:** Node.js, Express
* **Base de datos:** SQLite (`better-sqlite3`)
* **Autenticación y seguridad:** `jsonwebtoken` (JWT), `bcrypt`, `cookie-parser`, `dotenv`
* **Frontend:** HTML5, CSS3, JavaScript (ES6+)

---

## Estructura del proyecto

```text
ProyectoFinal/
├── public/
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   ├── actualizar.js
│   │   ├── auth.js
│   │   ├── borrar.js
│   │   ├── buscador.js
│   │   ├── insertar.js
│   │   └── personal.js
│   ├── actualizar.html
│   ├── borrar.html
│   ├── buscador.html
│   ├── index.html
│   ├── insertar.html
│   ├── login.html
│   └── personal.html
├── src/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   └── index.controller.js
│   ├── middlewares/
│   │   └── authMiddleware.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   └── index.routes.js
│   └── app.js
├── .env.example
├── .gitignore
├── package.json
└── README.md