---
name: resumen-diario-noticias
description: Genera el daily brief de JurisDATA con las noticias de las últimas 24 horas en 7 carruseles (ciberseguridad, regulación Colombia/Latinoamérica, IA, modelos nuevos, trucos de uso, Latinoamérica y Colombia). Por defecto en español; opcionalmente en inglés si se pide ("en inglés", "english", idioma=en).
---

# Resumen diario de noticias (JurisDATA Daily Brief)

Objetivo: 7 carruseles de noticias de las últimas 24 h publicados en la página privada `/daily-brief` de jurisdata.me, visible solo para los 3 usuarios desarrolladores autorizados. Los ítems también alimentan por defecto Legal Wire público como metadatos de titular (ver Reglas). Bajo coste de tokens: el agente principal solo orquesta. La salida cruda de las búsquedas se queda dentro de subagentes pequeños.

## Idioma

- Parámetro `IDIOMA`, con valores `es` (por defecto) o `en`.
- Si la persona no indica nada, usar `es`.
- Si pide verlo en inglés ("en inglés", "english", idioma=en), usar `en`.
- No se mezclan idiomas: todo el contenido final (títulos, cuerpos, etiquetas, nombres de archivo, respuesta final) va en un único idioma, el elegido.
- Las fuentes pueden estar en cualquier idioma (p. ej. inglés o portugués). Los subagentes las leen y devuelven el texto ya redactado en `IDIOMA`.
- Cuando `IDIOMA=en`, las instrucciones de formato de esta skill se aplican igual, pero todo lo que se produce se escribe en inglés.

## Configuración

- `ARCHIVO`: `daily-brief/archive/` — carpeta donde se guardan los `.html` y `.md` generados por fecha.
- `SISTEMA`: `daily-brief/` — carpeta con `template.html`, `build.py` y los datos `data-AAAA-MM-DD.json`. Nunca reescribir la plantilla desde el build. Solo se produce el JSON de datos.
- `ARTEFACTO`: `https://jurisdata.me/daily-brief` — página privada (solo los 3 usuarios desarrolladores con sesión de EmDash) que sirve el HTML generado desde `daily-brief/archive/` vía Astro. Los mismos datos alimentan Legal Wire público; ver Reglas.
- `HOY`: fecha actual en la zona horaria `Europe/Berlin`.
- La página `/daily-brief` está protegida en `src/lib/daily-brief-access.ts` por IDs de usuario. No añadir enlaces públicos a `/daily-brief` ni quitar la comprobación; Legal Wire solo consume la proyección pública del source API (`src/lib/daily-brief-source.server.ts`).

## Reglas

- Solo elementos publicados en las últimas 24 h. Comprobar la fecha de cada uno. Nunca rellenar con noticias antiguas. Tener menos de 5 elementos es aceptable.
- Título: 1 línea, máximo 70 caracteres.
- Cuerpo: máximo 2 párrafos de unos 350 caracteres cada uno (el build permite hasta 400).
- 3 a 5 etiquetas. Fecha, fuente y URL.
- Para `models`: campo `where` obligatorio (cómo acceder al modelo) y `body[0]` = qué es y qué lo hace especial; `body[1]` = pros y contras.
- Para `tips`: `body[1]` = cómo aplicar el truco.
- Parafrasear. Sin citas textuales. Desarrollar cada sigla la primera vez que aparece en cada ítem.
- Secciones (claves del JSON): `cyber`, `reg`, `ai`, `models`, `tips`, `latam`, `colombia`. Máximo 5 ítems por sección. Añadir `"idioma": "<IDIOMA>"` y `"generado": "<fecha-hora ISO-8601 con zona>"` (momento de generación; Legal Wire lo usa para evaluar la frescura) al JSON.
- Formato de cada ítem: `{title, date, tags[], body[], source, url, where?, visibility?, publicSummary?}` con `date` en `YYYY-MM-DD` y `url` http(s) válida sin credenciales incrustadas.
- Legal Wire público: todos los ítems se publican por defecto en `/legal-wire`, `/api/legal-wire` y la barra del sitio solo como metadatos de titular (título, fecha, sección, fuente, URL e idioma); `body`, `tags` y `where` nunca se publican. Para excluir un ítem de toda proyección pública, añadir `"visibility": "private"`. Para un resumen público opcional, añadir `"publicSummary": "..."` con texto aprobado (no se reutiliza `body`). `build.py` valida ambos campos.

## Pasos

1. Lanzar subagentes en segundo plano, en paralelo (modelo pequeño tipo haiku si está disponible; si el proveedor falla, hacer las búsquedas directamente con `web_search` + lectura de fuentes). Cada uno usa búsqueda web (modo `standard` primero) y lectura de páginas, y devuelve SOLO JSON redactado en `IDIOMA`:
   - **A** `{cyber, reg}`: las 5 principales noticias de ciberseguridad, más hasta 5 noticias de regulación y cumplimiento normativo tecnológico en Colombia y Latinoamérica (protección de datos, IA, ciberseguridad, justicia digital). Fuentes: MinTIC, SIC, Superfinanciera, Rama Judicial, Congreso, La República, Portafolio, El Tiempo, El Espectador y Valora Analitik; y reguladores o medios de la región (ANPD de Brasil, INAI/IFT de México, AAIP de Argentina, Consejo para la Transparencia de Chile, etc.).
   - **B** `{ai, models}`: las 5 principales noticias y tendencias de IA, más hasta 5 modelos nuevos. Para modelos: `where` = cómo acceder; `body[0]` = qué es y qué lo hace especial; `body[1]` = pros y contras.
   - **C** `{tips}`: Reddit (r/ClaudeAI, r/LocalLLaMA, r/PromptEngineering), Hacker News y dev.to. Temas: prompting, memoria/contexto, usos nuevos y optimización de tokens. `body[1]` = cómo aplicar el truco.
   - **D** `{latam}`: hasta 5 noticias de Latinoamérica de las últimas 24 h sobre tecnología, IA, ciberseguridad, regulación digital, protección de datos, justicia/legal y economía digital, con diversidad de países (México, Brasil, Argentina, Chile, Perú, etc.).
   - **E** `{colombia}`: hasta 5 noticias de Colombia de las últimas 24 h sobre tecnología, IA, ciberseguridad, regulación digital, protección de datos, justicia/legal, gobierno digital y fintech. Fuentes: La República, Portafolio, El Tiempo, El Espectador, Semana, Valora Analitik, MinTIC, SIC, Superfinanciera, Rama Judicial.
2. Si una sección queda vacía, reanudar ese subagente una vez en modo ampliado con consultas alternativas (p. ej. palabras clave en inglés, portugués o según el país). Los agregadores y los feeds RSS de medios (La República, Portafolio, Valora Analitik, Infobae, El Economista, etc.) ayudan a confirmar fechas del día.
3. Combinar todo en `daily-brief/data-HOY.json`. Corregir claves rotas. Máximo 5 ítems por sección. Añadir `"idioma": "<IDIOMA>"` y `"generado"` con la fecha y hora actuales en ISO-8601 con zona. Verificar que cada fecha sea HOY o el día anterior (Europe/Berlin) y que ninguna URL se repita.
4. Ejecutar:
   ```
   python3 daily-brief/build.py daily-brief/data-HOY.json HOY daily-brief/archive --idioma IDIOMA
   ```
   Genera:
   - `es`: `daily-brief/archive/HOY Resumen Diario.html` y `.md`
   - `en`: `daily-brief/archive/HOY Daily Briefing.html` y `.md`

   El script valida el esquema (título ≤70, cuerpo ≤400, 3–5 etiquetas, fechas de las últimas 24 h, `where` en modelos, `visibility` y `publicSummary` opcionales) y falla con mensajes claros si algo incumple. También añade a cada tarjeta la casilla «Usar en la barra Legal Wire» / «Use in the Legal Wire bar» (marcada por defecto; deshabilitada si `visibility: "private"`). `template.html` y `build.py` deben soportar las etiquetas fijas en ambos idiomas (títulos de carrusel, Fuente, Dónde acceder, etc.).
5. El artefacto es la ruta privada `/daily-brief` de jurisdata.me: sirve el HTML más reciente de `daily-brief/archive/` y el archivo por fecha en `/daily-brief/AAAA-MM-DD`. Solo puede verlo un usuario con sesión de EmDash cuyo ID esté en la lista de `src/lib/daily-brief-access.ts` (3 desarrolladores); para cualquier otro devuelve 404. Los `data-*.json` y los HTML de `archive/` se empaquetan en el build (`import.meta.glob`); tras actualizarlos, la web debe reconstruirse y desplegarse (commit y despliegue del sitio) para que `/daily-brief`, la barra Legal Wire, `/legal-wire` y `/api/legal-wire` sirvan el nuevo contenido.
6. Guardar en `ARCHIVO` los dos archivos generados y conservar `daily-brief/data-HOY.json` en `SISTEMA`. No guardar datos de sesión ni credenciales en el repositorio.
7. Responder en máximo 3 líneas, en `IDIOMA`: el titular principal de cada sección y el enlace `https://jurisdata.me/daily-brief` (solo para el equipo autorizado).

## Notas de implementación

- La plantilla y el build viven en `daily-brief/template.html` y `daily-brief/build.py`; las instrucciones completas de este sistema están en `daily-brief/README.md`.
- El acceso a la página depende de `Astro.locals.user` (sesión de EmDash). Los desarrolladores deben iniciar sesión en `https://jurisdata.me/_emdash/admin/` antes de abrir `/daily-brief`.
- El builder genera un HTML autónomo con CSS y JavaScript propios (carruseles horizontales con botones, puntos y scroll-snap), etiquetas en español o inglés, casilla privada de Legal Wire por ítem y enlaces a fuentes originales.
- `src/lib/daily-brief-source.server.ts` expone `getTicker`, `getFeed` y `listDates` con proyecciones pública y privada; Legal Wire consume la pública (`src/lib/legal-wire/daily-brief.ts`). La frescura de Legal Wire usa `generado` (o la fecha del brief a medianoche UTC si falta), así que un brief antiguo se muestra «Delayed», nunca «Live».
- Las casillas «Usar en la barra Legal Wire» se guardan como overrides en `data/legal-wire-flags.json` (producción: `/app/data/legal-wire-flags.json`) mediante `/api/daily-brief/flags`, solo para la allowlist; Legal Wire los aplica en el siguiente refresco. El detalle está en `daily-brief/README.md` y `docs/legal-wire.md`.
