---
name: imagenes-editoriales-jurisdata
description: Crea, reemplaza, optimiza o audita la imagen de portada del contenido editorial de JurisDATA (blogs, Píldoras de actualidad y entradas con imagen destacada en EmDash), sin importar el tema. Usa fotos reales con licencia gratuita para uso comercial (Unsplash), WebP 1200×675, ≤130–135 KB y alt en español, y publica verificando por EmDash MCP.
---

# Imágenes editoriales de JurisDATA

Esta skill permite a cualquier agente poner, reemplazar, optimizar o auditar la imagen de portada de un contenido editorial de JurisDATA **sea cual sea el tema**. El método no depende de una lista fija de temas.

## 1. Cuándo usarla y alcance

Úsala cuando pidan:

- Poner imagen a un blog o post nuevo de JurisDATA.
- Reemplazar o mejorar la `featured_image` de un post existente.
- Optimizar imágenes de portada para web.
- Crear o actualizar la entrada destacada del home (por ejemplo, «Píldoras de actualidad»).
- Auditar que las imágenes editoriales estén completas, locales, livianas y con licencia válida.

Aplica principalmente a la colección `posts` de EmDash. Si otra colección con `featured_image` (`products`, `news`, `cinema_reviews`, `skills`, etc.) lo requiere, el mismo flujo sirve: confirma primero la colección y sus campos con `content_get`.

**Fuera de alcance:** cambios de código a plantillas, imágenes diseñadas con texto o tipografía, ilustraciones generadas por IA (salvo encargo explícito aparte) y enlazar imágenes externas sin alojarlas en EmDash.

## 2. Entradas y valores por defecto

Toma de la solicitud lo que esté disponible: slug o URL, tema, si es un post nuevo o existente, si debe quedar publicado o en borrador, fotos aprobadas que no se deben tocar, si es una pieza especial del home y restricciones particulares. Si falta algo no bloqueante, aplica estos valores y dilo en el reporte final:

- **Licencia:** Unsplash License estándar (gratuita y con uso comercial permitido).
- **Formato:** WebP RGB, 1200 × 675 px, 16:9, objetivo ≤ 130 KB, máximo ordinario 135 KB.
- **Nombre:** `{slug}-unsplash.webp` (slug recortado a 78 caracteres).
- **`alt`:** en español, específico de la foto, 4–12 palabras.
- **Crédito:** `caption: "Foto: Unsplash"` (recomendado, no obligatorio).
- **Publicación:** si el post ya está publicado y el pedido es cambiar su imagen, publica el cambio; si es contenido nuevo, deja borrador salvo que pidan publicar.

## 3. Reglas duras

1. Usa una **fotografía real** por post. Por defecto, de **Unsplash** con su licencia estándar.
2. La licencia debe ser **gratuita y permitir uso comercial**. Descarta Unsplash+ (de pago) y cualquier foto con licencia dudosa o restrictiva.
3. **Una foto única por post**: no repitas foto dentro de un lote ni reutilices una ya publicada en otro post.
4. Entrega **WebP RGB 1200 × 675 px**. Apunta a **≤ 130 KB** y no superes 135 KB sin documentar la excepción.
5. **No** añadas texto, tipografía, marcos, filtros, marcas de agua ni logos a la foto.
6. Sube la imagen a **EmDash** (`provider: "local"`). **No** enlaces en caliente `images.unsplash.com`.
7. Nombra el archivo `{slug}-unsplash.webp`.
8. Escribe un **`alt` descriptivo en español**, propio de esa foto y ese post; nunca vacío.
9. **No** cambies título, contenido, extracto, SEO ni taxonomías del post salvo que te lo pidan.
10. Lee el token de **`EMDASH_TOKEN`** (variable de entorno). Nunca lo escribas en scripts, documentos, commits ni logs.
11. **Verifica** en el CMS, en la URL del medio y en la página pública antes de dar por terminado.
12. Borra un medio antiguo **solo** después de verificar el nuevo y comprobar que ningún otro post lo usa.
13. **Excluye** del lote los posts con imagen ya aprobada. Ante la duda, pregunta.

## 4. Ficha técnica estándar

| Parámetro | Valor |
|---|---|
| Formato | WebP, modo RGB, `method=6` |
| Dimensiones | 1200 × 675 px (16:9) |
| Calidad base | 82 |
| Escalera habitual | 82 → 79 → 76 → 73 → 70 → 67 → 64, objetivo ≤ 135 KB |
| Escalera agresiva | 66 → 62 → 58 → 54 → 50 → 46, objetivo ≤ 130 KB (solo si sigue > 135 KB) |
| Excepción | Si a calidad 46 sigue > 135 KB, se conserva y se documenta; no se destruye la nitidez |
| Recorte | `ImageOps.fit(im, (1200, 675), method=Image.LANCZOS, centering=(0.5, 0.5))` |
| Nombre | `{slug[:78]}-unsplash.webp` (minúsculas, guiones, sin espacios) |
| `alt` | Frase breve en español que describe lo que se ve en la foto |
| Metadatos del post | `featured_image` con `provider: "local"` y `meta.storageKey` |
| `caption` | `Foto: Unsplash` (recomendado) |

**Encuadre:** el sujeto principal debe estar en el centro o cerca de él. Las tarjetas usan 16:9 y el hero del post recorta arriba/abajo (altura máxima ~380 px), así que evita sujetos pegados a los bordes superior o inferior. Si el bloque podría recortarse en 4:3, comprueba también ese encuadre.

## 5. Elegir la imagen (método para cualquier tema)

### 5.1 Entender el post

Lee título, extracto y cuerpo. Resume en una frase el **tema** y en otra la **escena visual concreta** que lo representaría. Si el tema es abstracto o jurídico, busca una escena cotidiana reconocible: firmar en una tableta, revisar una notificación en el celular, una cámara de tráfico, un equipo de oficina, una calculadora con dinero, una persona mayor con un portátil.

### 5.2 Generar consultas en inglés

Unsplash funciona mejor con consultas en inglés. Para cada post arma 3–6 consultas con estas fórmulas: `[concepto] [objeto o escena]`, `[acción] [contexto]`, `[metáfora visual]`. Amplía con sinónimos; si hay pocos resultados, abre la consulta; si son muy genéricos, añade contexto. Ejemplos orientativos (no es una lista cerrada):

| Tema | Consultas de ejemplo |
|---|---|
| Pensión de vejez | `retired couple`, `retirement pension`, `senior laptop`, `savings money` |
| Licencia de conducción | `driving license`, `car keys`, `typing laptop`, `online form laptop` |
| Seguro de mascotas | `pet dog`, `veterinarian dog`, `pet insurance` |
| IA en empresas | `humanoid robot office`, `businessman robot`, `artificial intelligence office` |
| Reclamación de seguro | `insurance paper`, `signing document`, `car accident`, `call center` |

### 5.3 Buscar candidatas y verificar licencia

- **Manual (ideal si hay navegador):** busca en `https://unsplash.com/es/s/photos/{consulta}`, abre la ficha y confirma que es **licencia estándar de Unsplash** y no **Unsplash+**. Evita `plus.unsplash.com`.
- **Automatizada:** el buscador de Unsplash bloquea automatización. Usa Yahoo Images con el prefijo `unsplash`:

  ```text
  https://images.search.yahoo.com/search/images?p=unsplash+{consulta}&pz=60&fr=yfp-t
  ```

  Haz la petición con `curl_cffi` e `impersonate="chrome"`. Extrae solo URLs de `images.unsplash.com/photo-...` (el `photo-id` es el segmento `photo-...`) y descarta duplicados. Descarta resultados de `plus.unsplash.com` o cuya licencia no puedas confirmar.
- **Miniaturas:** `https://images.unsplash.com/{photo-id}?w=480&h=270&fit=crop&crop=entropy&q=65&fm=jpg`
- **Fuente:** `https://images.unsplash.com/{photo-id}?w=1200&h=675&fit=crop&crop=entropy&q=86&fm=jpg`. Si la foto es vertical o hay caras/manos que decidir, descarga en alta resolución (`?w=2000&q=90&fm=jpg`) y recorta a mano.
- Valida siempre: HTTP 200, `content-type` que empiece por `image/` y tamaño mínimo (~2,5 KB). Un 200 con HTML no es una imagen.

### 5.4 Revisar y elegir

1. Revisa **6–16 candidatas** en una hoja de contacto (por ejemplo, cuadrícula 4 × 5 con miniaturas de 350 × 197 px, numeradas).
2. Descarta las que tengan logos, marcas visibles, marcas de agua, texto protagonista o personajes que parezcan respaldar a JurisDATA.
3. Descarta las que no se entiendan a tamaño de tarjeta, las demasiado genéricas y las que se rompan al recortar 16:9 (y 4:3 si aplica).
4. Elige la que cuente mejor el tema **y** aguante el recorte.
5. Si ninguna convence, reformula las consultas o pide a la persona que elija. No asignes una foto irrelevante ni repitas una ya usada.

### 5.5 Escribir el `alt` y controlar duplicados

- Español, una frase, 4–12 palabras, describiendo **la escena real de la foto** en relación con el post.
- Sin empezar por «Imagen de…» ni «Foto de…»; sin relleno de palabras clave; sin copiar el título si no aporta.
- Ejemplos: «Empresario conversando con un robot humanoide en una oficina», «Mazo de juez como símbolo de los recursos legales contra una fotomulta», «Dos teléfonos móviles para el trámite de portabilidad numérica».
- Dentro de un lote, controla que los `photo-id` sean únicos. Frente a imágenes ya publicadas, evita fotos conocidas y, si hay duda, compara hashes o revisa visualmente los medios existentes. Un manifiesto por lote (ver `references/mcp-y-lotes.md`) ayuda a no repetir en el futuro.

## 6. Licencia (obligatoria)

- **Requisito:** la imagen debe tener **licencia gratuita para uso comercial**. La **Unsplash License** estándar lo permite: descarga y uso gratis, también comercial, sin pedir permiso ni pagar. La atribución se agradece pero no es obligatoria.
- **No válidas:** fotos de **Unsplash+** (de pago), de `plus.unsplash.com`, o de fuentes con licencia restrictiva o dudosa. Si dudas, descarta la foto y elige otra.
- **Restricciones de la licencia Unsplash:** no vender una copia sin modificar de la foto; no usarla para crear un servicio que compita con Unsplash; no sugerir que una persona, marca o producto retratado patrocina a JurisDATA. En temas sensibles (salud, accidentes, sanciones, dinero) evita personas fácilmente identificables en contextos que parezcan respaldo.
- **Registra por foto:** `photoId`, URL de la ficha si la obtuviste, autor si es visible, licencia («Unsplash License»), fecha de descarga y consultas usadas.
- **Crédito:** usa `caption: "Foto: Unsplash"` al subir el medio. No inventes nombres de fotógrafos.
- Si la persona aporta una foto propia, úsala solo si confirma que tiene derechos de uso comercial; aplícale la misma ficha técnica y registra la procedencia.

## 7. Optimizar, nombrar y validar

- Convierte a RGB, recorta con `ImageOps.fit` a 1200 × 675 con `Image.LANCZOS` y guarda WebP con `method=6` aplicando la escalera de calidad de la sección 4.
- Si la foto es vertical o necesitas mover el encuadre, cambia `centering`; por ejemplo `(0.5, 0.42)` para conservar caras y manos en una foto vertical. Revisa el resultado antes de publicar.
- Valida el archivo final: formato WebP, dimensiones 1200 × 675, modo RGB, peso ≤ 135 KB (o excepción anotada).
- **Nombre:** `{slug[:78]}-unsplash.webp`. Sin espacios, tildes ni mayúsculas.
- El código listo para usar de optimización está en `references/mcp-y-lotes.md`.

## 8. EmDash: subir, actualizar, publicar y verificar

El acceso es por **EmDash MCP** (`https://jurisdata.me/_emdash/api/mcp`), JSON-RPC 2.0 por POST, con `Authorization: Bearer <EMDASH_TOKEN>` y respuesta JSON o SSE. El cliente Python completo y los payloads están en `references/mcp-y-lotes.md`.

### 8.1 Flujo para un post existente

1. **Leer el post:** `content_get` con `{"collection": "posts", "id": slug}`. Guarda `_rev`, `data.title` y la longitud de `data.content` para comparar después.
2. **Subir el archivo:** `media_upload` con `filename`, `base64`, `contentType: "image/webp"`, `alt` y, si quieres, `caption: "Foto: Unsplash"`. La respuesta trae `item` con `id`, `url`, `storageKey`, `size` y `mimeType`.
3. **Actualizar `featured_image`** con `content_update`: envía `collection`, `id`, `data.featured_image` y el `_rev` obtenido. `featured_image` lleva `id`, `src` (`/_emdash/api/media/file/<storageKey>` o `item.url`), `alt`, `width: 1200`, `height: 675`, `provider: "local"` y `meta.storageKey` (que ya incluye `.webp`).
4. **Publicar** con `content_publish` (`{"collection": "posts", "id": slug}`) si el post está publicado o te pidieron publicar.
5. **Verificar en el CMS** con `content_get`: estado `published` (o borrador si se pidió), `featured_image.id == media.id`, `alt` correcto, `width == 1200`, `height == 675`, `provider == "local"`, `meta.storageKey` terminado en `.webp`, `mimeType == "image/webp"`, y título y contenido intactos.
6. **Verificar el medio y la página pública:** `HEAD` (o `GET` si devuelve 405) a `https://jurisdata.me/_emdash/api/media/file/<storageKey>` debe dar 200 con `content-type` de imagen WebP; la página pública del post (y el home, listado o categoría si aplica) debe responder 200 y mostrar la imagen nueva.
7. **Borrar el medio anterior:** solo ahora, con `media_delete` usando su `id`, y solo si ningún otro post lo usa. Si hay duda, déjalo y repórtalo.

### 8.2 Post nuevo y piezas del home

Para un post nuevo o una pieza tipo «Píldoras de actualidad»: comprueba que el slug no exista, crea la categoría con `taxonomy_create_term` si hace falta, sube la imagen, crea la entrada con `content_create` (acepta Markdown en `content`) y publica con fecha actual si debe quedar arriba en el home. El detalle y los payloads están en `references/mcp-y-lotes.md`.

### 8.3 Reintentos, progreso y errores MCP

- `[ENTRY_LOCKED]`: reintenta con espera creciente.
- `INSUFFICIENT_SCOPE`, `NOT_FOUND`, `VALIDATION`: no reintentes a ciegas; revisa permisos, id o datos.
- Guarda el progreso tras cada post en un archivo atómico (temporal + reemplazo), por ejemplo `apply_progress.json`. Si se corta, retoma solo lo no verificado.
- Antes de volver a subir, si ya hay un medio en progreso, compruébalo con `media_get` y reutilízalo si es WebP.
- Herramientas usadas: `content_list`, `content_get`, `content_update`, `content_publish`, `content_create`, `media_upload`, `media_get`, `media_delete`, `taxonomy_list_terms`, `taxonomy_create_term`.

**Nota sobre el `alt`:** el CMS guarda el `alt` del medio y es el dato correcto. Algunas plantillas actuales (tarjetas y hero) pintan el título del post como `alt` en el HTML. No confundas «alt guardado» con «alt renderizado» al verificar; cambiarlo en las plantillas es una tarea de código aparte.

## 9. Lotes grandes (cualquier tema)

Para varios posts a la vez: obtén la lista exacta con `content_list` paginado (`limit: 100` + `cursor`; no uses el listado `/posts`, que limita a 100 entradas); excluye los posts con imagen aprobada y guarda una copia de su `featured_image`; clasifica cada post por tema (palabras clave y ajustes manuales) y genera consultas propias; construye un `assignments` con `slug`, `topic`, `photo`, `alt` y `queries`, y comprueba que no haya `photo-id` repetidos; descarga y optimiza en paralelo; sube y publica con pocos hilos, progreso atómico y verificación por post; verifica todo al final; borra medios antiguos solo si se pidió y no están compartidos; guarda un manifiesto del lote. El procedimiento detallado y los campos del manifiesto están en `references/mcp-y-lotes.md`.

## 10. Verificación de cierre (Definition of Done)

- [ ] Licencia gratuita para uso comercial verificada (Unsplash estándar, no Unsplash+); `photoId` registrado.
- [ ] Foto real, adecuada al tema, única en el lote y no repetida en otro post.
- [ ] Archivo WebP RGB 1200 × 675 px, peso ≤ 135 KB (objetivo ≤ 130 KB) o excepción documentada.
- [ ] Nombre `{slug}-unsplash.webp`.
- [ ] `alt` en español, específico y no vacío.
- [ ] Medio subido a EmDash con `provider: "local"`, `storageKey` terminado en `.webp` y `mimeType` `image/webp`.
- [ ] Post actualizado con el `_rev` correcto y en el estado acordado (publicado o borrador).
- [ ] Título, contenido, extracto, SEO y taxonomías intactos.
- [ ] URL del medio responde 200 con `content-type` WebP.
- [ ] Página pública del post y home/listado/categoría (cuando aplique) muestran la imagen.
- [ ] Medio anterior borrado solo tras verificar y si no está compartido; o reportado.
- [ ] Manifiesto o registro actualizado.
- [ ] Token no expuesto; si era temporal, revocado en EmDash → Settings → API Tokens.
- [ ] Reporte breve a la persona: qué se hizo, foto elegida, peso, estado y cualquier pendiente.

## 11. Errores comunes

| Problema | Causa | Cómo actuar |
|---|---|---|
| Imagen rota del antiguo WordPress | URL `/wp-content/uploads/...` que ya no existe | Reemplazar por una foto nueva, subirla a EmDash y actualizar `featured_image`. |
| URL responde 200 pero no es imagen | Devuelve HTML de error | Validar `content-type` de imagen y tamaño mínimo; volver a subir a EmDash. |
| Un post aprobado cambió sin querer | El lote incluía un slug ya aprobado | Congelar y excluir aprobados; tener copia para restaurar. |
| Unsplash bloquea la búsqueda automatizada | Bloqueo de acceso automatizado | Buscar con Yahoo Images + prefijo `unsplash` con `curl_cffi`; o revisar manualmente. |
| Foto de Unsplash+ o licencia dudosa | Se coló una foto de pago o sin verificar | Descartarla; usar solo licencia gratuita para uso comercial verificada. |
| `content_update` rechazado | Falta `_rev` o el post está bloqueado | Enviar el `_rev` de `content_get`; reintentar con espera si es `[ENTRY_LOCKED]`. |
| Dos posts con la misma foto | Se reutilizó una candidata | Controlar `photo-id` únicos antes de procesar. |
| Caras o manos cortadas | Sujeto cerca de los bordes o foto vertical | Revisar 16:9 y 4:3; elegir otra foto o ajustar el sesgo vertical. |
| Archivo > 135 KB | Foto con mucho detalle | Bajar calidad con la escalera; si no alcanza, cambiar de foto o documentar la excepción. |
| El HTML muestra el título como `alt` | Plantilla actual usa el título del post | Es comportamiento de la plantilla; el `alt` del medio sigue siendo el dato correcto. |
| Solo se ven 100 posts en `/posts` | Límite de la consulta del listado | Auditar con `content_list` paginado. |
| Token expuesto | Se escribió en un script | Leer de `EMDASH_TOKEN`, limpiar el archivo y revocar el token. |

## 12. Seguridad y buenas prácticas

- El token de EmDash es personal y da acceso de edición al sitio publicado. **Nunca** debe quedar en el repositorio, capturas, documentos, commits ni logs. Revócalo en **EmDash → Settings → API Tokens** si fue temporal.
- No borres medios sin verificar antes que ningún otro post los usa.
- No toques contenido, SEO ni taxonomías que no formen parte del encargo.
- No publiques si te pidieron borrador; si el post ya estaba publicado y el pedido es reemplazar su imagen, publica el cambio y dilo.
- Para temas sensibles, elige escenas sobrias y evita personas identificables en contextos que sugieran respaldo a JurisDATA.
- La imagen debe corresponder al contenido del post; no uses una foto llamativa que prometa algo que el texto no trata.
- Las fuentes del sitio (Josefin Sans, Poppins, JetBrains Mono) son parte de la plantilla web: no se incrustan en las fotos.
- Si en el futuro se piden piezas diseñadas con texto, trátalas como una especificación distinta (tipografía, tamaños, paleta y contraste) y no las mezcles con este flujo fotográfico.
