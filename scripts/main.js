import { MODULE_ID, t, setting } from "./util.js";
import { register, unregister, entries, entry, runAction, initSeen, markSeen, keybindingsOf } from "./registry.js";
import { openHub, toggleHub, refreshHub, openSettingsFor, HubApp } from "./hub-app.js";
import { registerControls, refreshControls } from "./controls.js";
import { registerDock, sheetDock, openDock } from "./dock.js";

const redraw = () => { refreshControls(); refreshHub(); };

Hooks.once("init", () => {
  const mod = game.modules.get(MODULE_ID);
  // A API existe desde o init, para quem quiser registrar cedo
  mod.api = {
    /** Abre o painel. options.detail = { id, tab: "news"|"keys"|"about" } */
    open: openHub,
    toggle: toggleHub,
    refresh: redraw,
    /**
     * Coloca (ou completa) um módulo na hub:
     * { id, title?, icon, color, blurb?, actions: [{ id, label, icon, gm?, player?, main?, run(api, mod) }],
     *   sheet: [{ id, label, icon, items?(actor, api) | run?(actor, api) }], tools?: [nomes dos botões próprios a recolher] }
     */
    register,
    unregister,
    entries: () => entries({ all: true }).map(e => ({ id: e.id, title: e.title, version: e.version, state: e.state, updated: e.updated })),
    run: runAction,
    keybindings: keybindingsOf,
    openSettings: openSettingsFor,
    sheetDock,
    openDock,
    markSeen,
    apps: { HubApp }
  };

  game.keybindings.register(MODULE_ID, "open", {
    name: "HUB.Key.open",
    editable: [{ key: "KeyH", modifiers: ["Shift"] }],
    onDown: () => { toggleHub(); return true; }
  });
});

Hooks.once("i18nInit", () => {
  const reg = (key, data) => game.settings.register(MODULE_ID, key, data);
  reg("controls", {
    name: "HUB.Set.controls.name", hint: "HUB.Set.controls.hint",
    scope: "client", config: true, type: String, default: "group",
    choices: { group: "HUB.Set.controls.group", tokens: "HUB.Set.controls.tokens", none: "HUB.Set.controls.none" },
    onChange: redraw
  });
  reg("gather", {
    name: "HUB.Set.gather.name", hint: "HUB.Set.gather.hint",
    scope: "client", config: true, type: Boolean, default: true, onChange: redraw
  });
  reg("sheetDock", {
    name: "HUB.Set.sheetDock.name", hint: "HUB.Set.sheetDock.hint",
    scope: "client", config: true, type: Boolean, default: true
  });
  reg("notifyUpdates", {
    name: "HUB.Set.notifyUpdates.name", hint: "HUB.Set.notifyUpdates.hint",
    scope: "client", config: true, type: Boolean, default: true
  });
  reg("closeOnRun", {
    name: "HUB.Set.closeOnRun.name", hint: "HUB.Set.closeOnRun.hint",
    scope: "client", config: true, type: Boolean, default: false
  });
  reg("showMissing", { scope: "client", config: false, type: Boolean, default: false });
  reg("hidden", { scope: "client", config: false, type: Array, default: [], onChange: redraw });
  reg("pins", { scope: "client", config: false, type: Object, default: {}, onChange: () => refreshControls() });
  reg("seen", { scope: "client", config: false, type: Object, default: {} });
});

// No "setup" todos os módulos já carregaram: os ganchos da hub rodam por último
// e conseguem recolher os botões avulsos de cada um.
Hooks.once("setup", () => {
  registerControls(openHub);
  registerDock();
});

Hooks.once("ready", async () => {
  Hooks.on(`${MODULE_ID}.changed`, redraw);
  // Outros módulos registram aqui (ou direto pela api no init/ready deles)
  Hooks.callAll(`${MODULE_ID}.ready`, game.modules.get(MODULE_ID).api);

  const first = !Object.keys(setting("seen") ?? {}).length;
  await initSeen();
  // A barra da cena foi montada antes do "ready": monta de novo com os módulos prontos
  refreshControls();

  if (!first && setting("notifyUpdates")) {
    const up = entries().filter(e => e.updated);
    if (up.length) {
      const msg = t("HUB.Toast", { n: up.length, names: up.map(e => `${e.title} ${e.version}`).join(", ") });
      ui.notifications.info(msg);
    }
  }
});

export { entry };
