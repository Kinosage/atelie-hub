# Changelog

## 1.2.1 — 2026-12-03
- O módulo de tooltips de itens agora se chama **ARPG Item Tooltips** (ID `arpg-item-tooltips`, antes `diablo-tooltip`). O hub reconhece o novo ID.

## 1.2.0 — 2026-11-30
- **Scene Player Visibility** entra no hub: cartão próprio, ação "Quadro de visibilidade" (só o mestre) fixada no grupo do Ateliê e "Cena atual" no cartão. O botão avulso do olho no grupo Tokens é recolhido.

## 1.1.1 — 2026-11-30
- Com o grupo do Ateliê aberto dá para selecionar, mover e mirar tokens: as ferramentas **Selecionar** e **Alvo** do grupo agora são as mesmas do grupo Tokens.
- O botão "Foreground", que não fazia nada, não aparece mais.

## 1.1.0 — 2026-11-30
- **Request Check** (GM Request Roll) entra no hub: cartão próprio, ação "Pedir teste" (só o mestre) fixada no grupo do Ateliê, e o botão avulso do dado no grupo Tokens é recolhido.

## 1.0.1 — 2026-11-30
- Clicar no grupo do Ateliê na barra da cena não abria as ferramentas no V14: o grupo agora declara a camada de tokens, como o V14 exige.

## 1.0.0 — 2026-11-30
- Primeira versão do **Ateliê**, a central dos módulos: Vínculos, Case Files, Reinos em Guerra, Second Screen e Tooltips ARPG.
- **Painel do hub** (Shift+H ou botão na barra da cena): um cartão por módulo com versão, situação (ativo, desativado, não instalado), as ações de cada um, configurações, atalhos e novidades. Busca por nome ou ação.
- **Grupo próprio na barra da cena**, com as ações fixadas (alfinete no painel). Os botões avulsos que cada módulo punha no grupo Tokens são recolhidos (dá para desligar).
- **Bandeja na ficha**: botão "Ateliê" no topo da ficha do personagem com os vínculos ligados a ele e as pastas em que aparece.
- **Novidades**: avisa quando um módulo mudou de versão desde a última vez e mostra só o que mudou, lido do CHANGELOG.md de cada módulo.
- **Atalhos**: lista os atalhos de cada módulo e avisa quando dois usam a mesma tecla.
- **API** para outros módulos entrarem no hub: `register`, `sheetDock.register`, gancho `atelie-hub.ready`.
