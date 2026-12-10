# sistemaTutorias

This template should help get you started developing with Vue 3 in Vite.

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
2. Ejecutá desde el SQL Editor de Supabase, en orden, `20261129230000_create_course_students.sql`, `20261210150000_create_app_accounts.sql` y `20261210160000_create_tutorias_attendance.sql`, todos dentro de `supabase/migrations/`.
3. Si ya tenías cuentas o solicitudes en los archivos JSON locales, ejecutá una vez `npm run migrate:users` para copiarlas a Supabase. El importador no borra los JSON locales; después de comprobar la migración, guardalos como respaldo fuera del proyecto y retiralos.
4. Iniciá el servidor con `npm run server` y la aplicación con `npm run dev`.

Las cuentas, sus hashes de contraseña, roles, cursos y materias, y las solicitudes de registro se guardan en las tablas `app_users` y `registration_requests` de Supabase. El servidor accede con la clave `service_role`; no la incluyas en el frontend. Las nuevas solicitudes se notifican a `escuelaproa1@gmail.com` y dirección debe aprobarlas antes de que puedan iniciar sesión.

Desde el apartado **Profesores**, dirección puede crear cuentas con correo institucional y contraseña inicial, eliminarlas y asignarles varios cursos y materias. Los profesores solo ven los cursos asignados.

Solo los profesores pueden crear tutorías, usando los cursos y las materias que dirección les asignó. Al crearla, seleccionan los estudiantes del curso que serán citados. En **Mis citaciones** se puede abrir el detalle y guardar la asistencia de cada estudiante como pendiente, presente o ausente. Las tutorías y asistencias se guardan en las tablas `tutorias` y `tutoria_students` de Supabase.

Después de actualizar el servidor, volvé a iniciar sesión para obtener el token; las sesiones también vencen al reiniciar el servidor o después de 12 horas.
