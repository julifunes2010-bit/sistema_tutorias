# sistemaTutorias

Sistema web para administrar tutorías, cursos, estudiantes y asistencia.

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Recommended Browser Setup

- Chromium-based browsers (Chrome, Edge, Brave, etc.):
  - [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd)
  - [Turn on Custom Object Formatter in Chrome DevTools](http://bit.ly/object-formatters)
- Firefox:
  - [Vue.js devtools](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/)
  - [Turn on Custom Object Formatter in Firefox DevTools](https://fxdx.dev/firefox-devtools-custom-object-formatters/)

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
npm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Compile and Minify for Production

```sh
npm run build
```

### Guardar alumnos en Supabase

1. Copiá `.env.example` a `.env` y completá `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GMAIL_USER` y `GMAIL_APP_PASSWORD`. Usá una contraseña de aplicación de Gmail y mantené las credenciales solo en el servidor.
2. Ejecutá desde el SQL Editor de Supabase, en orden, `20261129230000_create_course_students.sql`, `20261210150000_create_app_accounts.sql`, `20261210160000_create_tutorias_attendance.sql`, `20261211080000_add_course_student_contact_fields.sql`, `20261211090000_require_institutional_student_emails.sql`, `20261211100000_add_user_names_schedules_and_fifth_course.sql`, `20261211110000_add_course_subject_assignments.sql` y `20261211120000_create_course_subject_catalog.sql`, todos dentro de `supabase/migrations/`.
3. Si ya tenías cuentas o solicitudes en los archivos JSON locales, ejecutá una vez `npm run migrate:users` para copiarlas a Supabase. El importador no borra los JSON locales; después de comprobar la migración, guardalos como respaldo fuera del proyecto y retiralos.
4. Iniciá el servidor con `npm run server` y la aplicación con `npm run dev`.

La interfaz usa `VITE_API_URL` si está definida. Si no, se conecta al puerto `3000` del mismo equipo que sirve la página. Al cambiar una URL de API en `.env`, reiniciá Vite para que tome la configuración.

Las cuentas, sus hashes de contraseña, nombres, roles, cursos y materias, y las solicitudes de registro se guardan en las tablas `app_users` y `registration_requests` de Supabase. Los estudiantes guardan nombre, apellido, correo y teléfono; el teléfono se ingresa con 10 dígitos y se almacena con el prefijo `+54`. El servidor accede con la clave `service_role`; no la incluyas en el frontend. Las nuevas solicitudes se notifican a `escuelaproa1@gmail.com` y el Equipo de Gestión debe aprobarlas antes de que puedan iniciar sesión.

Desde **Cuentas y profesores**, cualquier integrante del Equipo de Gestión (director, preceptor, coordinador o secretario) puede crear materias y asignarlas a uno o más cursos. En cada profesor, las materias disponibles aparecen como casillas agrupadas por curso; al marcarlas se guarda el par curso–materia. El servidor solo permite crear tutorías para esos pares y horarios. Las asignaciones antiguas guardadas como listas separadas no se convierten automáticamente, porque no permiten conocer qué materia corresponde a cada curso; el Equipo de Gestión debe volver a cargar las combinaciones correctas. Los datos de nombre y apellido se guardan junto con las cuentas. Los profesores solo ven los cursos asignados.

En **Horarios de tutorías**, el Equipo de Gestión define un día y una hora semanal para cada curso y materia. Los profesores solo pueden crear tutorías en esas disponibilidades y el servidor vuelve a validar el día y la hora antes de guardar. Al crearla, seleccionan los estudiantes del curso que serán citados. En **Tutorías** (Equipo de Gestión) o **Mis Tutorías** (profesores) se puede abrir el detalle, filtrar por mes y registrar la asistencia de cada estudiante como pendiente, presente o ausente. Las tutorías y asistencias se guardan en las tablas `tutorias` y `tutoria_students` de Supabase.

El Inicio conserva el acceso al panel desde las secciones y muestra al Equipo de Gestión indicadores reales de cursos, profesores, estudiantes y tutorías.

Después de actualizar el servidor, volvé a iniciar sesión para obtener el token; las sesiones también vencen al reiniciar el servidor o después de 12 horas.

### Ejecutar sin Supabase

1. En una terminal, dentro de `sistemaTutorias`, ejecutá `npm run create:local-admin` y creá la cuenta inicial de dirección con un correo institucional.
2. Iniciá el backend local con `npm run server:local`.
3. En otra terminal, ejecutá `npm run dev` y abrí la dirección que muestra Vite.

Este modo guarda cuentas, solicitudes pendientes antiguas, estudiantes, horarios, tutorías y asistencias en `backend/local-data.json`. Las nuevas cuentas de profesor se activan al instante, sin aprobación ni Gmail; el Equipo de Gestión puede crear las cuentas administrativas. Ese archivo se mantiene fuera de Git. Para volver al backend de Supabase, usá `npm run server`.
