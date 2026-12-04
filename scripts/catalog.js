/**
 * Módulos conhecidos do Ateliê. A hub chama a API pública de cada um,
 * então nenhum deles precisa ser alterado para aparecer aqui.
 * Um módulo que chamar api.register() com o mesmo id substitui (ou completa) esta entrada.
 *
 * Campos de uma ação:
 *  id, label (chave i18n ou texto), icon, gm (só mestre), player (só jogador),
 *  main (aparece no grupo da barra da cena por padrão), run(api, mod)
 * Campos de uma entrada da ficha (sheet):
 *  id, label, icon, items(actor, api) -> [{ label, icon, hint, run }] | null, run(actor, api)
 */

const call = (fn) => (api) => fn(api);

export const CATALOG = [
  {
    id: "vinculos",
    icon: "fa-solid fa-heart-circle-bolt",
    color: "#c8465e",
    blurb: "HUB.Blurb.vinculos",
    actions: [
      { id: "open", label: "HUB.Act.vinculos.open", icon: "fa-solid fa-heart-circle-bolt", main: true, run: call(a => a.open()) },
      { id: "mine", label: "HUB.Act.vinculos.mine", icon: "fa-solid fa-user-group", run: call(a => a.openPlayerBonds()) },
      { id: "map", label: "HUB.Act.vinculos.map", icon: "fa-solid fa-diagram-project", run: call(a => a.openMap()) },
      { id: "requests", label: "HUB.Act.vinculos.requests", icon: "fa-solid fa-envelope-open-text", run: call(a => a.openRequests()) },
      { id: "session", label: "HUB.Act.vinculos.session", icon: "fa-solid fa-gauge-high", gm: true, run: call(a => a.openSession()) },
      { id: "rules", label: "HUB.Act.vinculos.rules", icon: "fa-solid fa-scale-balanced", gm: true, run: call(a => a.openRegardRules()) }
    ],
    sheet: [
      {
        id: "bonds", label: "HUB.Sheet.vinculos.bonds", icon: "fa-solid fa-heart",
        items: (actor, api) => (api.bondsLinkedTo?.(actor.uuid) ?? []).map(b => ({
          label: b.name, icon: "fa-solid fa-heart", run: () => api.openBond(b.id)
        }))
      },
      { id: "mine", label: "HUB.Sheet.vinculos.mine", icon: "fa-solid fa-user-group", run: (actor, api) => api.openPlayerBonds(actor.id) }
    ]
  },
  {
    id: "missoes",
    icon: "fa-solid fa-folder-tree",
    color: "#b08a4a",
    blurb: "HUB.Blurb.missoes",
    actions: [
      { id: "open", label: "HUB.Act.missoes.open", icon: "fa-solid fa-folder-tree", main: true, run: call(a => a.open()) },
      { id: "hand", label: "HUB.Act.missoes.hand", icon: "fa-solid fa-signature", run: call(a => a.openHandPicker()) },
      { id: "export", label: "HUB.Act.missoes.export", icon: "fa-solid fa-file-export", gm: true, run: call(a => a.exportMissions()) },
      { id: "import", label: "HUB.Act.missoes.import", icon: "fa-solid fa-file-import", gm: true, run: call(a => a.importMissions()) }
    ],
    sheet: [
      {
        id: "appears", label: "HUB.Sheet.missoes.appears", icon: "fa-solid fa-folder-open",
        items: (actor, api) => (api.appearancesOf?.(actor.uuid) ?? []).map(m => ({
          label: m.code ? `${m.code} · ${m.title}` : m.title, hint: m.status, icon: "fa-solid fa-folder",
          run: () => api.openMission(m.missionId, m.docId)
        }))
      }
    ]
  },
  {
    id: "reinos",
    icon: "fa-solid fa-chess-rook",
    color: "#4a7cc0",
    blurb: "HUB.Blurb.reinos",
    actions: [
      { id: "open", label: "HUB.Act.reinos.open", icon: "fa-solid fa-chess-rook", main: true, run: call(a => a.open()) },
      { id: "atlas", label: "HUB.Act.reinos.atlas", icon: "fa-solid fa-map", run: call(a => a.openAtlas()) },
      { id: "diplomacy", label: "HUB.Act.reinos.diplomacy", icon: "fa-solid fa-handshake", run: call(a => a.openDiplomacy()) }
    ]
  },
  {
    id: "second-screen",
    icon: "fa-solid fa-display",
    color: "#2fa192",
    blurb: "HUB.Blurb.second-screen",
    actions: [
      { id: "panel", label: "HUB.Act.second-screen.panel", icon: "fa-solid fa-display", gm: true, main: true, run: call(a => a.toggle()) },
      { id: "dashboard", label: "HUB.Act.second-screen.dashboard", icon: "fa-solid fa-id-card", player: true, main: true, run: call(a => a.dashboard.toggle()) },
      { id: "curtain", label: "HUB.Act.second-screen.curtain", icon: "fa-solid fa-person-booth", gm: true, run: call(a => a.tv.curtain(!a.tv.state?.curtain)) },
      { id: "frame", label: "HUB.Act.second-screen.frame", icon: "fa-solid fa-expand", gm: true, run: call(a => a.tv.frameMyView()) }
    ]
  },
  {
    id: "gm-request-roll",
    icon: "fa-solid fa-dice-d20",
    color: "#8e5bd6",
    blurb: "HUB.Blurb.gm-request-roll",
    tools: ["gmRequestRoll"],
    actions: [
      { id: "open", label: "HUB.Act.gm-request-roll.open", icon: "fa-solid fa-dice-d20", gm: true, main: true, run: call(a => a.openRequestDialog()) }
    ]
  },
  {
    id: "scene-player-visibility",
    icon: "fa-solid fa-eye",
    color: "#5ab8d6",
    blurb: "HUB.Blurb.scene-player-visibility",
    tools: ["scenePlayerVisibility"],
    actions: [
      { id: "board", label: "HUB.Act.scene-player-visibility.board", icon: "fa-solid fa-table-cells", gm: true, main: true, run: call(a => a.open()) },
      { id: "current", label: "HUB.Act.scene-player-visibility.current", icon: "fa-solid fa-eye", gm: true, run: call(a => a.openScene()) }
    ]
  },
  {
    id: "arpg-item-tooltips",
    icon: "fa-solid fa-gem",
    color: "#d08a2c",
    blurb: "HUB.Blurb.arpg-item-tooltips",
    actions: [
      { id: "rarity", label: "HUB.Act.arpg-item-tooltips.rarity", icon: "fa-solid fa-gem", gm: true, main: true, run: call(a => a.openConfig()) },
      { id: "sets", label: "HUB.Act.arpg-item-tooltips.sets", icon: "fa-solid fa-layer-group", gm: true, run: call(a => a.openSets()) }
    ]
  }
];
