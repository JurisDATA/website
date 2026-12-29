# EmDash MCP, optimización y lotes

Referencia de apoyo para `Skills/imagenes-editoriales-jurisdata/SKILL.md`. Léela antes de ejecutar el flujo con código o de procesar varios posts.

## 1. Optimización con Pillow

```python
from PIL import Image, ImageOps
import io

def optimizar(src_bytes: bytes, max_kb: int = 135):
    im = Image.open(io.BytesIO(src_bytes)).convert("RGB")
    im = ImageOps.fit(im, (1200, 675), method=Image.LANCZOS, centering=(0.5, 0.5))
    for q in (82, 79, 76, 73, 70, 67, 64):
        buf = io.BytesIO()
        im.save(buf, "WEBP", quality=q, method=6)
        data = buf.getvalue()
        if len(data) <= max_kb * 1024:
            return data, q
    for q in (66, 62, 58, 54, 50, 46):  # escalera agresiva, objetivo 130 KB
        buf = io.BytesIO()
        im.save(buf, "WEBP", quality=q, method=6)
        data = buf.getvalue()
        if len(data) <= 130 * 1024:
            return data, q
    return data, q  # excepción documentada: > 135 KB incluso a calidad 46
```

Para una foto vertical o con caras/manos que conservar, usa `centering=(0.5, 0.42)` (o el valor que corresponda) y revisa el resultado antes de subir.

## 2. Cliente MCP

- **Endpoint:** `https://jurisdata.me/_emdash/api/mcp` (JSON-RPC 2.0 por POST).
- **Cabeceras:** `content-type: application/json`, `accept: application/json, text/event-stream`, `authorization: Bearer <EMDASH_TOKEN>`.
- La respuesta puede ser JSON o SSE (`data: ...`). El resultado de la herramienta suele venir en `content[0].text` como texto JSON; parsea ambos casos.

```python
import os, json, time
from curl_cffi import requests as cr

URL = "https://jurisdata.me/_emdash/api/mcp"
TOKEN = os.environ["EMDASH_TOKEN"]  # nunca lo escribas en el código
H = {"content-type": "application/json",
     "accept": "application/json, text/event-stream",
     "authorization": "Bearer " + TOKEN}
_s = cr.Session(impersonate="chrome")
_seq = 0

def call(name, args=None, tries=3):
    global _seq
    for k in range(tries):
        _seq += 1
        body = {"jsonrpc": "2.0", "id": _seq, "method": "tools/call",
                "params": {"name": name, "arguments": args or {}}}
        r = _s.post(URL, headers=H, data=json.dumps(body), timeout=90)
        t = r.text
        if "text/event-stream" in (r.headers.get("content-type") or "").lower():
            line = next((l for l in t.splitlines() if l.startswith("data:")), None)
            t = line[5:].strip() if line else t
        res = json.loads(t)["result"]
        txt = (res.get("content") or [{}])[0].get("text", "")
        if res.get("isError"):
            if "[ENTRY_LOCKED]" in txt:
                time.sleep(1.5 * (k + 1)); continue
            if any(x in txt for x in ("INSUFFICIENT_SCOPE", "NOT_FOUND", "VALIDATION")):
                return {"isError": True, "raw": txt[:500]}
            time.sleep(1.5 * (k + 1)); continue
        try:
            return json.loads(txt)
        except Exception:
            return {"raw": txt}
    return {"isError": True, "raw": "reintentos agotados"}
```

## 3. Payload de `featured_image`

```json
{
  "collection": "posts",
  "id": "<slug>",
  "data": {
    "featured_image": {
      "id": "<media-id>",
      "src": "/_emdash/api/media/file/<storageKey>",
      "alt": "<alt>",
      "width": 1200,
      "height": 675,
      "provider": "local",
      "meta": { "storageKey": "<storageKey>" }
    }
  },
  "_rev": "<_rev obtenido en content_get>"
}
```

`<storageKey>` ya incluye `.webp` (por ejemplo `01MA9W2AYJB8458FZG2VAB7ZFR.webp`). Usa `item.url` si viene en la respuesta de `media_upload`; si no, forma la ruta `/_emdash/api/media/file/<storageKey>`.

## 4. Post nuevo y piezas tipo «Píldoras»

1. Comprueba que el slug no exista con `content_get`; si existe, no dupliques.
2. Si necesita una categoría nueva, búscala con `taxonomy_list_terms` (`taxonomy: "category"`, `limit: 100`); si no está, créala con `taxonomy_create_term` (`taxonomy`, `slug`, `label`, `description`).
3. Sube la imagen con `media_upload` y arma el objeto `featured_image` como en la sección 3.
4. Crea la entrada con `content_create`:

```json
{
  "collection": "posts",
  "slug": "<slug>",
  "status": "published",
  "publishedAt": "<ISO UTC, p. ej. 2026-12-20T15:00:00Z>",
  "data": {
    "title": "<título>",
    "featured_image": { "...": "objeto de la sección 3" },
    "excerpt": "<extracto>",
    "content": "<Markdown; EmDash lo convierte a Portable Text>"
  },
  "taxonomies": { "category": ["<slug-categoria>"] },
  "seo": { "title": "<seo title>", "description": "<meta description>" }
}
```

5. Si es una entrada destacada del home (como «Píldoras de actualidad»), publícala con la fecha actual: la sección Intelligence del home muestra los posts publicados más recientes y la nueva quedará arriba sin tocar código ni despublicar las anteriores. Avisa a la persona de que la entrada anterior solo baja de posición.
6. Verifica en CMS, URL del medio, página del post, categoría y home.

## 5. Lotes grandes

1. **Lista exacta:** obtén los posts con `content_list` paginando con `limit: 100` y `cursor` hasta agotar `nextCursor`. No uses el listado `/posts` para auditoría completa: la página limita a 100 entradas.
2. **Excluye lo aprobado:** saca del lote los posts con imagen ya aprobada (por ejemplo, los destacados del home). Guarda una copia del estado previo de `featured_image` para poder restaurar.
3. **Clasifica por tema:** agrupa cada post por tema (palabras clave en slug/título y ajustes manuales). Los temas son internos para buscar; no son categorías públicas. Reutiliza consultas de temas parecidos como inspiración, pero cada post puede necesitar consultas propias.
4. **Asigna y valida:** crea un `assignments` con `slug`, `topic`, `photo` (photo-id), `alt` y `queries`. Comprueba que no haya `photo-id` repetidos y que cada post tenga una foto adecuada.
5. **Descarga y optimiza** en paralelo (por ejemplo 8 hilos) a `final_webp/{slug}.webp`; valida formato, tamaño y peso. Registra calidad y bytes.
6. **Recomprime** los que superen 135 KB desde el original con la escalera agresiva.
7. **Sube y publica** con pocos hilos (por ejemplo 4), progreso atómico y verificación por post. Registra cada resultado.
8. **Verifica todo al final:** estado, campos de `featured_image`, URL de medios, `storageKey` únicas, `alt` no vacío, sin `/wp-content/` y home/listado correctos.
9. **Borra medios antiguos** solo si se pidió y tras comprobar que no están compartidos. Si existieron cargas erróneas, límpialas y regístralas.
10. **Manifiesto del lote:** guarda un JSON compacto (fuera de los scripts temporales) con `slug`, `postTitle`, `topic`, `queries`, `photoId`, `sourceUrl`, `license`, `author`, `downloadedAt`, `filename`, `sha256`, `bytes`, `quality`, `width`, `height`, `alt`, `mediaId`, `storageKey`, `publishedAt` y `verifiedAt`. No incluyas tokens.

Antes de procesar, excluye explícitamente cualquier slug con imagen aprobada; si el lote es grande, pide confirmación del alcance y de si se publica o se deja en borrador.
