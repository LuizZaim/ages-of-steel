---
name: safe-edit
description: Checklist curto para editar o Ages of Steel sem quebrar cache, saves ou o dev.html. Use antes de qualquer alteração no jogo (index.html, eco.js, naval.js, save.js, generals.js, vis.js).
---

# Edição cirúrgica

1. **Ler só o necessário.** `grep -n` para achar o trecho e `Read` com `offset`/`limit`. Nunca ler `provinces.js`, binários ou mídia.
2. **Mudar o mínimo.** Edite o trecho com `Edit`. Não reescreva arquivos inteiros, não mova arquivos da raiz, não troque bibliotecas.
3. **Proteger `save.js`.** Não apagar funções, listeners ou chaves (`VER`, `LS`, `CODE_KEY`, `SLOTS`, `SAVE.VER`). Só acrescentar. Mudou o formato do estado: +1 em `VER`.
4. **Cache.** Para cada `.js`, `.css` ou mídia alterada, some 1 no `?v=` do import no `index.html` (`grep -o '[a-z/.-]*?v=[0-9]*' index.html` mostra os atuais).
5. **Gerar o `dev.html`.** Se o `index.html` mudou: `python build_dev.py`.
6. **Testar.**
   - `node tests/smoke.js` (use `CDN_DIR=<pasta com node_modules>` se a CDN estiver bloqueada).
   - Mexeu em `save.js`: `node tests/save.test.js`.
   - Mexeu em mar ou desembarque: `node tests/amphib.js` e `node tests/amphib-player.js`.
7. **Conferir o diff.**
   - `git status -s` e `git diff --stat`: só os arquivos esperados, sem `provinces.js` por engano.
   - `git diff -- save.js`: nenhuma linha removida de função, listener ou chave.
   - `git diff -- index.html | grep '^[-+].*?v='`: os `?v=` subiram.
8. **Commit** curto, em português, só depois de tudo acima verde. PR e merge só quando o usuário pedir.
