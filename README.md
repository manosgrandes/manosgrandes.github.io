# Manos Grandes Dientes Chiquitos

Aplicativo web lúdico-pedagógico para niñas, niños, familias y docentes sobre **higiene bucal**, **buena alimentación** y **acompañamiento familiar**. El personaje principal es **Dientín**.

Es un **sitio estático**: HTML, CSS y JavaScript, sin compilación ni servidor propio. Se publica gratis en GitHub Pages, Cloudflare Pages o Netlify.

## Qué incluye

| Sección | Funciona sin nube (modo local) | Con nube gratuita (Supabase) |
|---|---|---|
| 5 juegos con estrellas y medallas | ✅ | ✅ y además envía el progreso al aula |
| Cuentos de Dientín con narración en voz alta | ✅ | ✅ |
| Cargar cuentos (PDF, EPUB, TXT, fotos, OCR) | ✅ se guardan en el dispositivo | ✅ biblioteca compartida con aprobación del administrador |
| Perfiles de niños (apodo + avatar, sin datos personales) | ✅ | ✅ |
| Tabla de estrellas (ranking) | ✅ entre perfiles del dispositivo | ✅ por aula |
| Panel docente + reporte Excel (CSV) | ✅ perfiles del dispositivo | ✅ aulas con código y seguimiento por estudiante |
| Guías para padres y docentes (imprimibles) | ✅ | ✅ |
| Recordatorios de cepillado (.ics), avisos y temporizador | ✅ | ✅ |
| Calendario de estrellas imprimible | ✅ | ✅ |
| Cuentas de docentes y familias | — | ✅ |
| Foro con reportes y moderación | — | ✅ |
| Contacto y boletín | ✅ con Formspree o correo | ✅ los mensajes llegan al panel de administración y, si se activa, al correo |
| Panel de administración con estadísticas | — | ✅ |
| Funciona sin internet (PWA, instalable) | ✅ | ✅ (lo que requiere nube necesita conexión) |
| Estadísticas de visitas sin cookies | ✅ con Cloudflare Web Analytics (opcional) | ✅ |

## Probar en el computador

```powershell
python -m http.server 5173
```

Luego abre http://localhost:5173. No funciona abriendo `index.html` con doble clic, porque los módulos de JavaScript necesitan un servidor.

## Publicar gratis (GitHub Pages)

1. Crea un repositorio en GitHub y sube esta carpeta a la rama `main`.
2. En el repositorio ve a **Settings > Pages > Build and deployment > Source** y elige **GitHub Actions**.
3. Cada `git push` publica el sitio solo (archivo `.github/workflows/pages.yml`).
4. El enlace queda así: `https://USUARIO.github.io/REPOSITORIO/`.

**Alternativas:**
- **Cloudflare Pages:** conecta el repositorio y deja vacío el comando de build. La carpeta de salida es `/`.
- **Netlify:** arrastra la carpeta a https://app.netlify.com/drop.

> Al publicar cambios, sube el número de `VERSION` en `sw.js` (por ejemplo `mgdc-v2`) para que los dispositivos que ya visitaron el sitio reciban la versión nueva.

## Activar la nube (opcional, gratis)

1. Crea una cuenta y un proyecto en https://supabase.com (plan Free).
2. Abre **SQL Editor**, pega todo el contenido de `supabase/schema.sql` y presiona **Run**.
3. En **Authentication > URL Configuration**, pon en **Site URL** el enlace público del sitio, y agrégalo también en **Redirect URLs**.
4. En **Project Settings > API**, copia el **Project URL** y la **anon public key** en `js/config.js` (`supabaseUrl` y `supabaseAnonKey`). La anon key es pública por diseño; la seguridad la dan las reglas RLS del esquema.
5. Crea tu cuenta en el sitio (sección **Cuenta**) y vuélvete administrador ejecutando en el SQL Editor:
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'TU_CORREO';
   ```
6. Sube el número de `VERSION` en `sw.js` y publica.

**Cuentas de docentes (configuración actual):**
- En **Authentication → Sign In / Providers → User Signups**, **Confirm email** está apagado. El correo gratuito de Supabase solo envía unos pocos mensajes por hora y únicamente a los miembros del proyecto, así que con la confirmación activa los docentes no podrían registrarse.
- En su lugar, cada cuenta nueva de **docente** queda **en revisión** hasta que un administrador la aprueba en **Administración → Docentes por aprobar**. Mientras tanto no puede crear aulas. Las cuentas de familia no requieren aprobación.
- Si una base de datos ya existía antes de esta función, ejecuta `supabase/migracion-002-aprobacion-docentes.sql`.
- "¿Olvidaste tu contraseña?" depende del correo. Sin un SMTP propio, el administrador cambia la contraseña desde **Authentication → Users**. Con Brevo (siguiente sección) funciona solo.

**Correo de cuentas con Brevo (SMTP gratis, 300 correos al día):**

Sin código: todo se configura en los paneles de Brevo y Supabase.

1. Crea una cuenta en https://www.brevo.com (plan Free).
2. En **Senders, Domains & Dedicated IPs → Senders**, agrega y verifica el correo remitente (por ejemplo `no-responder@tudominio.com` o tu Gmail). Si tienes dominio propio, verifícalo en **Domains** (registros DKIM y DMARC) para que los correos no caigan en spam.
3. En **SMTP & API → SMTP**, anota el **SMTP server**, el **Port** y el **Login**, y crea una **SMTP key**. La SMTP key es una contraseña: no la subas al repositorio ni la pegues en `js/config.js`.
4. En Supabase, **Authentication → Emails → SMTP Settings**, activa **Enable custom SMTP** y llena:
   - **Sender email:** el remitente verificado en Brevo.
   - **Sender name:** `Manos Grandes Dientes Chiquitos`.
   - **Host:** `smtp-relay.brevo.com` · **Port:** `587`.
   - **Username:** el *Login* de Brevo · **Password:** la *SMTP key*.
5. En **Authentication → Rate Limits**, sube **Rate limit for sending emails** (por ejemplo a 30 por hora). Con SMTP propio ya no aplica el límite del correo gratuito de Supabase.
6. Prueba: en el sitio, **Cuenta → ¿Olvidaste tu contraseña?** con un correo real. Debe llegar el enlace y abrir **Cuenta** para poner la clave nueva. Si no llega, revisa **Transactional → Logs** en Brevo.
7. Opcional: con el correo ya funcionando puedes encender **Confirm email** en **Authentication → Sign In / Providers**. La aprobación de docentes por el administrador sigue igual.
8. Plantillas en español con el logo de Dientín: están en `supabase/plantillas-correo/`. Pega cada archivo en **Authentication → Emails → Templates**, en el campo *Body*, y pon su asunto en *Subject*:
   - `recuperar-contrasena.html` → *Reset password* · asunto `Cambia tu contraseña · Manos Grandes, Dientes Chiquitos`
   - `confirmar-cuenta.html` → *Confirm sign up* · asunto `Confirma tu cuenta · Manos Grandes, Dientes Chiquitos`
   - `cambiar-correo.html` → *Change email address* · asunto `Confirma tu nuevo correo · Manos Grandes, Dientes Chiquitos`

   El logo se carga desde `https://manosgrandes.github.io/icons/icon-192.png`. Si el sitio cambia de dirección, actualiza esa URL en las plantillas.

   Los botones llevan a `?token_hash=...&type=...`, que `js/app.js` verifica al abrir el sitio. Así funcionan aunque el correo se abra en otro navegador o en el celular. Los saludos usan el nombre del perfil: si la base de datos ya existía, ejecuta `supabase/migracion-004-nombre-en-correos.sql` en el SQL Editor.

**Límites del plan gratuito de Supabase:**
- 500 MB de base de datos.
- 1 GB de archivos (las imágenes de los cuentos).
- El proyecto se **pausa tras 7 días sin actividad**. Se reactiva desde el panel de Supabase. Mientras está pausado, el sitio sigue funcionando en modo local.

## Avisos push (opcional, gratis)

Con esto, el aviso "¡Hora de cepillarse!" llega a la barra del celular aunque la app esté cerrada o minimizada. Sin estos pasos, el aviso solo sale con la página abierta. En iPhone solo funciona con la app instalada en la pantalla de inicio (iOS 16.4 o más nuevo).

1. Genera las claves VAPID en una terminal: `npx web-push generate-vapid-keys`.
2. Copia la **Public Key** en `vapidPublicKey` de `js/config.js`. La **Private Key** nunca va en el sitio.
3. En Supabase, **Edge Functions → Secrets**, crea estos secretos:
   - `VAPID_PUBLICA`: la clave pública.
   - `VAPID_PRIVADA`: la clave privada.
   - `VAPID_CONTACTO`: `mailto:` seguido de un correo del proyecto.
   - `CRON_SECRETO`: una contraseña larga inventada (por ejemplo, el resultado de `npx uuid`).
4. En **Edge Functions → Deploy a new function → Via Editor**, nómbrala `enviar-recordatorios` y pega `supabase/functions/enviar-recordatorios/index.ts`. Después, en sus ajustes, apaga **Verify JWT** (la protege `CRON_SECRETO`).
5. En **SQL Editor**, guarda el mismo `CRON_SECRETO` en Vault:
   `select vault.create_secret('LA-MISMA-CONTRASEÑA', 'avisos_cron_secreto');`
6. En **SQL Editor**, ejecuta `supabase/migracion-003-avisos-push.sql`. Crea la tabla y programa el envío cada minuto.
7. Publica el sitio. En el celular: **Recordatorios → Activar avisos**. Debe salir un aviso de prueba.

Para revisar: **Edge Functions → enviar-recordatorios → Logs** muestra cuántos avisos salen cada minuto. Si el sitio está en modo local (sin nube), todo sigue funcionando como antes.

## Mensajes de contacto por correo (opcional, gratis)

Sin esto, los mensajes del formulario de **Contacto** solo se ven en **Administración**. Con esto, además llegan al correo del proyecto, y al responder ese correo la respuesta va directo a quien escribió. Usa la misma cuenta de Brevo de los correos de cuentas y el mismo `CRON_SECRETO` de los avisos push (si aún no existe, sigue los pasos 3 y 5 de "Avisos push").

1. En Brevo, **SMTP & API → API Keys**, crea una **API key**. Es distinta de la SMTP key. No la subas al repositorio ni la pegues en `js/config.js`.
2. En Supabase, **Edge Functions → Secrets**, crea estos secretos:
   - `BREVO_API_KEY`: la API key de Brevo.
   - `CONTACTO_DESTINO`: el correo que recibe los mensajes.
   - `CONTACTO_REMITENTE`: el remitente verificado en Brevo (el mismo de los correos de cuentas).
3. En **Edge Functions → Deploy a new function → Via Editor**, nómbrala `avisar-contacto` y pega `supabase/functions/avisar-contacto/index.ts`. Después, en sus ajustes, apaga **Verify JWT** (la protege `CRON_SECRETO`).
4. En **SQL Editor**, ejecuta `supabase/migracion-005-contacto-por-correo.sql`.
5. Prueba: envía un mensaje desde **Contacto**. Debe llegar al correo de `CONTACTO_DESTINO` en menos de un minuto.

Para revisar: **Edge Functions → avisar-contacto → Logs** muestra cada envío y, si Brevo rechaza un correo, el motivo. Si el correo falla, el mensaje igual queda guardado en **Administración**. Si llegan más de 30 mensajes en una hora, los siguientes solo se guardan (freno contra abuso).

## Otras opciones de `js/config.js`

- `vapidPublicKey`: clave pública para los avisos push (ver "Avisos push").

- `formspreeEndpoint`: formulario de contacto sin Supabase (https://formspree.io, plan gratis de 50 envíos al mes).
- `correoContacto`: último recurso; abre el programa de correo del visitante.
- `cloudflareAnalyticsToken`: estadísticas de visitas sin cookies.

## Estructura: 3 capas

```
Capa 1 · Landing   #/            Presentación pública con Isabella (animada).
Capa 2 · Login     #/entrar      Niña/niño (apodo), docente/familia o invitado.
Capa 3 · Sistema   #/app/...     Módulos. Protegido: sin sesión redirige al login.
Público            #/privacidad
```

```
index.html                    Página única; el enrutador decide qué capa mostrar
css/
  base.css                    Colores, botones, formularios (compartido)
  landing.css                 Capa 1
  login.css                   Capa 2
  sistema.css                 Capa 3: menú de módulos, barra superior, tablero
  modulos.css                 Estilos internos de los módulos (juegos, cuentos...)
js/
  app.js                      Enrutador por capas + protección del sistema
  config.js                   Configuración (nube, contacto, estadísticas)
  nucleo/                     Piezas compartidas
    sesion.js                 Quién entró (niño, adulto, invitado)
    store.js  idb.js          Perfiles, progreso, medallas y cuentos del dispositivo
    cloud.js                  Supabase (solo si está configurado)
    speech.js ics.js util.js  Voz, calendario, utilidades
    character.js sofi.js      Personajes Dientín y Isabella
  capas/
    landing/landing.js        Capa 1
    login/login.js            Capa 2
    sistema/shell.js          Capa 3: armazón (menú lateral, barra, navegación móvil)
    sistema/modulos.js        Registro de módulos: menú, permisos y rutas
    sistema/inicio.js         Tablero de inicio
    publico/privacidad.js
  modulos/                    Un módulo por carpeta
    juegos/  cuentos/  guias/  recordatorios/  docentes/
    foro/  contacto/  perfil/  cuenta/  admin/
supabase/schema.sql           Base de datos y reglas de seguridad
sw.js                         Funcionamiento sin internet
```

**Agregar un módulo nuevo:** crea `js/modulos/<nombre>/index.js` con una función `render(vista)` y regístralo en `js/capas/sistema/modulos.js` (título, ícono, color, quién lo ve y sus rutas). Luego agrega el archivo a la lista de `sw.js` y sube `VERSION`.

## Pendiente antes del lanzamiento oficial

- **Revisión del contenido:** que un profesional de odontología o nutrición revise `js/data/articulos.js` y los cuentos.
- **Política de privacidad:** completar `js/views/privacidad.js` con los datos del responsable (Ley 1581 de 2012).
- **Ilustraciones (opcional):** las actuales son vectoriales. Se pueden reemplazar por ilustraciones profesionales.
- **Correos de Supabase:** el servicio de correo gratuito de Supabase tiene un límite bajo de envíos por hora. Para muchos registros, configurar un SMTP propio (por ejemplo, Brevo gratis) en **Authentication > SMTP**.
