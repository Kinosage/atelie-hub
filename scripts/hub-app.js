import { MODULE_ID, t, esc, rgb, setting } from "./util.js";
import { entries, entry, runAction, markSeen, keybindingsOf, settingsCount } from "./registry.js";
import { changesOf, miniMarkdown } from "./changelog.js";
import { isPinned, togglePin } from "./controls.js";

const { ApplicationV2 } = foundry.applications.api;

const STATE_ICON = { active: "fa-circle-check", inactive: "fa-circle-pause", missing: "fa-circle-question" };

export class HubApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "atelie-hub",
    classes: ["atelie-hub"],
    tag: "section",
    window: { title: "HUB.Title", icon: "fa-solid fa-compass-drafting", resizable: true },
    position: { width: 940, height: 680 },
    actions: {
      run: HubApp.#onRun,
      pin: HubApp.#onPin,
      detail: HubApp.#onDetail,
      closeDetail: HubApp.#onCloseDetail,
      settings: HubApp.#onSettings,
      seen: HubApp.#onSeen,
      seenAll: HubApp.#onSeenAll,
      hide: HubApp.#onHide,
      toggleMissing: HubApp.#onToggleMissing,
      manage: HubApp.#onManage
    }
  };

  /** Painel lateral: { id, tab: "news" | "keys" | "about" } */
  detail = null;
  #query = "";
  #manage = false;

  get title() { return t("HUB.Title"); }

  async _prepareContext() {
    const list = entries({ all: this.#manage });
    const hidden = setting("hidden") ?? [];
    const cards = list.map(e => {
      const keys = e.state === "active" ? keybindingsOf(e.id) : [];
      return {
        ...e,
        hidden: hidden.includes(e.id),
        keys,
        keyCount: keys.reduce((n, k) => n + k.keys.length, 0),
        clash: keys.some(k => k.keys.some(b => b.clash.length)),
        settings: e.state === "active" ? settingsCount(e.id) : 0
      };
    });
    const order = { active: 0, inactive: 1, missing: 2 };
    cards.sort((a, b) => order[a.state] - order[b.state] || a.title.localeCompare(b.title));
    let detail = null;
    if (this.detail) {
      const e = cards.find(c => c.id === this.detail.id) ?? entry(this.detail.id);
      if (e) {
        detail = { e, tab: this.detail.tab };
        if (detail.tab === "news") detail.changes = await changesOf(e, { since: e.updated ? e.seen : null });
        if (detail.tab === "keys") detail.keys = e.keys ?? keybindingsOf(e.id);
      }
    }
    return {
      cards,
      detail,
      gm: game.user.isGM,
      active: cards.filter(c => c.state === "active").length,
      updated: cards.filter(c => c.updated),
      showMissing: setting("showMissing"),
      manage: this.#manage
    };
  }

  async _renderHTML(ctx) {
    const head = `
      <header class="ah-head">
        <div class="ah-brand">
          <div class="ah-sigil"><i class="fa-solid fa-compass-drafting"></i></div>
          <div>
            <h1>${esc(t("HUB.Brand"))}</h1>
            <p>${esc(t("HUB.Count", { n: ctx.active }))}</p>
          </div>
        </div>
        <label class="ah-search"><i class="fa-solid fa-magnifying-glass"></i>
          <input type="search" name="q" value="${esc(this.#query)}" placeholder="${esc(t("HUB.Search"))}" autocomplete="off">
        </label>
        <div class="ah-head-tools">
          <button type="button" data-action="toggleMissing" class="${ctx.showMissing ? "on" : ""}" data-tooltip="${esc(t("HUB.ShowMissing"))}"><i class="fa-solid fa-eye-low-vision"></i></button>
          <button type="button" data-action="manage" class="${ctx.manage ? "on" : ""}" data-tooltip="${esc(t("HUB.Manage"))}"><i class="fa-solid fa-sliders"></i></button>
        </div>
      </header>`;

    const banner = ctx.updated.length ? `
      <div class="ah-banner">
        <i class="fa-solid fa-wand-magic-sparkles"></i>
        <span>${esc(t("HUB.UpdatedBanner", { n: ctx.updated.length, names: ctx.updated.map(u => u.title).join(", ") }))}</span>
        <button type="button" data-action="seenAll">${esc(t("HUB.MarkSeen"))}</button>
      </div>` : "";

    const cards = ctx.cards.map(c => this.#card(c, ctx)).join("")
      || `<div class="ah-empty"><i class="fa-solid fa-box-open"></i><p>${esc(t("HUB.Empty"))}</p></div>`;

    const detail = ctx.detail ? this.#detail(ctx.detail) : "";

    return `${head}${banner}<div class="ah-body ${detail ? "with-detail" : ""}"><div class="ah-grid">${cards}</div>${detail}</div>`;
  }

  #card(c, ctx) {
    const off = c.state !== "active";
    const acts = c.actions.map(a => `
      <div class="ah-act">
        <button type="button" class="ah-run" data-action="run" data-mod="${esc(c.id)}" data-act="${esc(a.id)}" ${off ? "disabled" : ""}>
          <i class="${esc(a.icon ?? c.icon)}"></i><span>${esc(a.labelText)}</span>${a.gm ? `<em class="ah-gm" data-tooltip="${esc(t("HUB.GMOnly"))}">GM</em>` : ""}
        </button>
        <button type="button" class="ah-pin ${isPinned(a.key, a) ? "on" : ""}" data-action="pin" data-key="${esc(a.key)}" data-tooltip="${esc(t("HUB.Pin"))}" ${off ? "disabled" : ""}><i class="fa-solid fa-thumbtack"></i></button>
      </div>`).join("");

    const state = `<span class="ah-state s-${c.state}"><i class="fa-solid ${STATE_ICON[c.state]}"></i>${esc(t(`HUB.State.${c.state}`))}</span>`;
    const version = c.version ? `<span class="ah-ver">v${esc(c.version)}</span>` : "";
    const ribbon = c.updated ? `<button type="button" class="ah-ribbon" data-action="detail" data-mod="${esc(c.id)}" data-tab="news" data-tooltip="${esc(t("HUB.UpdatedFrom", { from: c.seen }))}"><i class="fa-solid fa-wand-magic-sparkles"></i>${esc(t("HUB.Updated"))}</button>` : "";

    const foot = c.state === "active" ? `
      <footer>
        <button type="button" data-action="settings" data-mod="${esc(c.id)}" data-tooltip="${esc(t("HUB.Settings"))}" ${c.settings ? "" : "disabled"}><i class="fa-solid fa-gear"></i><span>${esc(t("HUB.Settings"))}</span>${c.settings ? ` <b>${c.settings}</b>` : ""}</button>
        <button type="button" data-action="detail" data-mod="${esc(c.id)}" data-tab="keys" data-tooltip="${esc(t("HUB.Keys"))}" class="${c.clash ? "warn" : ""}" ${c.keyCount ? "" : "disabled"}>
          <i class="fa-solid ${c.clash ? "fa-triangle-exclamation" : "fa-keyboard"}"></i><span>${esc(t("HUB.Keys"))}</span>${c.keyCount ? ` <b>${c.keyCount}</b>` : ""}</button>
        <button type="button" data-action="detail" data-mod="${esc(c.id)}" data-tab="news" data-tooltip="${esc(t("HUB.News"))}"><i class="fa-solid fa-scroll"></i><span>${esc(t("HUB.News"))}</span></button>
      </footer>` : `<footer class="ah-off-note">${esc(t(c.state === "inactive" ? "HUB.InactiveNote" : "HUB.MissingNote"))}</footer>`;

    const manage = ctx.manage ? `<button type="button" class="ah-hide ${c.hidden ? "on" : ""}" data-action="hide" data-mod="${esc(c.id)}" data-tooltip="${esc(t(c.hidden ? "HUB.ShowCard" : "HUB.HideCard"))}"><i class="fa-solid ${c.hidden ? "fa-eye-slash" : "fa-eye"}"></i></button>` : "";

    const search = [c.title, c.blurb, ...c.actions.map(a => a.labelText)].join(" ").toLowerCase();
    return `
      <article class="ah-card ${off ? "off" : ""} ${c.updated ? "updated" : ""} ${c.hidden ? "is-hidden" : ""} ${this.detail?.id === c.id ? "selected" : ""}" data-mod="${esc(c.id)}" data-search="${esc(search)}"
        style="--ah-c: ${esc(c.color)}; --ah-rgb: ${rgb(c.color)};">
        <header>
          <div class="ah-medal"><i class="${esc(c.icon)}"></i></div>
          <div class="ah-name">
            <h2>${esc(c.title)}</h2>
            <div class="ah-meta">${version}${state}${ribbon}${c.registered ? `<span class="ah-reg" data-tooltip="${esc(t("HUB.Registered"))}"><i class="fa-solid fa-plug"></i></span>` : ""}</div>
          </div>
          ${manage}
        </header>
        <p class="ah-blurb">${esc(c.blurb)}</p>
        ${acts ? `<div class="ah-acts">${acts}</div>` : ""}
        ${foot}
      </article>`;
  }

  #detail({ e, tab, changes, keys }) {
    const tabs = ["news", "keys", "about"].map(x => `<button type="button" data-action="detail" data-mod="${esc(e.id)}" data-tab="${x}" class="${x === tab ? "on" : ""}">${esc(t(`HUB.Tab.${x}`))}</button>`).join("");
    let body = "";
    if (tab === "news") {
      if (changes === null) body = `<p class="ah-muted">${esc(t("HUB.NoChangelog"))}</p>`;
      else if (!changes?.length) body = `<p class="ah-muted">${esc(t("HUB.NoChanges"))}</p>`;
      else body = (e.updated ? `<p class="ah-since">${esc(t("HUB.Since", { from: e.seen, to: e.version }))}</p>` : "")
        + changes.map(c => `<section class="ah-ver-block ${c.version === e.version ? "current" : ""}"><h3>${esc(c.heading)}</h3>${miniMarkdown(c.body)}</section>`).join("")
        + (e.updated ? `<button type="button" class="ah-seen" data-action="seen" data-mod="${esc(e.id)}"><i class="fa-solid fa-check"></i>${esc(t("HUB.MarkSeen"))}</button>` : "");
    } else if (tab === "keys") {
      body = keys?.length ? `<ul class="ah-keys">${keys.map(k => `
        <li><span>${esc(k.name)}</span><span class="ah-combos">${k.keys.length ? k.keys.map(b => `<kbd class="${b.clash.length ? "clash" : ""}" ${b.clash.length ? `data-tooltip="${esc(t("HUB.Clash", { list: b.clash.join("; ") }))}"` : ""}>${esc(b.label)}${b.clash.length ? ` <i class="fa-solid fa-triangle-exclamation"></i>` : ""}</kbd>`).join("") : `<em>${esc(t("HUB.NoKey"))}</em>`}</span></li>`).join("")}</ul>
        ${keys.some(k => k.keys.some(b => b.clash.length)) ? `<p class="ah-warn"><i class="fa-solid fa-triangle-exclamation"></i>${esc(t("HUB.ClashHint"))}</p>` : ""}
        <button type="button" class="ah-seen" data-action="settings" data-mod="__keys"><i class="fa-solid fa-keyboard"></i>${esc(t("HUB.EditKeys"))}</button>`
        : `<p class="ah-muted">${esc(t("HUB.NoKeys"))}</p>`;
    } else {
      const m = e.mod;
      const authors = [...(m?.authors ?? [])].map(a => a.name).filter(Boolean).join(", ");
      const comp = m?.compatibility;
      body = `<dl class="ah-about">
        <dt>${esc(t("HUB.About.id"))}</dt><dd><code>${esc(e.id)}</code></dd>
        ${e.version ? `<dt>${esc(t("HUB.About.version"))}</dt><dd>${esc(e.version)}</dd>` : ""}
        ${authors ? `<dt>${esc(t("HUB.About.authors"))}</dt><dd>${esc(authors)}</dd>` : ""}
        ${comp ? `<dt>${esc(t("HUB.About.foundry"))}</dt><dd>${esc([comp.minimum, comp.verified].filter(Boolean).join(" – "))}</dd>` : ""}
        <dt>${esc(t("HUB.About.state"))}</dt><dd>${esc(t(`HUB.State.${e.state}`))}</dd>
        </dl>
        ${m?.description ? `<div class="ah-desc">${miniMarkdown(m.description)}</div>` : ""}
        ${e.api ? `<p class="ah-muted"><i class="fa-solid fa-code"></i> <code>game.modules.get("${esc(e.id)}").api</code></p>` : ""}`;
    }
    return `
      <aside class="ah-detail" style="--ah-c: ${esc(e.color)}; --ah-rgb: ${rgb(e.color)};">
        <header><i class="${esc(e.icon)}"></i><h2>${esc(e.title)}</h2><button type="button" class="ah-x" data-action="closeDetail"><i class="fa-solid fa-xmark"></i></button></header>
        <nav>${tabs}</nav>
        <div class="ah-detail-body">${body}</div>
      </aside>`;
  }

  _replaceHTML(result, content) {
    const grid = content.querySelector(".ah-grid");
    const scroll = grid?.scrollTop ?? 0;
    content.innerHTML = result;
    const g = content.querySelector(".ah-grid");
    if (g) g.scrollTop = scroll;
  }

  _onRender() {
    const input = this.element.querySelector("input[name=q]");
    input?.addEventListener("input", () => { this.#query = input.value; this.#filter(); });
    this.#filter();
  }

  #filter() {
    const q = this.#query.trim().toLowerCase();
    for (const card of this.element.querySelectorAll(".ah-card")) {
      card.classList.toggle("filtered", !!q && !card.dataset.search.includes(q));
    }
  }

  /* -------------------------------------------- */

  static async #onRun(event, target) {
    await runAction(target.dataset.mod, target.dataset.act);
    if (setting("closeOnRun")) this.close();
  }

  static async #onPin(event, target) {
    await togglePin(target.dataset.key);
    target.classList.toggle("on");
  }

  static #onDetail(event, target) {
    this.detail = { id: target.dataset.mod, tab: target.dataset.tab ?? "news" };
    this.render();
  }

  static #onCloseDetail() { this.detail = null; this.render(); }

  static async #onSettings(event, target) {
    await openSettingsFor(target.dataset.mod);
  }

  static async #onSeen(event, target) { await markSeen([target.dataset.mod]); this.render(); }
  static async #onSeenAll() { await markSeen(); this.render(); }

  static async #onHide(event, target) {
    const id = target.dataset.mod;
    const hidden = new Set(setting("hidden") ?? []);
    hidden.has(id) ? hidden.delete(id) : hidden.add(id);
    await game.settings.set(MODULE_ID, "hidden", [...hidden]);
    this.render();
  }

  static async #onToggleMissing() {
    await game.settings.set(MODULE_ID, "showMissing", !setting("showMissing"));
    this.render();
  }

  static #onManage() { this.#manage = !this.#manage; this.render(); }
}

/** Abre as Configurações do Foundry já na seção do módulo (ou nos atalhos). */
export async function openSettingsFor(moduleId) {
  if (moduleId === "__keys") {
    const KC = foundry.applications?.sidebar?.apps?.ControlsConfig ?? globalThis.KeybindingsConfig;
    try { return new KC().render({ force: true }); } catch { return game.settings.sheet.render(true); }
  }
  const app = game.settings.sheet;
  await app.render({ force: true });
  const tryTab = () => {
    try { app.changeTab?.(moduleId, "categories", { force: true }); } catch { /* aba com outro nome */ }
    const el = app.element instanceof HTMLElement ? app.element : app.element?.[0];
    const tab = el?.querySelector(`[data-tab="${CSS.escape(moduleId)}"]`);
    if (tab && !tab.classList.contains("active")) tab.click();
  };
  tryTab();
  setTimeout(tryTab, 120);
}

let instance = null;
export function openHub(options = {}) {
  instance ??= new HubApp();
  if (options.detail) instance.detail = options.detail;
  if (instance.rendered && !options.detail) { instance.bringToFront?.(); return instance; }
  instance.render({ force: true });
  return instance;
}
export function toggleHub() {
  if (instance?.rendered) return instance.close();
  return openHub();
}
export const refreshHub = () => { if (instance?.rendered) instance.render(); };
