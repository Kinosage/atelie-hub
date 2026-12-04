# Ateliê — Hub de Módulos

Central única para os módulos do Ateliê no Foundry VTT (V13+, verificado no V14). Funciona com os módulos que estiverem ativos; nenhum deles precisa do hub, e o hub não precisa de nenhum deles.

## O que tem
- **Painel** (Shift+H, ou o compasso na barra da cena): cartões com versão, situação, ações, configurações, atalhos e novidades de cada módulo.
- **Grupo na barra da cena** com as ações fixadas. Clique no alfinete de uma ação para pôr ou tirar.
- **Bandeja na ficha do personagem** (botão "Ateliê" no topo da ficha).
- **Novidades** depois de cada atualização, lidas do `CHANGELOG.md` do módulo.
- **Conflitos de atalho** marcados em laranja.

## Configurações (por usuário)
- Botões na barra da cena: grupo próprio, um botão só no grupo Tokens, ou nenhum.
- Recolher os botões avulsos dos módulos (padrão: ligado).
- Botão do Ateliê na ficha, aviso de atualização, fechar o hub ao abrir uma ação.

## API
```js
Hooks.once("atelie-hub.ready", (hub) => {
  hub.register({
    id: "meu-modulo", icon: "fa-solid fa-star", color: "#7a5cff",
    blurb: "O que o módulo faz, em uma linha.",
    actions: [{ id: "open", label: "Abrir", icon: "fa-solid fa-star", main: true, run: (api) => api.open() }],
    sheet: [{ id: "x", label: "Do personagem", icon: "fa-solid fa-user", run: (actor, api) => api.openFor(actor) }],
    tools: ["meu-modulo"] // botões próprios no grupo Tokens que o hub recolhe
  });
});
```
Também: `open`, `toggle`, `entries`, `run(moduleId, actionId)`, `keybindings(moduleId)`, `openSettings(moduleId)`, `sheetDock.register({ id, moduleId, label, icon, onClick(actor), visible?, badge? })`, `markSeen`.
