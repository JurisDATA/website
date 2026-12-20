# Boletín semanal a partir del daily brief

Documentación operativa para el equipo: cómo funciona el flujo que convierte
fragmentos resaltados del daily brief público interno (`/daily-brief`) en un
boletín semanal aprobado por revisores humanos, listo para el sistema de envío.

Todos los textos visibles y los mensajes de error de la API están en español.
Este documento cubre el flujo editorial, los roles, las variables de entorno,
la exportación a Nextcloud (Excel, JSON y HTML para Acumbamail), la API para el
sistema de envío, la seguridad y las operaciones habituales.

## Resumen del flujo

1. **Resaltar**: un usuario permitido del daily brief abre `/daily-brief` y
   selecciona un fragmento de texto dentro de una noticia. El sistema valida el
   fragmento contra el JSON de esa fecha y crea un **resaltado pendiente**
   (`newsletterId: null`) con titular, sección, fecha de la noticia, fuente,
   URL, texto resaltado y contexto.
2. **Generar**: un revisor crea un borrador. Puede ser:
   - **Automático** (`create`): toma todos los resaltados pendientes y el JSON
     completo de las noticias de origen, y llama al LLM con el prompt maestro
     en español (`PROMPT_MAESTRO_PILDORAS`, en `src/lib/newsletter/prompt.ts`)
     para producir las píldoras.
   - **Manual** (`manual`): crea el borrador con `pildoras: []` y
     `generatedBy: "manual"`; el revisor escribe las píldoras a mano. No
     requiere LLM.
3. **Editar**: en `/daily-brief/newsletter` el revisor edita las píldoras
   (título y cuerpo), cambia la fecha del boletín si hace falta o regenera las
   píldoras con IA (`regenerate`). Solo puede existir **un borrador abierto a
   la vez**; un segundo intento de creación devuelve `409`.
4. **Aprobar** (humano): uno de los revisores configurados aprueba el boletín.
   Al aprobar se generan las exportaciones (Excel, JSON y HTML/TXT para
   Acumbamail) y, si está configurado, se dispara el webhook de envío.
5. **Enviar**: el sistema de envío consulta `GET /api/newsletter/approved` con
   el token Bearer, envía el boletín y luego llama
   `POST /api/newsletter/sent` para marcarlo como enviado.
6. **Marcar enviado**: el estado pasa a `sent` y queda la fecha `sentAt`.

Reglas clave:

- **Ningún boletín se envía sin la aprobación de uno de los 2 revisores
  configurados.** La aprobación siempre es una acción humana con sesión de
  revisor.
- **Los borradores nunca se exponen en el endpoint de aprobados.** Si no hay
  ningún boletín aprobado o enviado, `GET /api/newsletter/approved` devuelve
  `404`; nunca devuelve un `draft`.

## Roles

| Rol | Quién | Qué puede hacer |
|---|---|---|
| **Lector del daily brief** | Los 3 usuarios permitidos del daily brief (`mainibet@gmail.com`, `carodrg@gmail.com`, `faramirezs@gmail.com`, definidos en `src/lib/daily-brief-access.ts`) | Ver `/daily-brief` y su ventana de 3 días; crear y borrar sus resaltados pendientes; consultar resaltados por fecha (`GET /api/newsletter/highlights`). |
| **Revisor** | Por defecto `mainibet@gmail.com` y `carodrg@gmail.com`. Se puede cambiar con `NEWSLETTER_REVIEWER_EMAILS` o `NEWSLETTER_REVIEWER_IDS`. | Todo lo anterior, y además: generar borradores (IA o manual), editar píldoras y fecha, regenerar con IA, aprobar, exportar a Nextcloud y marcar como enviado. También puede usar los endpoints de aprobados/sent con sesión. |
| **Sistema de envío** | Servicio externo con `NEWSLETTER_API_TOKEN` | Consultar el último boletín aprobado/enviado (`GET /api/newsletter/approved`), consultar uno por ID y marcar enviado (`POST /api/newsletter/sent`). |
| **Cron** | Host que llama a `POST /api/newsletter/cron` con `NEWSLETTER_CRON_SECRET` | Disparar la generación automática del borrador semanal. Nunca aprueba ni envía. |

Notas:

- Los correos de revisores se normalizan a minúsculas. Si un revisor no está
  en la lista permitida del daily brief, su ID no se puede derivar del correo:
  en ese caso configura `NEWSLETTER_REVIEWER_IDS` con su ID de usuario de
  EmDash.
- Ser revisor no da acceso adicional al daily brief si el usuario no está en la
  lista permitida de 3 usuarios.

## Páginas privadas

| Ruta | Contenido | Acceso |
|---|---|---|
| `/daily-brief` | Daily brief privado con **ventana móvil de 3 días**: hoy + los 2 días anteriores (zona horaria `Europe/Berlin`), del más reciente al más antiguo. Permite seleccionar texto y resaltarlo. | Solo los 3 usuarios permitidos del daily brief. |
| `/daily-brief/newsletter` | Panel de revisión y aprobación: resaltados pendientes, borrador abierto (edición de píldoras y fecha), botones de generar/regenerar/crear manual, aprobar y reintentar exportación; estado del último export e historial. El marcado como enviado se hace por API (`POST /api/newsletter/sent`). | Usuarios permitidos del daily brief (los revisores ven controles de edición/aprobación; el resto, solo lectura). |

Comportamiento de privacidad: visitantes anónimos, usuarios autenticados fuera
de la lista y URLs sin permiso reciben la **misma respuesta `404 Not Found`
simple** (`text/plain`), sin pistas de que la ruta existe. Las respuestas
privadas llevan `Cache-Control: private, no-store`, `X-Robots-Tag: noindex,
nofollow` y `X-Content-Type-Options: nosniff`.

Los archivos `daily-brief/data-YYYY-MM-DD.json` se conservan en el repositorio
aunque `/daily-brief` solo muestre una ventana de 3 días: el build los incluye
todos (`import.meta.glob` en `src/lib/newsletter/brief-data.ts`) para armar el
material de las píldoras y validar resaltados de cualquier fecha disponible.

## Variables de entorno

Todas son opcionales en desarrollo local (cada módulo tiene valor por defecto o
se deshabilita), pero en producción se configuran en `/opt/jurisdata/.env`.
Ver también `.env.example` en la raíz del repositorio.

| Variable | ¿Obligatoria? | Valor por defecto | Uso |
|---|---|---|---|
| `NEWSLETTER_STORE_DIR` | Recomendada en Docker: `/app/data/newsletter` | `<cwd>/data/newsletter` (en el contenedor, `/app/data/newsletter`) | Directorio del store JSON (`store.json`). Las exportaciones locales van a `<NEWSLETTER_STORE_DIR>/exports/`. |
| `NEWSLETTER_REVIEWER_EMAILS` | No | `mainibet@gmail.com,carodrg@gmail.com` | Correos de revisores separados por coma. Reemplaza la lista por defecto. |
| `NEWSLETTER_REVIEWER_IDS` | No | Derivado de los correos de revisores con la lista permitida del daily brief | IDs de usuario de EmDash separados por coma. Si está definido, manda sobre los correos. |
| `NEWSLETTER_LLM_API_URL` | No | `https://api.openai.com/v1` | URL base de una API compatible con OpenAI (OpenAI, OpenRouter, etc.) para `chat/completions`. |
| `NEWSLETTER_LLM_API_KEY` | No (necesaria para generar con IA) | Vacío | Clave del proveedor LLM. Vacío: la generación automática devuelve `503 llm_not_configured`; el borrador manual sigue funcionando. |
| `NEWSLETTER_LLM_MODEL` | No | `gpt-4o-mini` | Modelo enviado al proveedor LLM. |
| `NEXTCLOUD_URL` | No (necesaria para sincronizar) | Vacío | URL base de Nextcloud, sin barra final. |
| `NEXTCLOUD_USER` | No (necesaria para sincronizar) | Vacío | Usuario de Nextcloud. |
| `NEXTCLOUD_APP_PASSWORD` | No (necesaria para sincronizar) | Vacío | Contraseña de aplicación de Nextcloud (no la contraseña principal). |
| `NEXTCLOUD_FOLDER` | No | `newsletter` | Carpeta destino dentro del usuario de Nextcloud. |
| `NEXTCLOUD_XLSX_FILENAME` | No | `JurisDATA_boletines.xlsx` | Nombre del Excel en Nextcloud. |
| `NEXTCLOUD_APPROVED_FILENAME` | No | `JurisDATA_boletines_aprobados.json` | Nombre del JSON de boletines aprobados en Nextcloud. |
| `NEWSLETTER_SEND_WEBHOOK_URL` | No | Vacío | URL del webhook que se llama al aprobar. Vacío: sin webhook. |
| `NEWSLETTER_WEBHOOK_SECRET` | No | Vacío | Si está definido, el webhook recibe `Authorization: Bearer <secreto>`. |
| `NEWSLETTER_API_TOKEN` | No (necesaria para el sistema de envío) | Vacío | Token Bearer para `GET /api/newsletter/approved` y `POST /api/newsletter/sent`. Vacío: deshabilitado el acceso por token (solo revisores con sesión). |
| `NEWSLETTER_CRON_SECRET` | No (necesaria para el cron) | Vacío | Secreto Bearer para `POST /api/newsletter/cron`. Vacío: el cron queda deshabilitado (responde `503`). |

### Producción con Docker

- Las variables viven en el host en `/opt/jurisdata/.env` (nunca en git; el
  `.gitignore` excluye `.env` y `.env.*` salvo `.env.example`).
- El contenedor `emdash` monta el volumen de datos en `/app/data`. Dentro del
  contenedor:
  - Store: `/app/data/newsletter/store.json`
  - Exportaciones locales: `/app/data/newsletter/exports/`
- Los cambios de **código** requieren reconstruir y redesplegar la imagen:

  ```bash
  cd /opt/jurisdata
  docker compose build emdash
  docker compose up -d emdash
  ```

- Los cambios de **variables de entorno** requieren recrear el contenedor
  (`docker compose up -d emdash`) para que tome el `.env` actualizado. No
  cambies secretos desde el panel ni los escribas en archivos del repositorio.

## Excel, JSON y boletines para Acumbamail en Nextcloud

Cada vez que se resalta, borra un pendiente, se crea/edita un borrador, se
aprueba o se marca enviado, el sistema sincroniza los archivos por WebDAV en la
carpeta `newsletter` (configurable con `NEXTCLOUD_FOLDER`; mejor esfuerzo, un
fallo de Nextcloud no bloquea la acción editorial):

- Excel: `<NEXTCLOUD_URL>/remote.php/dav/files/<NEXTCLOUD_USER>/<NEXTCLOUD_FOLDER>/JurisDATA_boletines.xlsx`
- JSON de aprobados: `<NEXTCLOUD_URL>/remote.php/dav/files/<NEXTCLOUD_USER>/<NEXTCLOUD_FOLDER>/JurisDATA_boletines_aprobados.json`
- Boletín HTML (Acumbamail `content`): `<NEXTCLOUD_URL>/remote.php/dav/files/<NEXTCLOUD_USER>/<NEXTCLOUD_FOLDER>/boletin_<AAAA-MM-DD>.html`
- Boletín en texto plano: `<NEXTCLOUD_URL>/remote.php/dav/files/<NEXTCLOUD_USER>/<NEXTCLOUD_FOLDER>/boletin_<AAAA-MM-DD>.txt`

Los archivos `boletin_<AAAA-MM-DD>.html` y `.txt` se generan **solo para
boletines aprobados o enviados** (nunca para borradores). Se autentica con
`NEXTCLOUD_USER` + `NEXTCLOUD_APP_PASSWORD` (Basic Auth). Los nombres de archivo
y la carpeta en Nextcloud son configurables con `NEXTCLOUD_FOLDER`,
`NEXTCLOUD_XLSX_FILENAME` y `NEXTCLOUD_APPROVED_FILENAME`; las copias locales
siempre usan `JurisDATA_boletines.xlsx`, `JurisDATA_boletines_aprobados.json` y
`boletin_<AAAA-MM-DD>.html/.txt` dentro de `<NEWSLETTER_STORE_DIR>/exports/`.

### Hojas y columnas del Excel

El archivo tiene 3 hojas, en este orden y con estas columnas exactas:

**Hoja `Resaltados`** (9 columnas):

| Fecha resumen diario | Titular de la noticia | Fecha de la noticia | Texto resaltado | Fecha del boletín | Fuente | URL | Sección | Estado |
|---|---|---|---|---|---|---|---|---|

`Fecha resumen diario` es la fecha del daily brief (`YYYY-MM-DD`, Europe/Berlin),
`Fecha de la noticia` es la fecha de la noticia original y `Fecha del boletín`
queda vacía mientras el resaltado esté pendiente (o muestra la fecha del
boletín que lo incluyó). `Estado` es `Pendiente`, `Borrador`, `Aprobado` o
`Enviado` según el estado del boletín que contiene el resaltado.

**Hoja `Boletines`** (10 columnas):

| ID | Fecha del boletín | Semana | Estado | Resaltados | Píldoras | Generado por | Aprobado por | Fecha de aprobación | Enviado el |
|---|---|---|---|---|---|---|---|---|---|

`Semana` es la etiqueta ISO, por ejemplo `2026-W51`. `Estado` es uno de
`Borrador`, `Aprobado` o `Enviado`. `Resaltados` y `Píldoras` indican las
cantidades incluidas. `Generado por` es el modelo que generó las píldoras o
`manual` cuando se creó sin IA (el revisor que aprobó queda en `Aprobado por`).

**Hoja `Píldoras`** (5 columnas):

| Fecha del boletín | Número | Título | Texto | Estado del boletín |
|---|---|---|---|---|

Incluye solo los boletines que tienen píldoras; `Número` las numera `1..n`
dentro de cada boletín. `Estado del boletín` usa los mismos valores que la hoja
`Boletines` (`Borrador`, `Aprobado`, `Enviado`).

### Formato para Acumbamail

Cada boletín aprobado o enviado incluye en el JSON y en la API un objeto
`acumbamail` con los parámetros que espera `createCampaign` de Acumbamail:

| Campo | Parámetro de Acumbamail | Contenido |
|---|---|---|
| `name` | `name` | Nombre interno de la campaña, por ejemplo `JurisDATA · Boletín semanal · 2026-12-20`. |
| `subject` | `subject` | Asunto del correo, por ejemplo `JurisDATA · Boletín semanal · 20 de diciembre de 2026`. |
| `content` | `content` | HTML completo del boletín (estilos en línea, diseño de tabla, sin scripts ni recursos externos). Es el mismo contenido de `boletin_<AAAA-MM-DD>.html`. |
| `text` | — | Versión en texto plano para vista previa o fallback. Es el mismo contenido de `boletin_<AAAA-MM-DD>.txt`. |

El remitente (`from_name`, `from_email`), las listas (`lists`) y el
`auth_token` de Acumbamail los define el sistema de envío; el boletín no guarda
credenciales de Acumbamail. El HTML se puede subir como plantilla o enviar
directamente como `content` en `POST https://acumbamail.com/api/1/createCampaign/`.

### Copias locales y estado de exportación

Aunque Nextcloud no esté configurado (falta `NEXTCLOUD_URL`, `NEXTCLOUD_USER`
o `NEXTCLOUD_APP_PASSWORD`), **siempre** se escriben copias locales en
`<NEWSLETTER_STORE_DIR>/exports/`. El resultado de cada intento se registra en
el store (`exports`) con los estados:

- `ok`: se subió a Nextcloud y se guardó la copia local.
- `not_configured`: solo copia local; faltan variables de Nextcloud.
- `error`: falló la subida o la escritura; se guarda el mensaje en `error`.

El estado del último export (Nextcloud y ruta local) se muestra en
`/daily-brief/newsletter`. El JSON de aprobados en Nextcloud contiene solo
boletines aprobados o enviados, nunca borradores.

## API para el sistema de envío

Todas las rutas están bajo `/api/newsletter/`, responden JSON privado
(`Cache-Control: private, no-store`, `X-Robots-Tag: noindex, nofollow`) y usan
mensajes de error en español. Los tokens van siempre en la cabecera
`Authorization: Bearer ...`, nunca en la URL.

### `GET /api/newsletter/approved`

Devuelve el boletín más reciente en estado `approved` o `sent` (nunca un
borrador). Autenticación: `Authorization: Bearer <NEWSLETTER_API_TOKEN>` o
sesión de revisor.

```bash
curl -fsS https://jurisdata.me/api/newsletter/approved \
  -H "Authorization: Bearer $NEWSLETTER_API_TOKEN"
```

### `GET /api/newsletter/approved?id=<id>`

Devuelve un boletín aprobado o enviado específico. Misma autenticación. Si el
ID no existe, es un borrador o no hay boletín aprobado, responde
`404 { "ok": false, "error": "..." }` (sin boletín: `"No hay boletines
aprobados."`). Sin token ni sesión de revisor válidos responde
`401 { "ok": false, "error": "No autorizado" }`.

```bash
curl -fsS "https://jurisdata.me/api/newsletter/approved?id=$NEWSLETTER_ID" \
  -H "Authorization: Bearer $NEWSLETTER_API_TOKEN"
```

Forma de la respuesta:

```json
{
  "ok": true,
  "newsletter": {
    "id": "nl_2026-12-18_ab12cd",
    "newsletterDate": "2026-12-18",
    "week": "2026-W51",
    "status": "approved",
    "pildoras": [
      {
        "id": "pil_...",
        "title": "Título de la píldora",
        "body": "Texto breve de la píldora."
      }
    ],
  "approvedBy": "mainibet@gmail.com",
  "approvedAt": "2026-12-18T15:02:11.000Z",
  "sentAt": null,
  "briefDates": ["2026-12-18", "2026-12-17", "2026-12-16"],
  "acumbamail": {
    "name": "JurisDATA · Boletín semanal · 2026-12-18",
    "subject": "JurisDATA · Boletín semanal · 18 de diciembre de 2026",
    "content": "<!DOCTYPE html>...",
    "text": "JURISDATA // BOLETÍN SEMANAL..."
  },
  "sources": [
      {
        "briefDate": "2026-12-17",
        "newsTitle": "Titular de la noticia",
        "newsDate": "2026-12-17",
        "source": "Fuente",
        "url": "https://ejemplo.com/nota",
        "highlightedText": "Fragmento resaltado por la persona.",
        "sectionLabel": "Ciberseguridad"
      }
    ],
    "highlights": [
      {
        "id": "hl_...",
        "briefDate": "2026-12-17",
        "section": "cyber",
        "sectionLabel": "Ciberseguridad",
        "newsTitle": "Titular de la noticia",
        "newsDate": "2026-12-17",
        "source": "Fuente",
        "url": "https://ejemplo.com/nota",
        "highlightedText": "Fragmento resaltado por la persona.",
        "context": "Párrafo que contiene el fragmento.",
        "createdBy": "carodrg@gmail.com",
        "createdById": "01KYWF5EJ2ZH84G878AR0PSPQQ",
        "createdAt": "2026-12-17T09:14:03.000Z",
        "newsletterId": "nl_2026-12-18_ab12cd"
      }
    ]
  }
}
```

`status` es `approved` hasta que se marca como enviado y `sent` después.
`approvedBy` y `approvedAt` identifican la aprobación humana. `sources` y
`highlights` van dentro de `newsletter`: `sources` es la lista de fuentes de los
resaltados incluidos (`briefDate`, `newsTitle`, `newsDate`, `source`, `url`,
`highlightedText`, `sectionLabel`) y `highlights` es el arreglo completo de
objetos `Highlight` (incluye `id`, `section`, `context`, `createdBy`,
`createdAt`, `newsletterId`, etc.). `acumbamail` contiene
`{ "name", "subject", "content", "text" }` con el HTML y el asunto listos para
`createCampaign` (ver «Formato para Acumbamail»).

### `POST /api/newsletter/sent`

Marca un boletín aprobado como enviado. Cuerpo: `{ "id": "..." }`.
Autenticación: `Authorization: Bearer <NEWSLETTER_API_TOKEN>` o sesión de
revisor. Responde `200` con `{ "ok": true, "newsletter": { ... }, "export": { ... } }`;
si el boletín no existe o no está aprobado, devuelve error JSON en español.

```bash
curl -fsS -X POST https://jurisdata.me/api/newsletter/sent \
  -H "Authorization: Bearer $NEWSLETTER_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"id":"nl_2026-12-18_ab12cd"}'
```

### Webhook al aprobar (opcional)

Si `NEWSLETTER_SEND_WEBHOOK_URL` está definido, al aprobar un boletín se envía
un `POST` a esa URL con timeout de 10 segundos. El boletín ya queda aprobado
aunque el webhook falle; el resultado se guarda en `webhookStatus` /
`webhookError` y se informa en la respuesta de aprobación.

```http
POST <NEWSLETTER_SEND_WEBHOOK_URL>
Content-Type: application/json
Authorization: Bearer <NEWSLETTER_WEBHOOK_SECRET>   # solo si el secreto está configurado
```

```json
{
  "event": "newsletter.approved",
  "newsletter": { "...": "objeto Newsletter aprobado" },
  "approvedBy": "mainibet@gmail.com",
  "approvedAt": "2026-12-18T15:02:11.000Z",
  "highlights": [ { "...": "resaltados incluidos" } ],
  "acumbamail": {
    "name": "JurisDATA · Boletín semanal · 2026-12-18",
    "subject": "JurisDATA · Boletín semanal · 18 de diciembre de 2026",
    "content": "<!DOCTYPE html>...",
    "text": "JURISDATA // BOLETÍN SEMANAL..."
  }
}
```

El campo `acumbamail` del webhook permite crear la campaña en Acumbamail sin
tener que volver a consultar la API.

Tu receptor debe verificar el `Authorization` con comparación de tiempo
constante, procesar el evento y luego marcar enviado con
`POST /api/newsletter/sent`.

### Cron de generación semanal

`POST /api/newsletter/cron` requiere
`Authorization: Bearer <NEWSLETTER_CRON_SECRET>`. Si el secreto no está
configurado, el endpoint responde `503`; si el token no coincide, `401`.

```bash
curl -fsS -X POST https://jurisdata.me/api/newsletter/cron \
  -H "Authorization: Bearer $NEWSLETTER_CRON_SECRET"
```

Comportamiento:

| Situación | Respuesta |
|---|---|
| Hay un borrador abierto | `200 { "ok": true, "skipped": "draft_exists", "newsletterId": "..." }` |
| No hay resaltados pendientes | `200 { "ok": true, "skipped": "no_highlights" }` |
| Hay resaltados pendientes y no hay borrador | Genera el borrador con IA: `201 { "ok": true, "generated": true, "newsletter": {...}, "export": {...} }` |
| Falla el LLM o el parseo | `502 { "ok": false, "code": "llm_error", "error": "..." }` |
| Falta `NEWSLETTER_LLM_API_KEY` | `503 { "ok": false, "code": "llm_not_configured", "error": "..." }` |

El cron **nunca aprueba ni envía**: solo crea el borrador para que lo revise
una persona. Ejemplo de crontab del host para ejecutarlo los viernes a las
16:00 (hora de `Europe/Berlin`):

```cron
# Viernes 16:00 Europe/Berlin. Si el host usa UTC, ajusta la hora
# (15:00 en invierno, 14:00 en verano) o usa `TZ=Europe/Berlin`.
0 16 * * 5 . /opt/jurisdata/.env && curl -fsS -X POST https://jurisdata.me/api/newsletter/cron -H "Authorization: Bearer $NEWSLETTER_CRON_SECRET" >> /var/log/jurisdata-newsletter-cron.log 2>&1
```

## Seguridad

- **Privacidad**: en las páginas privadas (`/daily-brief`, `/daily-brief/[fecha]`
  y `/daily-brief/newsletter`), los usuarios no autorizados reciben siempre el
  mismo `404` plano. Las rutas de API responden `401` (sin sesión/token) o `403`
  (sin permiso) con JSON en español. La API de aprobados responde `404` si no
  hay boletín aprobado o si el ID pedido es un borrador.
- **Cabeceras**: todas las respuestas privadas usan `Cache-Control: private,
  no-store`, `X-Robots-Tag: noindex, nofollow`, `X-Content-Type-Options:
  nosniff` y `Referrer-Policy: no-referrer`.
- **CSRF**: las mutaciones iniciadas con sesión (resaltar, borrar, generar,
  editar, aprobar, exportar) verifican mismo origen (`checkSameOrigin`): si hay
  cabecera `Origin`/`Referer`, debe coincidir con el host de la petición. Los
  clientes sin sesión (sistema de envío, cron) se autentican con Bearer.
- **Aprobación solo por revisores**: generar, editar, aprobar y marcar enviado
  exigen `isNewsletterReviewer` o, para aprobados/sent, token Bearer. La
  aprobación humana es obligatoria; no hay ruta que envíe automáticamente.
- **Tokens**: siempre en la cabecera `Authorization`, nunca en la query string,
  en logs, en el repositorio ni en el Excel exportado. Comparación de tokens en
  tiempo constante (`bearerMatches`).
- **Secretos**: viven solo en `/opt/jurisdata/.env` del servidor. No los subas
  a git ni los pegues en el panel de EmDash.
- **Respaldo del store**: el store vive en el volumen Docker
  `jurisdata_emdash_data`. Respalda el directorio del volumen en el host:
  `/var/lib/docker/volumes/jurisdata_emdash_data/_data` (contiene
  `newsletter/store.json`, `newsletter/exports/` y la base de EmDash). Haz una
  copia antes de reconstruir o migrar el servidor.

## Operación

### Cambiar revisores

1. Edita `/opt/jurisdata/.env`: define `NEWSLETTER_REVIEWER_EMAILS` (correos
   separados por coma) o `NEWSLETTER_REVIEWER_IDS` (IDs de EmDash separados por
   coma; tiene prioridad).
2. Recrea el contenedor: `docker compose up -d emdash`.
3. Verifica entrando con el nuevo revisor a `/daily-brief/newsletter`.

Si un revisor no pertenece a la lista permitida del daily brief y solo usas
correos, su ID no se deriva: agrégalo también con `NEWSLETTER_REVIEWER_IDS`.

### Reintentar la exportación a Nextcloud

- En `/daily-brief/newsletter`, usa el botón de exportar (llama a
  `POST /api/newsletter/export` con sesión de revisor). Vuelve a generar el
  Excel y el JSON con el estado actual.
- Antes de reintentar, confirma en el `.env` que están `NEXTCLOUD_URL`,
  `NEXTCLOUD_USER` y `NEXTCLOUD_APP_PASSWORD` (contraseña de aplicación) y que
  la carpeta destino es accesible para ese usuario.
- Aunque falle Nextcloud, las copias locales siguen disponibles en
  `<NEWSLETTER_STORE_DIR>/exports/` (en Docker,
  `/app/data/newsletter/exports/`).

### Probar en local sin tocar datos reales

Usa un directorio de store temporal y, si quieres, un LLM o Nextcloud de
prueba:

```bash
export NEWSLETTER_STORE_DIR=/tmp/jurisdata-newsletter-test
# opcional: export NEWSLETTER_LLM_API_KEY=...
# opcional: export NEWSLETTER_REVIEWER_EMAILS=tu-correo@ejemplo.com
```

Todo el store (`store.json`) y las exportaciones locales quedan dentro de ese
directorio temporal. Con `NEWSLETTER_LLM_API_KEY` vacío puedes probar el flujo
con el modo manual (`"mode": "manual"`).

### Proveedores LLM

La generación usa el formato `chat/completions` compatible con OpenAI. Cambia
`NEWSLETTER_LLM_API_URL` (por ejemplo `https://openrouter.ai/api/v1`),
`NEWSLETTER_LLM_API_KEY` y `NEWSLETTER_LLM_MODEL` según el proveedor. El prompt
maestro es fijo (`PROMPT_MAESTRO_PILDORAS`) y el material del usuario se arma
con los resaltados pendientes más el JSON completo de las noticias de origen.
