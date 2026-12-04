import { esc } from "./util.js";
import { isNewer } from "./registry.js";

const CACHE = new Map();
const VERSION_RE = /(\d+\.\d+(?:\.\d+)?)/;

async function fetchText(path) {
  if (CACHE.has(path)) return CACHE.get(path);
  const url = foundry.utils?.getRoute ? foundry.utils.getRoute(path) : path;
  let text = null;
  try {
    const res = await fetch(url, { cache: "no-cache" });
    if (res.ok) text = await res.text();
  } catch { text = null; }
  CACHE.set(path, text);
  return text;
}

/** Divide o CHANGELOG.md em versões: [{ version, heading, body }]. */
export function parseChangelog(md) {
  const out = [];
  let cur = null;
  for (const line of String(md ?? "").split(/\r?\n/)) {
    const h = line.match(/^#{1,3}\s+(.*)$/);
    const v = h?.[1].match(VERSION_RE);
    if (h && v) {
      cur = { version: v[1], heading: h[1].replace(/[[\]]/g, "").trim(), lines: [] };
      out.push(cur);
    } else if (cur) cur.lines.push(line);
  }
  return out.map(x => ({ version: x.version, heading: x.heading, body: x.lines.join("\n").trim() }));
}

/** Markdown pequeno: listas, negrito, itálico, código, parágrafos e subtítulos. */
export function miniMarkdown(md) {
  const inline = (s) => esc(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>");
  const html = [];
  let list = false, para = [];
  const flushPara = () => { if (para.length) { html.push(`<p>${inline(para.join(" "))}</p>`); para = []; } };
  const closeList = () => { if (list) { html.push("</ul>"); list = false; } };
  for (const raw of String(md ?? "").split(/\r?\n/)) {
    const line = raw.trimEnd();
    const li = line.match(/^\s*[-*]\s+(.*)$/);
    const h = line.match(/^#{4,6}\s+(.*)$/);
    if (li) { flushPara(); if (!list) { html.push("<ul>"); list = true; } html.push(`<li>${inline(li[1])}</li>`); }
    else if (h) { flushPara(); closeList(); html.push(`<h4>${inline(h[1])}</h4>`); }
    else if (!line.trim()) { flushPara(); closeList(); }
    else if (list && /^\s{2,}/.test(raw)) html[html.length - 1] = html[html.length - 1].replace(/<\/li>$/, ` ${inline(line.trim())}</li>`);
    else { closeList(); para.push(line.trim()); }
  }
  flushPara(); closeList();
  return html.join("");
}

/**
 * Versões do changelog de um módulo.
 * since: só as mais novas que esta versão (para "o que mudou desde a última vez").
 */
export async function changesOf(e, { since = null, limit = 6 } = {}) {
  const md = await fetchText(e.changelog);
  if (md === null) return null;
  let list = parseChangelog(md);
  if (since) list = list.filter(x => isNewer(x.version, since));
  return list.slice(0, since ? 50 : limit);
}
