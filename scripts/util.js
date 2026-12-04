export const MODULE_ID = "atelie-hub";

/** Traduz uma chave (ou devolve o próprio texto, quando não é chave). */
export function t(key, data) {
  if (typeof key !== "string") return "";
  const i18n = game.i18n;
  if (!i18n?.has?.(key)) {
    if (!data) return key;
    return key.replace(/\{(\w+)\}/g, (m, k) => data[k] ?? m);
  }
  return data ? i18n.format(key, data) : i18n.localize(key);
}

export function setting(key) {
  try { return game.settings.get(MODULE_ID, key); } catch { return undefined; }
}

const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ESC[c]);

/** Cor hexadecimal -> "r, g, b" para usar em rgba(). */
export function rgb(hex) {
  const h = String(hex).replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map(c => c + c).join("") : h, 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}
