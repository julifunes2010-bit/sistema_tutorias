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

1. Copiá `.env.example` a `.env` y completá `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` con los datos del proyecto. La clave `service_role` es secreta: mantenela solo en el servidor y no la publiques ni la uses en variables `VITE_`.
2. Ejecutá el SQL de `supabase/migrations/20261129230000_create_course_students.sql` desde el SQL Editor de Supabase.
3. Iniciá el servidor con `npm run server` y la aplicación con `npm run dev`.

El servidor requiere iniciar sesión y valida el rol antes de permitir agregar alumnos. Después de actualizar el servidor, volvé a iniciar sesión para obtener el token; las sesiones también vencen al reiniciar el servidor o después de 12 horas.
