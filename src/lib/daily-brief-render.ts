/**
 * Server-side enhancement of the pre-built daily-brief artifact HTML.
 *
 * The static artifact (built by `daily-brief/build.py`) is self-contained and
 * carries a static 3-day archive nav. At request time the private Astro route
 * rewrites that nav with the live rolling window, stamps the served date on
 * `<body>`, and injects the highlight-capture UI (styles + inline JS).
 *
 * The transform is string-based and idempotent: it never touches the
 * carousel script and can be applied to both freshly built and legacy
 * artifacts (even when the archive `<nav>` is missing).
 */
import { addDays, formatDateShortEs, relativeDayLabelEs, rollingBriefWindow } from "./newsletter/dates";

export interface RenderDailyBriefOptions {
	/** Date of the artifact being served (YYYY-MM-DD). */
	briefDate: string;
	/** All dates that have a bundled artifact (YYYY-MM-DD). */
	availableDates: readonly string[];
	/** Injectable clock for tests; defaults to now. */
	now?: Date;
}

const STYLE_ID = "jd-brief-ui-style";
const SCRIPT_ID = "jd-brief-ui-script";
const WINDOW_DAYS = 3;

const ARCHIVE_NAV_RE =
	/<nav\b(?=[^>]*\bclass\s*=\s*(?:"[^"]*\barchive\b[^"]*"|'[^']*\barchive\b[^']*'))[^>]*>[\s\S]*?<\/nav>/i;
const META_RE = /<div\b[^>]*\bclass\s*=\s*(?:"[^"]*\bmeta\b[^"]*"|'[^']*\bmeta\b[^']*')[^>]*>[\s\S]*?<\/div>/i;
const BODY_OPEN_RE = /<body\b[^>]*>/i;
const BODY_DATE_ATTR_RE = /data-brief-date\s*=\s*(?:"[^"]*"|'[^']*')/i;

function escapeHtml(value: string): string {
	return value
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");
}

function renderArchiveNav(options: {
	briefDate: string;
	windowDates: readonly string[];
	available: ReadonlySet<string>;
	now: Date;
}): string {
	const { briefDate, windowDates, available, now } = options;
	const previousDate = addDays(briefDate, -1);
	const nextDate = addDays(briefDate, 1);
	const hasPrevious = windowDates.includes(previousDate) && available.has(previousDate);
	const hasNext = windowDates.includes(nextDate) && available.has(nextDate);

	const slots = windowDates.map((date) => {
		const rel = escapeHtml(relativeDayLabelEs(date, now));
		const short = escapeHtml(formatDateShortEs(date));
		const label =
			`<span class="jd-nav-rel">${rel}</span> <span class="jd-nav-short">${short}</span>`;
		if (available.has(date)) {
			const current = date === briefDate ? ' aria-current="page"' : "";
			return `<a class="jd-nav-day" href="/daily-brief/${escapeHtml(date)}"${current}>${label}</a>`;
		}
		return (
			`<span class="jd-nav-day is-missing" aria-disabled="true">${label}` +
			` <span class="jd-nav-missing">Sin resumen</span></span>`
		);
	});

	const parts: string[] = [];
	if (hasPrevious) {
		parts.push(
			`<a class="jd-nav-arrow" href="/daily-brief/${escapeHtml(previousDate)}" aria-label="Día anterior" title="Día anterior">&#8249;</a>`,
		);
	}
	parts.push(...slots);
	if (hasNext) {
		parts.push(
			`<a class="jd-nav-arrow" href="/daily-brief/${escapeHtml(nextDate)}" aria-label="Día siguiente" title="Día siguiente">&#8250;</a>`,
		);
	}
	parts.push('<a class="jd-nav-newsletter" href="/daily-brief/newsletter">Boletín semanal</a>');

	return [
		'<nav class="archive jd-brief-nav" aria-label="Resumen diario">',
		'\t<span class="archive-label">Últimos 3 días</span>',
		`\t${parts.join("\n\t")}`,
		"</nav>",
	].join("\n");
}

function replaceOrInjectArchiveNav(html: string, navHtml: string): string {
	if (ARCHIVE_NAV_RE.test(html)) {
		return html.replace(ARCHIVE_NAV_RE, navHtml);
	}
	const metaMatch = META_RE.exec(html);
	if (metaMatch) {
		const end = metaMatch.index + metaMatch[0].length;
		return `${html.slice(0, end)}\n\t\t\t${navHtml}${html.slice(end)}`;
	}
	const headerClose = /<\/header\s*>/i.exec(html);
	if (headerClose) {
		return `${html.slice(0, headerClose.index)}\t\t\t${navHtml}\n\t\t${html.slice(headerClose.index)}`;
	}
	const bodyOpen = BODY_OPEN_RE.exec(html);
	if (bodyOpen) {
		const end = bodyOpen.index + bodyOpen[0].length;
		return `${html.slice(0, end)}\n\t${navHtml}${html.slice(end)}`;
	}
	return html;
}

function injectBodyDate(html: string, briefDate: string): string {
	const bodyMatch = BODY_OPEN_RE.exec(html);
	if (!bodyMatch) return html;
	let tag = bodyMatch[0];
	const attr = `data-brief-date="${escapeHtml(briefDate)}"`;
	if (BODY_DATE_ATTR_RE.test(tag)) {
		tag = tag.replace(BODY_DATE_ATTR_RE, attr);
	} else {
		tag = tag.replace(/>$/, ` ${attr}>`);
	}
	return html.slice(0, bodyMatch.index) + tag + html.slice(bodyMatch.index + bodyMatch[0].length);
}

function injectBeforeTag(html: string, closingTag: string, snippet: string, marker: string): string {
	if (html.includes(marker)) return html;
	const match = new RegExp(`</${closingTag}\\s*>`, "i").exec(html);
	if (match) {
		return html.slice(0, match.index) + snippet + html.slice(match.index);
	}
	return html + snippet;
}

const BRIEF_UI_STYLE = `<style id="${STYLE_ID}">
	.jd-brief-nav { gap: 8px; }
	.jd-brief-nav .jd-nav-day {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 4px 10px;
		border: 1px solid var(--border-soft, #2a2850);
		border-radius: 8px;
		color: var(--lilac, #baaee9);
		font-family: var(--font-mono, ui-monospace, monospace);
		font-size: 12px;
		text-decoration: none;
	}
	.jd-brief-nav a.jd-nav-day:hover { border-color: var(--lilac, #baaee9); color: #fff; }
	.jd-brief-nav a.jd-nav-day[aria-current="page"] {
		border-color: var(--teal, #34dca2);
		color: var(--teal, #34dca2);
		background: rgba(52, 220, 162, 0.1);
	}
	.jd-brief-nav .jd-nav-day.is-missing {
		border-style: dashed;
		color: var(--muted, #b9b5d8);
		opacity: 0.78;
		cursor: default;
	}
	.jd-brief-nav .jd-nav-rel { font-weight: 600; font-size: 10.5px; letter-spacing: 0.06em; text-transform: uppercase; }
	.jd-brief-nav .jd-nav-short { opacity: 0.9; }
	.jd-brief-nav .jd-nav-missing { font-size: 10.5px; color: var(--muted, #b9b5d8); }
	.jd-brief-nav a.jd-nav-arrow { padding: 3px 9px; font-size: 15px; line-height: 1; }
	.jd-brief-nav a.jd-nav-newsletter { margin-left: auto; border-color: rgba(52, 220, 162, 0.45); color: var(--teal, #34dca2); }
	.jd-hl-panel {
		margin: 0;
		padding: 16px 18px;
		border: 1px solid var(--border, #35325f);
		border-radius: var(--radius, 14px);
		background: linear-gradient(180deg, rgba(35, 33, 79, 0.82), rgba(16, 15, 36, 0.92));
		font-family: var(--font-body, system-ui, sans-serif);
		color: var(--text, #f1f2f4);
	}
	.jd-hl-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 8px; }
	.jd-hl-panel h2 { margin: 0; font-family: var(--font-head, sans-serif); font-size: 20px; line-height: 1.15; color: #fff; }
	.jd-hl-count { font-family: var(--font-mono, ui-monospace, monospace); font-size: 11px; color: var(--muted, #b9b5d8); }
	.jd-hl-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
	.jd-hl-item {
		display: flex;
		flex-direction: column;
		gap: 5px;
		padding: 10px 12px;
		border: 1px solid var(--border-soft, #2a2850);
		border-radius: 9px;
		background: rgba(18, 17, 38, 0.65);
	}
	.jd-hl-text { margin: 0; font-size: 13.5px; color: #e9e7f7; }
	.jd-hl-meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
		font-family: var(--font-mono, ui-monospace, monospace);
		font-size: 11px;
		color: var(--muted, #b9b5d8);
	}
	.jd-hl-meta a { color: var(--teal, #34dca2); }
	.jd-hl-badge {
		padding: 2px 7px;
		border: 1px solid rgba(52, 220, 162, 0.45);
		border-radius: 999px;
		background: rgba(52, 220, 162, 0.08);
		color: var(--teal, #34dca2);
		font-size: 10.5px;
	}
	.jd-hl-delete {
		margin-left: auto;
		padding: 3px 9px;
		border: 1px solid var(--border, #35325f);
		border-radius: 7px;
		background: transparent;
		color: var(--lilac, #baaee9);
		font: inherit;
		font-size: 11px;
		cursor: pointer;
	}
	.jd-hl-delete:hover:not(:disabled) { border-color: #ff8f8f; color: #ffb3b3; }
	.jd-hl-delete:disabled { opacity: 0.5; cursor: default; }
	.jd-hl-delete:focus-visible { outline: 2px solid var(--teal, #34dca2); outline-offset: 2px; }
	.jd-hl-empty { margin: 4px 0 0; font-size: 13px; color: var(--muted, #b9b5d8); }
	mark.jd-hl {
		padding: 0 1px;
		border-bottom: 2px solid var(--teal, #34dca2);
		border-radius: 2px;
		background: rgba(52, 220, 162, 0.25);
		color: #fff;
	}
	.jd-hl-button {
		position: fixed;
		z-index: 9999;
		padding: 8px 13px;
		border: 1px solid var(--teal, #34dca2);
		border-radius: 999px;
		background: #141230;
		color: #fff;
		font-family: var(--font-body, system-ui, sans-serif);
		font-size: 13px;
		font-weight: 500;
		box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
		cursor: pointer;
	}
	.jd-hl-button:hover { background: #1f1c47; }
	.jd-hl-button:focus-visible { outline: 2px solid var(--teal, #34dca2); outline-offset: 2px; }
	.jd-hl-button[hidden] { display: none; }
	.jd-hl-toast {
		position: fixed;
		left: 50%;
		bottom: 20px;
		transform: translateX(-50%);
		z-index: 10000;
		max-width: min(92vw, 520px);
		padding: 10px 14px;
		border: 1px solid var(--border, #35325f);
		border-radius: 10px;
		background: #171533;
		color: #f1f2f4;
		font-family: var(--font-body, system-ui, sans-serif);
		font-size: 13px;
		box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
	}
	.jd-hl-toast.is-error { border-color: #b45454; color: #ffd6d6; }
	.jd-hl-toast[hidden] { display: none; }
	@media (max-width: 640px) {
		.meta .badge { white-space: normal; }
		.section-head { flex-wrap: wrap; }
	}
	@media print {
		.jd-hl-panel, .jd-hl-button, .jd-hl-toast { display: none !important; }
	}
</style>`;

const BRIEF_UI_SCRIPT = `<script id="${SCRIPT_ID}">
(function () {
	"use strict";

	var body = document.body;
	if (!body) return;
	var briefDate = body.getAttribute("data-brief-date") || "";
	if (!briefDate) return;

	// ---- "Resaltados de este resumen" panel --------------------------------
	var panel = document.getElementById("jd-highlight-panel");
	if (!panel) {
		panel = document.createElement("section");
		panel.id = "jd-highlight-panel";
		panel.className = "jd-hl-panel";
		panel.setAttribute("aria-labelledby", "jd-hl-title");
		var main = document.querySelector("main.wrap") || document.querySelector("main");
		if (main) main.insertBefore(panel, main.firstChild);
		else body.insertBefore(panel, body.firstChild);
	}
	panel.textContent = "";

	var head = document.createElement("div");
	head.className = "jd-hl-head";
	var title = document.createElement("h2");
	title.id = "jd-hl-title";
	title.textContent = "Resaltados de este resumen";
	var count = document.createElement("span");
	count.className = "jd-hl-count";
	count.textContent = "";
	head.appendChild(title);
	head.appendChild(count);

	var statusLine = document.createElement("p");
	statusLine.className = "jd-hl-empty";
	statusLine.setAttribute("role", "status");
	statusLine.setAttribute("aria-live", "polite");
	statusLine.textContent = "Cargando resaltados…";

	var list = document.createElement("ul");
	list.className = "jd-hl-list";

	panel.appendChild(head);
	panel.appendChild(statusLine);
	panel.appendChild(list);

	// ---- Toast (aria-live) -------------------------------------------------
	var toast = document.createElement("div");
	toast.className = "jd-hl-toast";
	toast.setAttribute("role", "status");
	toast.setAttribute("aria-live", "polite");
	toast.hidden = true;
	body.appendChild(toast);
	var toastTimer = null;

	function showToast(message, isError) {
		toast.textContent = message;
		toast.className = "jd-hl-toast" + (isError ? " is-error" : "");
		toast.hidden = false;
		if (toastTimer) window.clearTimeout(toastTimer);
		toastTimer = window.setTimeout(function () {
			toast.hidden = true;
		}, isError ? 6000 : 4000);
	}

	// ---- Floating highlight button ----------------------------------------
	var button = document.createElement("button");
	button.type = "button";
	button.id = "jd-highlight-button";
	button.className = "jd-hl-button";
	button.textContent = "Resaltar para boletín";
	button.setAttribute("aria-label", "Resaltar para boletín");
	button.hidden = true;
	body.appendChild(button);

	var pending = null;
	var saving = false;
	var highlights = [];
	var requestSeq = 0;

	var FORBIDDEN_SELECTOR =
		"a, button, input, textarea, select, option, label, script, style, " +
		".controls, .dots, .card-foot, .jd-hl-panel, .jd-hl-toast, .jd-hl-button";

	function elementOf(node) {
		if (!node) return null;
		if (node.nodeType === 1) return node;
		return node.parentElement || null;
	}

	function isForbiddenNode(node) {
		var el = elementOf(node);
		if (!el || !el.closest) return true;
		return Boolean(el.closest(FORBIDDEN_SELECTOR));
	}

	function cardForRange(range) {
		var startEl = elementOf(range.startContainer);
		if (!startEl || !startEl.closest) return null;
		var card = startEl.closest(".card");
		if (!card) return null;
		if (!card.contains(range.commonAncestorContainer)) return null;
		var endEl = elementOf(range.endContainer);
		if (!endEl || !card.contains(endEl)) return null;
		return card;
	}

	function getValidSelection() {
		if (!window.getSelection) return null;
		var selection = window.getSelection();
		if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return null;
		var text = String(selection.toString() || "").trim();
		if (!text) return null;
		var range = selection.getRangeAt(0);
		var card = cardForRange(range);
		if (!card) return null;
		if (isForbiddenNode(range.startContainer) || isForbiddenNode(range.endContainer)) return null;
		var link = card.querySelector(".card-foot a[href]");
		if (!link) return null;
		var url = link.getAttribute("href");
		if (!url) return null;
		return { text: text, url: url, card: card, range: range };
	}

	function hideButton() {
		button.hidden = true;
		pending = null;
	}

	function positionButton(range) {
		button.hidden = false;
		var rect = range.getBoundingClientRect();
		if ((!rect || (rect.width === 0 && rect.height === 0)) && range.getClientRects && range.getClientRects().length) {
			rect = range.getClientRects()[0];
		}
		var btnRect = button.getBoundingClientRect();
		var left = rect.left + rect.width / 2 - btnRect.width / 2;
		left = Math.max(8, Math.min(left, window.innerWidth - btnRect.width - 8));
		var top = rect.top - btnRect.height - 10;
		if (top < 8) top = rect.bottom + 10;
		button.style.left = left + "px";
		button.style.top = top + "px";
	}

	function checkSelection(event) {
		if (event && event.target && button.contains(event.target)) return;
		var valid = getValidSelection();
		if (!valid) {
			hideButton();
			return;
		}
		pending = { briefDate: briefDate, url: valid.url, highlightedText: valid.text };
		positionButton(valid.range);
	}

	document.addEventListener("mouseup", function (event) {
		checkSelection(event);
	});
	document.addEventListener(
		"touchend",
		function (event) {
			if (event.target && button.contains(event.target)) return;
			window.setTimeout(function () {
				checkSelection(null);
			}, 60);
		},
		{ passive: true },
	);
	document.addEventListener("keyup", function (event) {
		if (!event.key) return;
		if (event.key.indexOf("Arrow") === 0 || event.key === "Shift") checkSelection(null);
	});
	window.addEventListener(
		"scroll",
		function () {
			hideButton();
		},
		{ passive: true, capture: true },
	);
	document.addEventListener("click", function (event) {
		if (!button.contains(event.target)) hideButton();
	});
	document.addEventListener("keydown", function (event) {
		if (event.key === "Escape") hideButton();
	});
	button.addEventListener("mousedown", function (event) {
		event.preventDefault();
	});

	function clearSelection() {
		try {
			if (window.getSelection) window.getSelection().removeAllRanges();
		} catch (error) {
			/* ignore */
		}
	}

	function readJson(response) {
		if (!response || typeof response.json !== "function") return Promise.resolve({});
		return response.json().then(
			function (data) {
				return data || {};
			},
			function () {
				return {};
			},
		);
	}

	function errorMessage(data, fallback) {
		if (data && typeof data.error === "string" && data.error.trim()) return data.error.trim();
		return fallback;
	}

	// ---- API calls ---------------------------------------------------------
	function saveHighlight(payload) {
		if (saving) return;
		saving = true;
		button.disabled = true;
		showToast("Guardando resaltado…", false);
		fetch("/api/newsletter/highlights", {
			method: "POST",
			credentials: "same-origin",
			headers: { "Content-Type": "application/json", Accept: "application/json" },
			body: JSON.stringify({
				briefDate: payload.briefDate,
				url: payload.url,
				highlightedText: payload.highlightedText,
			}),
		})
			.then(function (response) {
				return readJson(response).then(function (data) {
					return { response: response, data: data };
				});
			})
			.then(function (result) {
				saving = false;
				button.disabled = false;
				if (result.response.ok && result.data && result.data.ok) {
					showToast(
						result.data.created === false ? "Ese resaltado ya estaba guardado." : "Resaltado guardado.",
						false,
					);
					clearSelection();
					loadHighlights();
				} else {
					showToast(errorMessage(result.data, "No se pudo guardar el resaltado."), true);
				}
			})
			.catch(function () {
				saving = false;
				button.disabled = false;
				showToast("No se pudo guardar el resaltado. Revisa tu conexión.", true);
			});
	}

	button.addEventListener("click", function (event) {
		event.preventDefault();
		event.stopPropagation();
		if (!pending || saving) return;
		var payload = pending;
		hideButton();
		saveHighlight(payload);
	});

	function deleteHighlight(id, deleteButton) {
		if (!id || deleteButton.disabled) return;
		deleteButton.disabled = true;
		fetch("/api/newsletter/highlights?id=" + encodeURIComponent(id), {
			method: "DELETE",
			credentials: "same-origin",
			headers: { Accept: "application/json" },
		})
			.then(function (response) {
				return readJson(response).then(function (data) {
					return { response: response, data: data };
				});
			})
			.then(function (result) {
				if (result.response.ok && result.data && result.data.ok) {
					showToast("Resaltado eliminado.", false);
				} else {
					deleteButton.disabled = false;
					showToast(errorMessage(result.data, "No se pudo eliminar el resaltado."), true);
				}
				loadHighlights();
			})
			.catch(function () {
				deleteButton.disabled = false;
				showToast("No se pudo eliminar el resaltado. Revisa tu conexión.", true);
			});
	}

	// ---- Panel rendering ---------------------------------------------------
	function renderPanel() {
		list.textContent = "";
		count.textContent = highlights.length === 1 ? "1 resaltado" : highlights.length + " resaltados";
		if (!highlights.length) {
			statusLine.hidden = false;
			statusLine.textContent = "Aún no hay resaltados en este resumen. Selecciona texto de una noticia para resaltarlo.";
			return;
		}
		statusLine.hidden = true;
		statusLine.textContent = "";

		highlights.forEach(function (highlight) {
			var item = document.createElement("li");
			item.className = "jd-hl-item";

			var quote = document.createElement("p");
			quote.className = "jd-hl-text";
			quote.textContent = typeof highlight.highlightedText === "string" ? highlight.highlightedText : "";
			item.appendChild(quote);

			var meta = document.createElement("div");
			meta.className = "jd-hl-meta";

			var sourceUrl = "";
			if (
				typeof highlight.url === "string" &&
				(highlight.url.indexOf("http://") === 0 || highlight.url.indexOf("https://") === 0)
			) {
				sourceUrl = highlight.url;
			}
			var link = document.createElement(sourceUrl ? "a" : "span");
			if (sourceUrl) {
				link.href = sourceUrl;
				link.target = "_blank";
				link.rel = "noopener noreferrer";
			}
			link.textContent = highlight.source || highlight.newsTitle || "Ver fuente";
			if (highlight.newsTitle) link.title = highlight.newsTitle;
			meta.appendChild(link);

			if (highlight.sectionLabel) {
				var section = document.createElement("span");
				section.textContent = highlight.sectionLabel;
				meta.appendChild(section);
			}

			if (highlight.newsletterId) {
				var badge = document.createElement("span");
				badge.className = "jd-hl-badge";
				badge.textContent = "En boletín";
				meta.appendChild(badge);
			} else {
				var deleteButton = document.createElement("button");
				deleteButton.type = "button";
				deleteButton.className = "jd-hl-delete";
				deleteButton.textContent = "Eliminar";
				deleteButton.setAttribute("aria-label", "Eliminar resaltado");
				deleteButton.addEventListener("click", function () {
					deleteHighlight(highlight.id, deleteButton);
				});
				meta.appendChild(deleteButton);
			}

			item.appendChild(meta);
			list.appendChild(item);
		});
	}

	function showPanelMessage(message) {
		list.textContent = "";
		count.textContent = "";
		statusLine.hidden = false;
		statusLine.textContent = message;
	}

	function loadHighlights() {
		var seq = ++requestSeq;
		fetch("/api/newsletter/highlights?briefDate=" + encodeURIComponent(briefDate), {
			method: "GET",
			credentials: "same-origin",
			headers: { Accept: "application/json" },
		})
			.then(function (response) {
				return readJson(response).then(function (data) {
					return { response: response, data: data };
				});
			})
			.then(function (result) {
				if (seq !== requestSeq) return;
				if (!result.response.ok || !result.data || !result.data.ok) {
					highlights = [];
					clearMarks();
					var loadError = errorMessage(result.data, "No se pudieron cargar los resaltados.");
					showPanelMessage(loadError);
					showToast(loadError, true);
					return;
				}
				highlights = Array.isArray(result.data.highlights) ? result.data.highlights : [];
				renderPanel();
				renderMarks();
			})
			.catch(function () {
				if (seq !== requestSeq) return;
				highlights = [];
				clearMarks();
				showPanelMessage("No se pudieron cargar los resaltados. Revisa tu conexión.");
				showToast("No se pudieron cargar los resaltados. Revisa tu conexión.", true);
			});
	}

	// ---- Highlight marks (safe text-node walking) --------------------------
	function clearMarks() {
		var marks = document.querySelectorAll("mark.jd-hl");
		Array.prototype.forEach.call(marks, function (mark) {
			var parent = mark.parentNode;
			if (!parent) return;
			parent.replaceChild(document.createTextNode(mark.textContent || ""), mark);
			parent.normalize();
		});
	}

	function escapeRegExp(value) {
		return value.replace(/[.*+?^{}$()|[\\]\\\\]/g, "\\\\$&");
	}

	function buildPattern(text) {
		var pieces = String(text || "")
			.trim()
			.split(/\\s+/)
			.filter(Boolean);
		if (!pieces.length) return null;
		return new RegExp(pieces.map(escapeRegExp).join("\\\\s+"), "gi");
	}

	function markTextNode(node, patterns) {
		var text = node.nodeValue || "";
		if (!text || !text.trim()) return;
		var ranges = [];
		patterns.forEach(function (pattern) {
			pattern.lastIndex = 0;
			var match;
			while ((match = pattern.exec(text)) !== null) {
				if (!match[0]) {
					pattern.lastIndex += 1;
					continue;
				}
				ranges.push({ start: match.index, end: match.index + match[0].length });
			}
		});
		if (!ranges.length) return;
		ranges.sort(function (a, b) {
			return a.start - b.start || b.end - a.end;
		});
		var merged = [];
		ranges.forEach(function (range) {
			var last = merged[merged.length - 1];
			if (last && range.start < last.end) {
				if (range.end > last.end) last.end = range.end;
			} else {
				merged.push({ start: range.start, end: range.end });
			}
		});
		var fragment = document.createDocumentFragment();
		var cursor = 0;
		merged.forEach(function (range) {
			if (range.start > cursor) fragment.appendChild(document.createTextNode(text.slice(cursor, range.start)));
			var mark = document.createElement("mark");
			mark.className = "jd-hl";
			mark.textContent = text.slice(range.start, range.end);
			fragment.appendChild(mark);
			cursor = range.end;
		});
		if (cursor < text.length) fragment.appendChild(document.createTextNode(text.slice(cursor)));
		if (node.parentNode) node.parentNode.replaceChild(fragment, node);
	}

	function renderMarks() {
		clearMarks();
		var patternsByUrl = {};
		highlights.forEach(function (highlight) {
			if (!highlight || typeof highlight.url !== "string" || typeof highlight.highlightedText !== "string") return;
			var pattern = buildPattern(highlight.highlightedText);
			if (!pattern) return;
			if (!patternsByUrl[highlight.url]) patternsByUrl[highlight.url] = [];
			var exists = patternsByUrl[highlight.url].some(function (existing) {
				return existing.source === pattern.source && existing.flags === pattern.flags;
			});
			if (!exists) patternsByUrl[highlight.url].push(pattern);
		});

		var cards = document.querySelectorAll(".card");
		Array.prototype.forEach.call(cards, function (card) {
			var link = card.querySelector(".card-foot a[href]");
			if (!link) return;
			var url = link.getAttribute("href");
			var patterns = patternsByUrl[url];
			if (!patterns || !patterns.length) return;
			var walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT, {
				acceptNode: function (node) {
					var parent = node.parentElement;
					if (!parent || !parent.closest) return NodeFilter.FILTER_REJECT;
					if (
						parent.closest(
							"mark, a, button, script, style, textarea, select, .card-foot, .card-top, .tags, .jd-hl-panel, .controls, .dots, nav",
						)
					) {
						return NodeFilter.FILTER_REJECT;
					}
					if (!parent.closest("h3, p")) return NodeFilter.FILTER_REJECT;
					return node.nodeValue && node.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
				},
			});
			var nodes = [];
			var current;
			while ((current = walker.nextNode())) nodes.push(current);
			nodes.forEach(function (node) {
				markTextNode(node, patterns);
			});
		});
	}

	loadHighlights();
})();
</script>`;

/** Apply the live 3-day nav, body date and highlight-capture UI to an artifact. */
export function renderDailyBriefHtml(html: string, options: RenderDailyBriefOptions): string {
	const now = options.now ?? new Date();
	const available = new Set(options.availableDates);
	const windowDates = rollingBriefWindow(now, WINDOW_DAYS);
	const navHtml = renderArchiveNav({
		briefDate: options.briefDate,
		windowDates,
		available,
		now,
	});
	let result = replaceOrInjectArchiveNav(html, navHtml);
	result = injectBodyDate(result, options.briefDate);
	result = injectBeforeTag(result, "head", BRIEF_UI_STYLE, STYLE_ID);
	result = injectBeforeTag(result, "body", BRIEF_UI_SCRIPT, SCRIPT_ID);
	return result;
}
