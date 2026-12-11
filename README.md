<p align="center">
  <img src="sistemaTutorias/src/assets/proa.jpg" width="110" alt="Logo de ProA">
</p>

<h1 align="center">Sistema de Tutorías ProA</h1>
<p align="center"><strong>Una herramienta escolar para organizar las tutorías de ProA.</strong></p>

El proyecto reúne el acceso por rol, la gestión compartida de cursos, alumnos y docentes, y el registro de tutorías y asistencia.

## Con qué está hecho

- Vue 3 para la interfaz.
- Vite 8 para desarrollo y compilación.
- Vue Router para navegación entre pantallas.
- Supabase Auth para registro, inicio de sesión, recuperación de contraseña y cierre de sesión.
- Supabase Edge Functions y Resend para el chat de ayuda por correo.
- JavaScript, HTML y CSS.

## Para empezar

- Node.js `^22.18.0` o `>=24.12.0` (según `sistemaTutorias/package.json`).
- npm.
- Un proyecto de Supabase con Auth configurado para usar la aplicación. La base local descrita por `sistemaTutorias/supabase/config.toml` requiere Docker y Supabase CLI solo si se desea levantar el stack local.

## Cómo está organizado

```text
.
├── README.md
├── package.json                 # Dependencia raíz; la aplicación está en sistemaTutorias/
└── sistemaTutorias/
    ├── index.html
    ├── package.json              # Scripts y dependencias de la aplicación
    ├── vite.config.js
    ├── src/
    │   ├── main.js               # Inicio de Vue y preferencias iniciales
    │   ├── App.vue
    │   ├── router/index.js        # Rutas y control básico de sesión
    │   ├── lib/supabase.js        # Cliente Supabase desde variables de entorno
    │   ├── components/            # Componentes reutilizables
    │   ├── assets/                # Estilos e imágenes
    │   └── *.vue                  # Vistas de la aplicación
    └── supabase/
        ├── config.toml            # Configuración para Supabase local
        ├── migrations/             # Catálogos compartidos y políticas RLS
        └── functions/help-chat/    # Función Edge para consultas de ayuda
```

## Instalación y ejecución

Los comandos de la aplicación se ejecutan desde `sistemaTutorias/`:

```sh
cd sistemaTutorias
npm install
```

Creá `sistemaTutorias/.env.local` con las credenciales públicas de tu proyecto Supabase:

```dotenv
VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=TU_CLAVE_PUBLISHABLE
```

La aplicación espera exactamente esos dos nombres. La clave publishable (o la clave `anon` heredada) puede usarse en el cliente si las tablas y políticas están configuradas de forma segura. **No pongas claves `service_role`, secret keys ni otros secretos en variables `VITE_`**, porque Vite las incluye en el código que recibe el navegador. `.env.local` está excluido del control de versiones.

Iniciá el servidor de desarrollo:

```sh
npm run dev
```

Vite muestra en la terminal la dirección local, normalmente `http://localhost:5173`. Para compilar y servir la versión de producción localmente:

```sh
npm run build
npm run preview
```

## Pantallas y rutas

| Ruta | Pantalla | Descripción |
| --- | --- | --- |
| `/` | Inicio de sesión | Acceso con correo y contraseña de Supabase Auth. |
| `/register` | Registro | Alta con correo `@escuelasproa.edu.ar` y contraseña de al menos 8 caracteres. |
| `/recuperar` | Recuperación | Solicita un enlace de recuperación y permite actualizar la contraseña desde el enlace recibido. |
| `/home` | Inicio | Resumen y acceso a las herramientas principales. |
| `/nueva-citacion` | Nueva citación | Formulario para crear una citación de tutoría. |
| `/mis-citaciones` | Mis citaciones | Registra asistencias e inasistencias sobre tutorías compartidas. |
| `/cursos` | Cursos | Consulta el catálogo compartido, con búsqueda, filtros y orden. |
| `/gestion` | Gestión escolar | Para dirección, coordinación y preceptoría: administra cursos, alumnos y el directorio docente. |
| `/reportes` | Reportes | Indicadores calculados a partir de las tutorías y asistencias registradas. |
| `/setting` | Configuración | Preferencias, perfil y cierre de sesión. |

Las rutas privadas requieren una sesión de Supabase; `/`, `/register` y `/recuperar` son públicas. Este control de navegación mejora la experiencia, pero no reemplaza las políticas de seguridad de la base de datos (RLS).

### Roles y permisos

Los roles válidos son `director`, `preceptor`, `coordinador`, `secretario` y `profesor`.

Solo `profesor` puede crear tutorías. Dirección, coordinación y preceptoría pueden gestionar cursos, alumnos y docentes. Secretaría puede consultar Cursos. Los permisos sobre datos compartidos se aplican también en Postgres con RLS; los controles de Vue Router solo complementan esas políticas.

La aplicación lee el rol confiable desde `app_metadata.role`. Una cuenta sin un rol válido queda sin permisos de creación ni gestión. El rol elegido al registrarse se guarda como solicitud (`user_metadata.requested_role`) y no concede permisos por sí solo. Un administrador asigna los roles con el comando local que se describe abajo; no hay una pantalla pública para asignar privilegios.

#### Asignar el rol de una cuenta

Un administrador del proyecto puede asignar o cambiar un rol con la utilidad local. En Supabase, obtené una clave administrativa desde la configuración de API Keys. No la compartas ni la pongas en una variable `VITE_`.

```sh
cd sistemaTutorias
read -s "SUPABASE_SECRET_KEY?Pegá la clave administrativa de Supabase: "
export SUPABASE_SECRET_KEY
npm run role:set -- correo@escuelasproa.edu.ar director
unset SUPABASE_SECRET_KEY
```

Reemplazá el correo y el rol por los de la cuenta. Se aceptan `director`, `preceptor`, `coordinador`, `secretario` y `profesor`. La utilidad modifica `app_metadata.role` usando la API administrativa de Supabase desde Node; después, cerrá sesión y volvé a entrar en la aplicación.

Después de cambiar un rol, la persona debe cerrar sesión y volver a entrar para recibir los permisos actualizados en su sesión.

## Datos y comportamiento actual

- Supabase Auth administra las cuentas y sesiones. El registro exige correo institucional y contraseña de al menos 8 caracteres; según la configuración de Auth, puede ser necesario confirmar el correo antes de entrar.
- Cada cuenta tiene su propio nombre y apellido, guardados en los metadatos de su usuario de Supabase Auth. El perfil muestra el correo de la sesión activa y usa ese correo como nombre inicial hasta que se edite.
- Cursos, alumnos, docentes y tutorías se guardan en Supabase. Los profesores solo pueden crear tutorías para cursos que tengan asignados y consultar sus propias tutorías; dirección, coordinación y preceptoría pueden administrar el catálogo y gestionar asistencias.
- Las citaciones de versiones anteriores guardadas en `localStorage` no se migran automáticamente; las pantallas actuales usan el catálogo y las tutorías de Supabase.
- La foto de perfil, el tema y la preferencia de notificaciones siguen guardándose localmente en el navegador.
- El tema visual y la preferencia de notificaciones también se conservan localmente en el navegador.
- Antes de usar Gestión, Cursos, Nueva citación, Mis citaciones o Reportes, aplicá la migración `sistemaTutorias/supabase/migrations/20261211040007_role_managed_school_catalog.sql` al proyecto Supabase. Podés ejecutarla desde el SQL Editor del Dashboard o vincular el proyecto y correr `supabase db push` desde `sistemaTutorias/`.
- Luego asigná roles con `npm run role:set` y cargá el directorio docente, los cursos y los alumnos desde Gestión. Cada profesor necesita un curso asignado con el mismo correo institucional que usa para iniciar sesión.
- `src/main.js` limpia claves antiguas del prototipo (`sistemaTutoriasUsers` y `sistemaTutoriasSession`) para no conservar el almacenamiento de contraseñas local del prototipo.

## Chat de ayuda (opcional)

El componente `src/components/HelpChat.vue` invoca la Edge Function `help-chat`. La función valida el token de Supabase y remite la consulta por correo con Resend; requiere que la función esté desplegada y configurada. Las instrucciones específicas están en [`sistemaTutorias/supabase/functions/README.md`](sistemaTutorias/supabase/functions/README.md). Para pruebas locales, la plantilla de variables está en `sistemaTutorias/supabase/functions/.env.example`; configurá sus valores en un archivo local sin publicarlos.

La configuración local declara `verify_jwt = true` para `help-chat`. En un proyecto remoto también hay que configurar los secretos de la función (`RESEND_API_KEY` y `HELP_CHAT_FROM_EMAIL`) y un remitente permitido/verificado por Resend. La clave de Resend nunca debe estar en el frontend.

## Supabase local (opcional)

El archivo `sistemaTutorias/supabase/config.toml` contiene la configuración de Supabase CLI y el proyecto local. Con Docker y Supabase CLI instalados, desde `sistemaTutorias/`:

```sh
supabase start
```

Usá las URL y claves locales que informa la CLI para configurar `.env.local`. Para detener los servicios:

```sh
supabase stop
```

La autenticación por correo en local usa el servidor de correo de pruebas de Supabase; los mensajes se consultan en su interfaz local. Para crear las tablas y políticas RLS locales, aplicá las migraciones con `supabase migration up`.

## Desarrollo

- Componentes y vistas Vue: `sistemaTutorias/src/`.
- Rutas: `sistemaTutorias/src/router/index.js`.
- Cliente y configuración de Supabase: `sistemaTutorias/src/lib/supabase.js` y variables locales.
- Estilos generales: `sistemaTutorias/src/assets/`.
- Funciones Edge: `sistemaTutorias/supabase/functions/`.
- Formateo del proyecto: no se declara actualmente un script de lint o pruebas en `sistemaTutorias/package.json`.

## Personas desarrolladoras del proyecto

<table>
  <tr>
    <td align="center">
      <a href="https://github.com/meteoro-sys">
        <img src="https://github.com/meteoro-sys.png" width="115" alt="Perfil de Maximo Sandoval"><br>
        <sub><b>Maximo Sandoval</b></sub>
      </a>
    </td>
    <td align="center">
      <a href="https://github.com/julifunes2010-bit">
        <img src="https://github.com/julifunes2010-bit.png" width="115" alt="Perfil de Julian Funes"><br>
        <sub><b>Julian Funes</b></sub>
      </a>
    </td>
    <td align="center">
      <a href="https://github.com/yairLozano">
        <img src="https://github.com/yairLozano.png" width="115" alt="Perfil de Yair Lozano"><br>
        <sub><b>Yair Lozano</b></sub>
      </a>
    </td>
  </tr>
</table>

## Profesor

<table>
  <tr>
    <td align="center">
      <a href="https://github.com/luis-siccardi">
        <img src="https://github.com/Luis-Siccardi.png" width="115" alt="Perfil de Luis Siccardi"><br>
        <sub><b>Luis Siccardi</b></sub>
      </a>
    </td>
  </tr>
</table>
