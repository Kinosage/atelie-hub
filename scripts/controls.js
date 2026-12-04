import { MODULE_ID, t, setting } from "./util.js";
import { entries, runAction } from "./registry.js";

/** Botões que cada módulo do Ateliê põe sozinho no grupo Tokens. */
const OWN_TOOLS = {
  vinculos: ["vinculos"],
  missoes: ["missoes"],
  reinos: ["reinos"],
  "second-screen": ["second-screen"]
};

/* -------------------------------------------- */
/*  Fixados                                     */
/* -------------------------------------------- */

/** pins.list ausente = padrão (ações principais). Depois do primeiro clique vira lista própria. */
export function isPinned(key, action) {
  const pins = setting("pins")?.list;
  if (Array.isArray(pins)) return pins.includes(key);
  return !!action?.main;
}

function currentPins() {
  const pins = setting("pins")?.list;
  if (Array.isArray(pins)) return [...pins];
  const out = [];
  for (const e of entries({ all: true })) for (const a of e.actions) if (a.main) out.push(a.key);
  return out;
}

export async function togglePin(key) {
  const pins = currentPins();
  const i = pins.indexOf(key);
  i >= 0 ? pins.splice(i, 1) : pins.push(key);
  await game.settings.set(MODULE_ID, "pins", { list: pins });
}

export function refreshControls() {
  try { ui.controls?.render?.({ reset: true }); } catch { ui.controls?.render?.(); }
}

/* -------------------------------------------- */
/*  Barra da cena                               */
/* -------------------------------------------- */

/**
 * Registrado no "setup", então roda depois dos ganchos dos outros módulos
 * (que registram os botões deles ao carregar) e pode recolher esses botões.
 */
export function registerControls(openHub) {
  Hooks.on("getSceneControlButtons", (controls) => {
    if (Array.isArray(controls)) return; // v12 e antes: a hub pede v13+
    const mode = setting("controls") ?? "group";
    const list = entries().filter(e => e.state === "active");

    // Recolhe os botões avulsos dos módulos que estão na hub
    const tokens = controls.tokens ?? controls.token;
    if (setting("gather") && mode !== "none" && tokens?.tools) {
      for (const e of list) for (const name of (e.def.tools ?? OWN_TOOLS[e.id] ?? [])) delete tokens.tools[name];
    }

    const hubTool = (order) => ({
      name: "atelie-hub", order, title: t("HUB.Open"), icon: "fa-solid fa-compass-drafting",
      button: true, visible: true, onChange: () => openHub()
    });

    if (mode === "tokens" && tokens?.tools) {
      tokens.tools["atelie-hub"] = hubTool(97);
      return;
    }
    if (mode !== "group") return;

    // Selecionar e Alvo são cópias das ferramentas do próprio grupo Tokens (mesmo nome e comportamento):
    // o Foundry só deixa clicar, arrastar e mirar tokens quando a ferramenta ativa se chama "select" ou "target".
    const core = tokens?.tools ?? {};
    const tools = {
      select: { ...(core.select ?? { title: t("HUB.Home"), icon: "fa-solid fa-expand", onChange: () => {} }), name: "select", order: 0, button: false, visible: true },
      target: { ...(core.target ?? { title: t("HUB.Target"), icon: "fa-solid fa-bullseye", onChange: () => {} }), name: "target", order: 1, button: false, visible: true },
      open: { ...hubTool(2), name: "open" }
    };
    let order = 10;
    for (const e of list) {
      for (const a of e.actions) {
        if (!isPinned(a.key, a)) continue;
        const name = `${e.id}__${a.id}`;
        tools[name] = {
          name, order: order++, visible: true, button: true,
          title: e.actions.length > 1 && !a.main ? `${e.title}: ${a.labelText}` : (a.main ? e.title : a.labelText),
          icon: a.icon ?? e.icon,
          onChange: () => runAction(e.id, a.id)
        };
      }
    }

    // O V14 consulta a ferramenta "foreground" das camadas de posicionáveis: um alternador neutro evita o erro.
    // Fica nos dados (a Lobowerewolf Hub avisa para não usar visible: false) e é escondido na tela por hideForeground().
    tools.foreground = {
      name: "foreground", order: 9999, title: t("HUB.Foreground"), icon: "fa-solid fa-house",
      toggle: true, button: false, active: false, onChange: () => {}
    };

    controls[MODULE_ID] = {
      name: MODULE_ID,
      order: Object.keys(controls).length + 1,
      title: t("HUB.Brand"),
      icon: "fa-solid fa-compass-drafting",
      visible: true,
      activeTool: "select",
      tools,
      // O V14 exige uma camada do canvas: a de tokens deixa selecionar e mover tokens com o grupo aberto
      layer: "tokens",
      onChange: () => {}
    };
  });

  Hooks.on("renderSceneControls", hideForeground);
}

/** Esconde o "foreground" do grupo do Ateliê, que não faz nada para quem usa. */
function hideForeground(app, html) {
  const active = app?.control?.name ?? ui.controls?.control?.name;
  if (active !== MODULE_ID) return;
  const root = html instanceof HTMLElement ? html : (html?.[0] ?? app?.element ?? document);
  for (const el of root.querySelectorAll?.('[data-tool="foreground"]') ?? []) {
    (el.closest("li") ?? el).style.display = "none";
  }
}
