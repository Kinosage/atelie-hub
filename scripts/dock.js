import { MODULE_ID, t, esc, rgb, setting } from "./util.js";
import { entries } from "./registry.js";

const { ApplicationV2 } = foundry.applications.api;

/** Entradas de ficha registradas direto (api.sheetDock.register). */
const EXTRA = new Map();
export const sheetDock = {
  register: (def) => { if (def?.id) EXTRA.set(def.id, def); return !!def?.id; },
  unregister: (id) => EXTRA.delete(id),
  entries: () => [...EXTRA.values()],
  open: (actor) => openDock(actor)
};

/** Botões de ficha que os próprios módulos põem (recolhidos quando "gather" está ligado). */
const OWN_SHEET_BUTTONS = { vinculos: { cls: "vb-sheet-btn", action: "vinculosOpen" } };

function groupsFor(actor) {
  const groups = [];
  for (const e of entries().filter(x => x.state === "active" && x.api)) {
    const items = [];
    for (const s of e.sheet) {
      try {
        if (s.items) {
          const list = s.items(actor, e.api) ?? [];
          items.push({ header: t(s.label), icon: s.icon, list, empty: !list.length });
        } else if (s.run) {
          items.push({ single: true, label: t(s.label), icon: s.icon, run: () => s.run(actor, e.api) });
        }
      } catch (err) { console.warn(`${MODULE_ID} | ficha ${e.id}.${s.id}`, err); }
    }
    if (items.length) groups.push({ e, items });
  }
  for (const d of EXTRA.values()) {
    if (d.visible && !d.visible(actor)) continue;
    const mod = d.moduleId ? game.modules.get(d.moduleId) : null;
    if (mod && !mod.active) continue;
    groups.push({
      e: { id: d.id, title: mod?.title ?? t(d.label), icon: d.icon, color: d.color ?? "#8c7ae6" },
      items: [{ single: true, label: t(d.label), icon: d.icon, badge: d.badge?.(actor), run: () => d.onClick(actor) }]
    });
  }
  return groups;
}

class DockApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "atelie-dock",
    classes: ["atelie-hub", "atelie-dock"],
    window: { title: "HUB.Dock.title", icon: "fa-solid fa-compass-drafting", resizable: false },
    position: { width: 340, height: "auto" },
    actions: { go: DockApp.#onGo }
  };

  actor = null;
  #runs = [];

  get title() { return t("HUB.Dock.titleOf", { name: this.actor?.name ?? "" }); }

  async _prepareContext() { return { groups: this.actor ? groupsFor(this.actor) : [] }; }

  async _renderHTML({ groups }) {
    this.#runs = [];
    const btn = (label, icon, run, hint, badge) => {
      const i = this.#runs.push(run) - 1;
      return `<button type="button" class="ah-dock-item" data-action="go" data-i="${i}"><i class="${esc(icon)}"></i><span>${esc(label)}</span>${hint ? `<em>${esc(hint)}</em>` : ""}${badge ? `<b>${esc(badge)}</b>` : ""}</button>`;
    };
    if (!groups.length) return `<p class="ah-muted ah-dock-empty">${esc(t("HUB.Dock.empty"))}</p>`;
    return groups.map(({ e, items }) => `
      <section class="ah-dock-group" style="--ah-c: ${esc(e.color)}; --ah-rgb: ${rgb(e.color)};">
        <h3><i class="${esc(e.icon)}"></i>${esc(e.title)}</h3>
        ${items.map(it => it.single ? btn(it.label, it.icon, it.run, null, it.badge)
          : `<h4>${esc(it.header)}${it.list.length ? ` <b>${it.list.length}</b>` : ""}</h4>${it.empty ? `<p class="ah-muted">${esc(t("HUB.Dock.none"))}</p>` : it.list.map(x => btn(x.label, x.icon ?? it.icon, x.run, x.hint)).join("")}`).join("")}
      </section>`).join("");
  }

  _replaceHTML(result, content) { content.innerHTML = result; }

  static async #onGo(event, target) {
    const run = this.#runs[Number(target.dataset.i)];
    try { await run?.(); } catch (err) { console.error(`${MODULE_ID} | dock`, err); }
    if (setting("closeOnRun")) this.close();
  }
}

let dock = null;
export function openDock(actor, anchor) {
  if (!actor) return null;
  dock ??= new DockApp();
  dock.actor = actor;
  const pos = {};
  if (anchor?.getBoundingClientRect) {
    const r = anchor.getBoundingClientRect();
    pos.left = Math.max(10, Math.min(window.innerWidth - 350, r.left - 150));
    pos.top = Math.max(10, r.bottom + 6);
  }
  dock.render({ force: true, position: pos });
  return dock;
}

export function registerDock() {
  const label = () => t("HUB.Dock.button");
  const wanted = (actor) => setting("sheetDock") && actor && (actor.isOwner || game.user.isGM) && groupsFor(actor).length;

  // Fichas antigas (Application v1, como as do PF2e)
  Hooks.on("getActorSheetHeaderButtons", (sheet, buttons) => {
    const actor = sheet.actor ?? sheet.document;
    if (setting("gather") && setting("sheetDock")) {
      for (let i = buttons.length - 1; i >= 0; i--) if (buttons[i]?.class === OWN_SHEET_BUTTONS.vinculos.cls) buttons.splice(i, 1);
    }
    if (!wanted(actor)) return;
    buttons.unshift({
      label: label(), class: "ah-sheet-btn", icon: "fa-solid fa-compass-drafting",
      onclick: (ev) => openDock(actor, ev?.currentTarget)
    });
  });

  // Fichas ApplicationV2
  Hooks.on("getHeaderControlsActorSheetV2", (sheet, controls) => {
    const actor = sheet.actor ?? sheet.document;
    if (setting("gather") && setting("sheetDock")) {
      for (let i = controls.length - 1; i >= 0; i--) if (controls[i]?.action === OWN_SHEET_BUTTONS.vinculos.action) controls.splice(i, 1);
    }
    if (!wanted(actor)) return;
    if (sheet.options?.actions) sheet.options.actions.atelieDock = (ev, target) => openDock(actor, target);
    controls.unshift({ icon: "fa-solid fa-compass-drafting", label: label(), action: "atelieDock", visible: true, onClick: (ev) => openDock(actor, ev?.target) });
  });
}
