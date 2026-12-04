import { CATALOG } from "./catalog.js";
import { MODULE_ID, t, setting } from "./util.js";

/** Entradas registradas por outros módulos (api.register). */
const REGISTERED = new Map();

export function register(def) {
  if (!def?.id) { console.error(`${MODULE_ID} | register: falta o id`, def); return false; }
  const base = CATALOG.find(c => c.id === def.id) ?? {};
  REGISTERED.set(def.id, { ...base, ...def, actions: def.actions ?? base.actions ?? [], sheet: def.sheet ?? base.sheet ?? [], registered: true });
  Hooks.callAll(`${MODULE_ID}.changed`);
  return true;
}

export function unregister(id) {
  REGISTERED.delete(id);
  Hooks.callAll(`${MODULE_ID}.changed`);
}

function defs() {
  const out = new Map(CATALOG.map(c => [c.id, c]));
  for (const [id, d] of REGISTERED) out.set(id, d);
  return [...out.values()];
}

const roleOk = (a) => (a.gm ? game.user.isGM : a.player ? !game.user.isGM : true) && (a.visible?.() ?? true);

/** Tudo que a hub sabe de um módulo, pronto para mostrar. */
function build(def) {
  const mod = game.modules.get(def.id);
  const state = !mod ? "missing" : mod.active ? "active" : "inactive";
  const api = state === "active" ? (def.api?.() ?? mod.api ?? null) : null;
  const seen = setting("seen")?.[def.id] ?? null;
  const version = mod?.version ?? null;
  return {
    id: def.id,
    def,
    mod,
    api,
    state,
    title: mod?.title ?? (def.title ? t(def.title) : def.id),
    version,
    icon: def.icon ?? "fa-solid fa-puzzle-piece",
    color: def.color ?? "#8c7ae6",
    blurb: def.blurb ? t(def.blurb) : (mod?.description ?? ""),
    registered: !!def.registered,
    updated: !!(version && seen && seen !== version && isNewer(version, seen)),
    seen,
    actions: (def.actions ?? []).filter(roleOk).map(a => ({ ...a, key: `${def.id}.${a.id}`, labelText: t(a.label) })),
    sheet: (def.sheet ?? []).filter(roleOk),
    changelog: def.changelog ?? `modules/${def.id}/CHANGELOG.md`,
    readme: def.readme ?? `modules/${def.id}/README.md`
  };
}

export function entries({ all = false } = {}) {
  const hide = setting("hidden") ?? [];
  const showMissing = setting("showMissing");
  return defs().map(build).filter(e => {
    if (all) return true;
    if (hide.includes(e.id)) return false;
    if (e.state === "missing" && !showMissing) return false;
    return true;
  });
}

export const entry = (id) => { const d = defs().find(x => x.id === id); return d ? build(d) : null; };

/** Roda uma ação do catálogo com proteção: se o módulo mudou a API, avisa em vez de quebrar. */
export async function runAction(moduleId, actionId) {
  const e = entry(moduleId);
  const a = e?.actions.find(x => x.id === actionId);
  if (!e || !a) return;
  if (!e.api && e.state !== "active") { ui.notifications.warn(t("HUB.Warn.inactive", { name: e.title })); return; }
  try { await a.run(e.api, e.mod); }
  catch (err) {
    console.error(`${MODULE_ID} | ${moduleId}.${actionId}`, err);
    ui.notifications.error(t("HUB.Warn.failed", { name: e.title }));
  }
}

/* -------------------------------------------- */
/*  Versões                                     */
/* -------------------------------------------- */

export function isNewer(a, b) {
  if (foundry.utils?.isNewerVersion) return foundry.utils.isNewerVersion(a, b);
  const pa = String(a).split(".").map(Number), pb = String(b).split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) > (pb[i] ?? 0);
  }
  return false;
}

/** Marca a versão atual como vista (some o selo "Atualizado"). */
export async function markSeen(ids) {
  const seen = { ...(setting("seen") ?? {}) };
  for (const e of entries({ all: true })) {
    if (e.version && (!ids || ids.includes(e.id))) seen[e.id] = e.version;
  }
  await game.settings.set(MODULE_ID, "seen", seen);
}

/** Primeira vez: grava as versões atuais sem acusar nada como novo. */
export async function initSeen() {
  const seen = { ...(setting("seen") ?? {}) };
  let changed = false;
  for (const e of entries({ all: true })) {
    if (e.version && !seen[e.id]) { seen[e.id] = e.version; changed = true; }
  }
  if (changed) await game.settings.set(MODULE_ID, "seen", seen);
}

/* -------------------------------------------- */
/*  Atalhos de teclado                          */
/* -------------------------------------------- */

function keyLabel(b) {
  const KM = foundry.helpers?.interaction?.KeyboardManager ?? globalThis.KeyboardManager;
  const key = KM?.getKeycodeDisplayString?.(b.key) ?? String(b.key).replace(/^Key|^Digit/, "");
  const mods = (b.modifiers ?? []).map(m => (m === "Control" ? "Ctrl" : m));
  return [...mods, key].join(" + ");
}

const comboId = (b) => [...(b.modifiers ?? [])].sort().join("+") + "|" + b.key;

/** Atalhos de um módulo, com os conflitos com qualquer outro atalho do Foundry. */
export function keybindingsOf(moduleId) {
  const kb = game.keybindings;
  if (!kb?.actions) return [];
  const byCombo = new Map();
  for (const [action, binds] of kb.bindings ?? []) {
    for (const b of binds ?? []) {
      if (!b?.key) continue;
      const c = comboId(b);
      if (!byCombo.has(c)) byCombo.set(c, []);
      byCombo.get(c).push(action);
    }
  }
  const out = [];
  for (const [action, cfg] of kb.actions) {
    if (cfg.namespace !== moduleId) continue;
    const binds = (kb.bindings?.get(action) ?? []).filter(b => b?.key);
    out.push({
      action,
      name: t(cfg.name),
      keys: binds.map(b => {
        const clash = (byCombo.get(comboId(b)) ?? []).filter(a => a !== action).map(a => {
          const other = kb.actions.get(a);
          const ns = other?.namespace;
          const owner = ns === "core" ? "Foundry" : (game.modules.get(ns)?.title ?? game.system?.title ?? ns);
          return `${owner}: ${t(other?.name ?? a)}`;
        });
        return { label: keyLabel(b), clash };
      })
    });
  }
  return out;
}

export function settingsCount(moduleId) {
  let n = 0;
  for (const s of game.settings.settings.values()) if (s.namespace === moduleId && s.config) n++;
  for (const m of game.settings.menus.values()) if (m.namespace === moduleId) n++;
  return n;
}
