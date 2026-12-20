#!/usr/bin/env python3
"""Build the JurisDATA daily brief HTML + Markdown from a data-YYYY-MM-DD.json file.

Usage:
    python3 daily-brief/build.py daily-brief/data-2026-12-19.json 2026-12-19 daily-brief/archive --idioma es

The template (daily-brief/template.html) is never rewritten. Only the generated
files in the output directory are written.
"""
from __future__ import annotations

import argparse
import datetime as dt
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
TEMPLATE = ROOT / "template.html"

SECTION_ORDER = ["cyber", "reg", "ai", "models", "tips", "latam", "colombia"]
MAX_ITEMS = 5
MAX_TITLE = 70
MAX_BODY = 400  # "unos 350 caracteres" per paragraph, with a small tolerance

LABELS = {
    "es": {
        "page_title_fmt": "Resumen Diario — {date} — JurisDATA",
        "kicker": "JURISDATA // DAILY BRIEF",
        "heading": "Resumen Diario",
        "subtitle": "Las noticias de las últimas 24 horas en siete carruseles.",
        "date_label": "Fecha",
        "private_badge": "Acceso restringido · equipo de desarrollo",
        "count_label": "Elementos",
        "archive_label": "Últimos 3 días",
        "day_today": "Hoy",
        "day_yesterday": "Ayer",
        "day_before": "Anteayer",
        "no_brief_label": "Sin resumen",
        "weekly_label": "Boletín semanal",
        "prev_day_label": "Día anterior",
        "next_day_label": "Día siguiente",
        "prev_label": "Carrusel anterior",
        "next_label": "Carrusel siguiente",
        "slide_label": "Ir al elemento",
        "source_label": "Fuente",
        "where_label": "Dónde acceder",
        "tags_label": "Etiquetas",
        "date_text": "Publicado",
        "empty": "Sin elementos confirmados en las últimas 24 horas.",
        "footer_note": "Resumen diario interno de JurisDATA. Contenido parafraseado de fuentes públicas; verifica la fuente antes de citar.",
        "out_name": "Resumen Diario",
        "md_heading": "Resumen Diario",
        "sections": {
            "cyber": "Ciberseguridad",
            "reg": "Regulación Colombia/Latinoamérica",
            "ai": "Inteligencia artificial",
            "models": "Modelos nuevos",
            "tips": "Trucos de uso",
            "latam": "Latinoamérica",
            "colombia": "Colombia",
        },
    },
    "en": {
        "page_title_fmt": "Daily Briefing — {date} — JurisDATA",
        "kicker": "JURISDATA // DAILY BRIEF",
        "heading": "Daily Briefing",
        "subtitle": "The last 24 hours of news in seven carousels.",
        "date_label": "Date",
        "private_badge": "Restricted access · development team",
        "count_label": "Items",
        "archive_label": "Last 3 days",
        "day_today": "Today",
        "day_yesterday": "Yesterday",
        "day_before": "2 days ago",
        "no_brief_label": "No brief",
        "weekly_label": "Weekly newsletter",
        "prev_day_label": "Previous day",
        "next_day_label": "Next day",
        "prev_label": "Previous carousel",
        "next_label": "Next carousel",
        "slide_label": "Go to item",
        "source_label": "Source",
        "where_label": "How to access",
        "tags_label": "Tags",
        "date_text": "Published",
        "empty": "No confirmed items in the last 24 hours.",
        "footer_note": "JurisDATA internal daily briefing. Content paraphrased from public sources; check the source before citing.",
        "out_name": "Daily Briefing",
        "md_heading": "Daily Briefing",
        "sections": {
            "cyber": "Cybersecurity",
            "reg": "Colombia/Latin America Regulation",
            "ai": "Artificial Intelligence",
            "models": "New Models",
            "tips": "Usage Tips",
            "latam": "Latin America",
            "colombia": "Colombia",
        },
    },
}

ES_WEEKDAYS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]
ES_MONTHS = [
    "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
]
EN_WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
EN_MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
]


def human_date(d: dt.date, idioma: str) -> str:
    if idioma == "es":
        return f"{ES_WEEKDAYS[d.weekday()]}, {d.day} de {ES_MONTHS[d.month - 1]} de {d.year}"
    return f"{EN_WEEKDAYS[d.weekday()]}, {d.day} {EN_MONTHS[d.month - 1]} {d.year}"


def esc(value: object) -> str:
    return html.escape(str(value), quote=True)


def is_http_url(value: str) -> bool:
    return bool(re.match(r"^https?://\S+$", value))


def validate(data: dict, hoy: dt.date, idioma: str) -> list[str]:
    errors: list[str] = []
    loaded_idioma = data.get("idioma")
    if loaded_idioma is not None and loaded_idioma != idioma:
        errors.append(f"data idioma={loaded_idioma!r} does not match --idioma {idioma!r}")
    valid_dates = {hoy.isoformat(), (hoy - dt.timedelta(days=1)).isoformat()}
    seen_urls: dict[str, str] = {}
    for key in SECTION_ORDER:
        items = data.get(key, [])
        if not isinstance(items, list):
            errors.append(f"{key}: must be a list")
            continue
        if len(items) > MAX_ITEMS:
            errors.append(f"{key}: {len(items)} items (max {MAX_ITEMS})")
        for idx, item in enumerate(items, 1):
            where = f"{key}[{idx}]"
            if not isinstance(item, dict):
                errors.append(f"{where}: must be an object")
                continue
            title = item.get("title")
            if not isinstance(title, str) or not title.strip():
                errors.append(f"{where}: missing title")
            elif len(title) > MAX_TITLE:
                errors.append(f"{where}: title has {len(title)} chars (max {MAX_TITLE}): {title!r}")
            elif "\n" in title:
                errors.append(f"{where}: title must be one line")
            date = item.get("date")
            if date not in valid_dates:
                errors.append(f"{where}: date {date!r} is not hoy or ayer ({sorted(valid_dates)}): {title!r}")
            body = item.get("body")
            if not isinstance(body, list) or not (1 <= len(body) <= 2):
                errors.append(f"{where}: body must be 1 or 2 paragraphs: {title!r}")
            else:
                for p_idx, para in enumerate(body, 1):
                    if not isinstance(para, str) or not para.strip():
                        errors.append(f"{where}: body[{p_idx}] is empty")
                    elif len(para) > MAX_BODY:
                        errors.append(f"{where}: body[{p_idx}] has {len(para)} chars (max {MAX_BODY}): {title!r}")
            tags = item.get("tags")
            if not isinstance(tags, list) or not (3 <= len(tags) <= 5) or not all(isinstance(t, str) and t.strip() for t in tags):
                errors.append(f"{where}: tags must be 3-5 non-empty strings: {title!r}")
            source = item.get("source")
            if not isinstance(source, str) or not source.strip():
                errors.append(f"{where}: missing source")
            url = item.get("url")
            if not isinstance(url, str) or not is_http_url(url):
                errors.append(f"{where}: invalid url {url!r}")
            else:
                if url in seen_urls:
                    errors.append(f"{where}: duplicate url also in {seen_urls[url]}: {url}")
                seen_urls[url] = where
            if key == "models":
                if not isinstance(item.get("where"), str) or not item["where"].strip():
                    errors.append(f"{where}: models items need a non-empty 'where': {title!r}")
    return errors


def render_item(item: dict, n: int, labels: dict, key: str) -> str:
    date = esc(item["date"])
    paras = "\n".join(f"\t\t\t\t\t<p>{esc(p)}</p>" for p in item["body"])
    where_html = ""
    if key == "models":
        where_html = (
            "\n\t\t\t\t\t<p class=\"where\"><b>" + esc(labels["where_label"]) + ":</b> "
            + esc(item["where"]) + "</p>"
        )
    tags_html = "".join(f"<span class=\"tag\">#{esc(t)}</span>" for t in item["tags"])
    source = esc(item["source"])
    url = esc(item["url"])
    return f"""\t\t\t<article class="card">
\t\t\t\t<div class="card-top"><span class="n">{n:02d}</span><span>{date}</span></div>
\t\t\t\t<h3>{esc(item["title"])}</h3>
{paras}{where_html}
\t\t\t\t<div class="tags" aria-label="{esc(labels["tags_label"])}">{tags_html}</div>
\t\t\t\t<div class="card-foot">{esc(labels["source_label"])}: <a href="{url}" target="_blank" rel="noopener noreferrer">{source}</a></div>
\t\t\t</article>"""


def render_section(key: str, items: list, labels: dict, idx: int) -> str:
    label = labels["sections"][key]
    sec_id = f"seccion-{key}"
    count = f"{len(items)} {labels['count_label'].lower()}" if labels["count_label"] != "Items" else f"{len(items)} items"
    controls = (
        f'<div class="controls">'
        f'<button type="button" class="prev" aria-label="{esc(labels["prev_label"])}">&#8249;</button>'
        f'<button type="button" class="next" aria-label="{esc(labels["next_label"])}">&#8250;</button>'
        f'</div>'
    )
    if items:
        cards = "\n".join(render_item(it, n, labels, key) for n, it in enumerate(items, 1))
        body = f'\t\t\t<div class="dots"></div>\n\t\t\t<div class="track" tabindex="0">\n{cards}\n\t\t\t</div>'
    else:
        body = f'\t\t<p class="empty">{esc(labels["empty"])}</p>'
    return f"""\t<section class="section" data-section="{esc(key)}" aria-labelledby="{sec_id}">
\t\t<div class="section-head">
\t\t\t<div class="section-title">
\t\t\t\t<span class="sec-num">{idx:02d}</span>
\t\t\t\t<h2 id="{sec_id}">{esc(label)}</h2>
\t\t\t\t<span class="sec-count">{esc(count)}</span>
\t\t\t</div>
\t\t\t{controls}
\t\t</div>
{body}
\t</section>"""


BRIEF_WINDOW_DAYS = 3


def rolling_window(hoy: dt.date) -> list[dt.date]:
    """Rolling daily-brief window: hoy, ayer and anteayer (newest first)."""
    return [hoy - dt.timedelta(days=offset) for offset in range(BRIEF_WINDOW_DAYS)]


def archive_dates(out_dir: Path, hoy: dt.date) -> list[str]:
    window = {day.isoformat() for day in rolling_window(hoy)}
    dates = {hoy.isoformat()}
    if out_dir.is_dir():
        for path in out_dir.glob("*.html"):
            m = re.match(r"^(\d{4}-\d{2}-\d{2}) ", path.name)
            if m and m.group(1) in window:
                dates.add(m.group(1))
    return sorted(dates, reverse=True)


def short_date(day: dt.date, idioma: str) -> str:
    months = ES_MONTHS if idioma == "es" else EN_MONTHS
    return f"{day.day} {months[day.month - 1][:3]} {day.year}"


def relative_day_label(day: dt.date, hoy: dt.date, labels: dict) -> str:
    delta = (hoy - day).days
    if delta == 0:
        return labels["day_today"]
    if delta == 1:
        return labels["day_yesterday"]
    if delta == 2:
        return labels["day_before"]
    return day.isoformat()


def render_archive_links(dates: list[str], hoy: dt.date, idioma: str, labels: dict) -> str:
    available = set(dates)
    window = rolling_window(hoy)
    window_isos = {day.isoformat() for day in window}
    previous_day = (hoy - dt.timedelta(days=1)).isoformat()
    next_day = (hoy + dt.timedelta(days=1)).isoformat()
    parts = []
    if previous_day in available and previous_day in window_isos:
        parts.append(
            f'<a class="jd-nav-arrow" href="/daily-brief/{previous_day}" '
            f'aria-label="{esc(labels["prev_day_label"])}" title="{esc(labels["prev_day_label"])}">&#8249;</a>'
        )
    for day in window:
        iso = day.isoformat()
        content = (
            f'<span class="jd-nav-rel">{esc(relative_day_label(day, hoy, labels))}</span>'
            f' <span class="jd-nav-short">{esc(short_date(day, idioma))}</span>'
        )
        if iso in available:
            current = ' aria-current="page"' if iso == hoy.isoformat() else ""
            parts.append(f'<a class="jd-nav-day" href="/daily-brief/{iso}"{current}>{content}</a>')
        else:
            parts.append(
                f'<span class="jd-nav-day is-missing" aria-disabled="true">{content} '
                f'<span class="jd-nav-missing">{esc(labels["no_brief_label"])}</span></span>'
            )
    if next_day in available and next_day in window_isos:
        parts.append(
            f'<a class="jd-nav-arrow" href="/daily-brief/{next_day}" '
            f'aria-label="{esc(labels["next_day_label"])}" title="{esc(labels["next_day_label"])}">&#8250;</a>'
        )
    return "\n\t\t\t\t".join(parts)


def prune_archive(out_dir: Path, hoy: dt.date) -> list[Path]:
    """Remove generated archive files older than hoy - 2 days (keep data JSON)."""
    if not out_dir.is_dir():
        return []
    cutoff = hoy - dt.timedelta(days=BRIEF_WINDOW_DAYS - 1)
    removed: list[Path] = []
    for path in sorted(out_dir.iterdir()):
        if not path.is_file() or path.suffix.lower() not in {".html", ".md"}:
            continue
        match = re.match(r"^(\d{4}-\d{2}-\d{2}) ", path.name)
        if not match:
            continue
        try:
            file_date = dt.date.fromisoformat(match.group(1))
        except ValueError:
            continue
        if file_date < cutoff:
            path.unlink()
            removed.append(path)
    return removed


def build_html(data: dict, hoy: dt.date, idioma: str, out_dir: Path) -> str:
    labels = LABELS[idioma]
    template = TEMPLATE.read_text(encoding="utf-8")
    sections = []
    total = 0
    for idx, key in enumerate(SECTION_ORDER, 1):
        items = data.get(key, [])
        total += len(items)
        sections.append(render_section(key, items, labels, idx))
    tokens = {
        "{{LANG}}": idioma,
        "{{PAGE_TITLE}}": esc(labels["page_title_fmt"].format(date=hoy.isoformat())),
        "{{KICKER}}": esc(labels["kicker"]),
        "{{HEADING}}": esc(labels["heading"]),
        "{{SUBTITLE}}": esc(labels["subtitle"]),
        "{{DATE_LABEL}}": esc(labels["date_label"]),
        "{{DATE_HUMAN}}": esc(human_date(hoy, idioma)),
        "{{PRIVATE_BADGE}}": esc(labels["private_badge"]),
        "{{COUNT_LABEL}}": esc(labels["count_label"]),
        "{{TOTAL_ITEMS}}": str(total),
        "{{BRIEF_DATE}}": esc(hoy.isoformat()),
        "{{ARCHIVE_LABEL}}": esc(labels["archive_label"]),
        "{{ARCHIVE_LINKS}}": render_archive_links(archive_dates(out_dir, hoy), hoy, idioma, labels),
        "{{WEEKLY_LABEL}}": esc(labels["weekly_label"]),
        "{{SECTIONS}}": "\n".join(sections),
        "{{FOOTER_NOTE}}": esc(labels["footer_note"]),
        "{{PREV_LABEL}}": esc(labels["prev_label"]),
        "{{NEXT_LABEL}}": esc(labels["next_label"]),
        "{{SLIDE_LABEL}}": esc(labels["slide_label"]),
    }
    for token, value in tokens.items():
        template = template.replace(token, value)
    leftover = re.findall(r"\{\{[A-Z_]+\}\}", template)
    if leftover:
        raise ValueError(f"unreplaced template tokens: {sorted(set(leftover))}")
    return template


def build_markdown(data: dict, hoy: dt.date, idioma: str) -> str:
    labels = LABELS[idioma]
    lines = [f"# {labels['md_heading']} — {hoy.isoformat()}", "", f"> {labels['subtitle']}", ""]
    for idx, key in enumerate(SECTION_ORDER, 1):
        items = data.get(key, [])
        lines.append(f"## {idx}. {labels['sections'][key]} ({len(items)})")
        lines.append("")
        if not items:
            lines.extend([labels["empty"], ""])
            continue
        for item in items:
            lines.append(f"### {item['title']}")
            lines.append("")
            lines.append(f"- **{labels['date_text']}:** {item['date']}")
            lines.append(f"- **{labels['source_label']}:** [{item['source']}]({item['url']})")
            lines.append(f"- **{labels['tags_label']}:** " + ", ".join(f"`{t}`" for t in item["tags"]))
            if key == "models":
                lines.append(f"- **{labels['where_label']}:** {item['where']}")
            lines.append("")
            for para in item["body"]:
                lines.append(para)
                lines.append("")
    return "\n".join(lines).rstrip() + "\n"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Build JurisDATA daily brief HTML and Markdown.")
    parser.add_argument("data_file", help="Path to data-YYYY-MM-DD.json")
    parser.add_argument("hoy", help="Date of the brief in YYYY-MM-DD format (Europe/Berlin)")
    parser.add_argument("out_dir", help="Directory for the generated HTML and Markdown")
    parser.add_argument("--idioma", choices=["es", "en"], default="es")
    args = parser.parse_args(argv)

    try:
        hoy = dt.date.fromisoformat(args.hoy)
    except ValueError:
        print(f"error: HOY must be YYYY-MM-DD, got {args.hoy!r}", file=sys.stderr)
        return 2
    data_path = Path(args.data_file)
    if not data_path.is_file():
        print(f"error: data file not found: {data_path}", file=sys.stderr)
        return 2
    try:
        data = json.loads(data_path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        print(f"error: invalid JSON in {data_path}: {exc}", file=sys.stderr)
        return 2
    if not isinstance(data, dict):
        print("error: data must be a JSON object", file=sys.stderr)
        return 2
    errors = validate(data, hoy, args.idioma)
    if errors:
        print(f"error: {len(errors)} validation problem(s):", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        return 1

    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    labels = LABELS[args.idioma]
    stem = f"{args.hoy} {labels['out_name']}"
    html_text = build_html(data, hoy, args.idioma, out_dir)
    md_text = build_markdown(data, hoy, args.idioma)
    removed = prune_archive(out_dir, hoy)
    for path in removed:
        print(f"removed {path} (older than {BRIEF_WINDOW_DAYS}-day window)")
    html_path = out_dir / f"{stem}.html"
    md_path = out_dir / f"{stem}.md"
    html_path.write_text(html_text, encoding="utf-8")
    md_path.write_text(md_text, encoding="utf-8")
    counts = ", ".join(f"{key}={len(data.get(key, []))}" for key in SECTION_ORDER)
    print(f"OK {html_path} ({len(html_text)} bytes)")
    print(f"OK {md_path} ({len(md_text)} bytes)")
    print(f"items: {sum(len(data.get(k, [])) for k in SECTION_ORDER)} ({counts})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
