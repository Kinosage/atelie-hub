import json,sys
S = {
 "Title": ("Ateliê · Hub de módulos","Atelier · Module hub"),
 "Brand": ("Ateliê","Atelier"),
 "Open": ("Abrir o Ateliê (hub de módulos)","Open the Atelier (module hub)"),
 "Home": ("Selecionar","Select"),
 "Target": ("Escolher alvos","Select targets"),
 "Foreground": ("Primeiro plano (sem efeito aqui)","Foreground (no effect here)"),
 "Count": ("{n} módulos ativos","{n} active modules"),
 "Search": ("Procurar módulo ou ação…","Search module or action…"),
 "ShowMissing": ("Mostrar módulos do Ateliê que não estão instalados","Show Atelier modules that are not installed"),
 "Manage": ("Escolher quais cartões aparecem","Choose which cards are shown"),
 "UpdatedBanner": ("{n} módulo(s) atualizado(s) desde a última vez: {names}.","{n} module(s) updated since last time: {names}."),
 "MarkSeen": ("Marcar como visto","Mark as seen"),
 "Empty": ("Nenhum módulo do Ateliê está ativo neste mundo.","No Atelier module is active in this world."),
 "GMOnly": ("Só o mestre","GM only"),
 "Pin": ("Fixar no grupo do Ateliê na barra da cena","Pin to the Atelier group in the scene controls"),
 "Updated": ("Novo","New"),
 "UpdatedFrom": ("Atualizado: antes era a versão {from}. Clique para ver o que mudou.","Updated: it was version {from}. Click to see what changed."),
 "Settings": ("Configurações","Settings"),
 "Keys": ("Atalhos","Shortcuts"),
 "News": ("Novidades","What's new"),
 "InactiveNote": ("Instalado, mas desativado neste mundo. Ative em Gerenciar módulos.","Installed but disabled in this world. Enable it in Manage Modules."),
 "MissingNote": ("Não instalado.","Not installed."),
 "ShowCard": ("Mostrar este cartão","Show this card"),
 "HideCard": ("Esconder este cartão","Hide this card"),
 "Registered": ("Registrado pelo próprio módulo","Registered by the module itself"),
 "NoChangelog": ("Este módulo não traz um CHANGELOG.md.","This module ships no CHANGELOG.md."),
 "NoChanges": ("Nada registrado no changelog.","Nothing in the changelog."),
 "Since": ("Mudanças da versão {from} até a {to}:","Changes from {from} to {to}:"),
 "Clash": ("Mesma tecla de: {list}","Same key as: {list}"),
 "ClashHint": ("Dois atalhos na mesma tecla: só um deles funciona. Troque um deles em Configurar controles.","Two shortcuts on the same key: only one of them works. Change one in Configure Controls."),
 "NoKey": ("sem tecla","no key"),
 "NoKeys": ("Este módulo não tem atalhos de teclado.","This module has no keyboard shortcuts."),
 "EditKeys": ("Configurar controles","Configure Controls"),
 "Toast": ("Ateliê: {n} módulo(s) atualizado(s): {names}. Veja o que mudou no hub (Shift+H).","Atelier: {n} module(s) updated: {names}. See what's new in the hub (Shift+H)."),
 "State": {"active":("Ativo","Active"),"inactive":("Desativado","Disabled"),"missing":("Não instalado","Not installed")},
 "Tab": {"news":("Novidades","What's new"),"keys":("Atalhos","Shortcuts"),"about":("Sobre","About")},
 "About": {"id":("Identificador","Id"),"version":("Versão","Version"),"authors":("Autoria","Authors"),"foundry":("Foundry","Foundry"),"state":("Situação","Status")},
 "Warn": {"inactive":("{name} não está ativo.","{name} is not active."),"failed":("{name}: não consegui abrir. Veja o console (F12).","{name}: could not open it. See the console (F12).")},
 "Dock": {"title":("Ateliê","Atelier"),"titleOf":("Ateliê · {name}","Atelier · {name}"),"button":("Ateliê","Atelier"),"empty":("Nenhum módulo ativo tem algo para esta ficha.","No active module has anything for this sheet."),"none":("Nada por aqui ainda.","Nothing here yet.")},
 "Key": {"open":("Abrir o Ateliê (hub de módulos)","Open the Atelier (module hub)")},
 "Set": {
   "controls": {"name":("Botões na barra da cena","Scene control buttons"),"hint":("Onde ficam os botões dos módulos do Ateliê.","Where the Atelier module buttons go."),
     "group":("Grupo próprio do Ateliê (com as ações fixadas)","Own Atelier group (with pinned actions)"),"tokens":("Um botão só, no grupo Tokens","A single button in the Tokens group"),"none":("Nenhum (cada módulo põe o seu)","None (each module adds its own)")},
   "gather": {"name":("Recolher os botões avulsos","Gather the separate buttons"),"hint":("Tira do grupo Tokens (e da ficha) os botões que cada módulo do Ateliê põe sozinho, já que eles ficam no hub.","Removes from the Tokens group (and the sheet) the buttons each Atelier module adds on its own, since they live in the hub.")},
   "sheetDock": {"name":("Botão do Ateliê na ficha","Atelier button on sheets"),"hint":("Um botão no topo da ficha do personagem abre uma bandeja com o que os módulos têm para ele (vínculos, pastas em que aparece…).","A button on the actor sheet header opens a tray with what the modules have for that character (bonds, case files they appear in…).")},
   "notifyUpdates": {"name":("Avisar quando um módulo for atualizado","Notify when a module is updated"),"hint":("Ao entrar no mundo, mostra um aviso se algum módulo do Ateliê mudou de versão.","On load, shows a notice if any Atelier module changed version.")},
   "closeOnRun": {"name":("Fechar o hub ao abrir uma ação","Close the hub after running an action"),"hint":("","")}
 },
 "Blurb": {
   "vinculos":("Laços entre personagens e NPCs: níveis, marcos, segredos e cenas de vínculo.","Bonds between characters and NPCs: levels, milestones, secrets and bond scenes."),
   "missoes":("Pastas de missão com dossiês, pistas, quadro de investigação e linha do tempo.","Mission folders with dossiers, clues, investigation board and timeline."),
   "reinos":("Reinos, cidades, facções e guerras, com atlas de territórios e diplomacia.","Realms, cities, factions and wars, with a territory atlas and diplomacy."),
   "second-screen":("Painel do mestre, saída para a TV da mesa e painel do jogador.","GM command panel, table TV output and player dashboard."),
   "gm-request-roll":("O mestre pede um teste (perícia, resistência, percepção ou atributo) a um ou mais jogadores, que rolam pela tela do próprio sistema.","The GM asks one or more players for a check (skill, save, perception or ability); they roll through the system's own dialog."),
   "scene-player-visibility":("Escolha quais jogadores veem cada cena: quadro com todas as cenas, grupos de jogadores e um cartão de local revelado.","Choose which players see each scene: a board with every scene, player groups and a revealed-place card."),
   "arpg-item-tooltips":("Dicas de itens no estilo ARPG: raridades, elementos, auras e conjuntos.","ARPG-style item tooltips: rarities, elements, auras and sets.")
 },
 "Act": {
   "vinculos": {"open":("Vínculos","Bonds"),"mine":("Meus vínculos","My bonds"),"map":("Mapa de relações","Relationship map"),"requests":("Pedidos","Requests"),"session":("Painel da sessão","Session panel"),"rules":("Regras de consideração","Regard rules")},
   "missoes": {"open":("Arquivo","Archive"),"hand":("Minha letra","My handwriting"),"export":("Exportar todas","Export all"),"import":("Importar","Import")},
   "reinos": {"open":("Registro","Registry"),"atlas":("Atlas","Atlas"),"diplomacy":("Diplomacia","Diplomacy")},
   "second-screen": {"panel":("Painel do mestre","GM panel"),"dashboard":("Painel do jogador","Player dashboard"),"curtain":("Cortina da TV","TV curtain"),"frame":("Mandar minha visão para a TV","Send my view to the TV")},
   "gm-request-roll": {"open":("Pedir teste","Request check")},
   "scene-player-visibility": {"board":("Quadro de visibilidade","Visibility board"),"current":("Cena atual","Current scene")},
   "arpg-item-tooltips": {"rarity":("Raridades","Rarities"),"sets":("Conjuntos","Item sets")}
 },
 "Sheet": {
   "vinculos": {"bonds":("Vínculos ligados","Linked bonds"),"mine":("Vínculos deste personagem","This character's bonds")},
   "missoes": {"appears":("Aparece nas pastas","Appears in case files")}
 }
}
def pick(d,i):
  return {k:(pick(v,i) if isinstance(v,dict) else v[i]) for k,v in d.items()}
for i,l in enumerate(["pt-BR","en"]):
  json.dump({"HUB":pick(S,i)},open(f"lang/{l}.json","w"),ensure_ascii=False,indent=2)
