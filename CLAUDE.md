# Ages of Steel — regras do projeto

Jogo estático (HTML/JS puro, sem servidor). Entrada: `index.html` na raiz. `dev.html` (laboratório de batalhas) é gerado por `python build_dev.py` a partir do `index.html` — rode de novo sempre que mudar o `index.html`.
Publicado via GitHub Pages a partir da branch `main`.

## Regras permanentes
- A cada alteração em arquivo estático (.js, .css, mídia), incremente a versão no import dentro do HTML (`?v=1` → `?v=2` → `?v=3`...) para evitar cache velho. Arquivos versionados hoje: `provinces.js`, `eco.js`, `vis.js`, `generals.js`, `save.js`, `naval.js`, `img/gen-photos.js`, `img/menu-bg.jpg`, `models/soldier-model.js` e `models/wehrmacht-model.js` (carregados via JS), `media/intro.mp4`. Confira com `grep -o '?v=[0-9]*' index.html` antes de editar.
- Nunca dependa do ambiente local do usuário nem peça para ele rodar comandos no PC. Tudo deve funcionar só com o repositório.
- Use apenas caminhos relativos (nada de `C:\...` ou `localhost`). Se um dia houver WebSocket/servidor, use `window.location.host`.
- Respostas curtas e objetivas (leitura no celular): diga o que mudou e avise quando o Pull Request já pode receber merge.
- Sempre responder em modo caveman (skill `caveman:caveman`): frases curtas e diretas, sem enrolação.
- Em toda tarefa, aplicar também a skill `ponytail` (`.claude/skills/ponytail/SKILL.md`): diff mínimo, zero regressão, sem ler `provinces.js`/binários. Use `caveman:caveman` e `ponytail` sempre, sem o usuário precisar pedir.

## Stack e restrições
- **Linguagem:** HTML5, CSS3 e JavaScript puro (ES6+).
- **Sem build:** NÃO sugerir Vite, Webpack, scripts npm de bundle, TypeScript, React, Phaser ou Babylon.js.
- **Hospedagem:** site estático no GitHub Pages (caminhos sempre relativos, ex.: `./assets/...`).
- **3D:** Three.js `r147` via CDN jsDelivr. `GLTFLoader` + `SkeletonUtils` de `three@0.147.0/examples/js/...` (scripts clássicos, como já está no `index.html`). Usado na batalha 3D e na intro cinematográfica.
- **Mapa 2D:** `d3-geo` + `d3-array` via CDN. Mapa mundi/regional e províncias interativas.
- **Testes:** Playwright smoke em `tests/smoke.js` (`npx playwright test` ou `node tests/smoke.js`).

## Economia de tokens e arquivos (RÍGIDO)
- **PROIBIDO LER** `provinces.js` (gerado, ~1,4 MB) e `tools/provinces.base.js`: use `grep -c`, `grep -o` ou `python3` para consultar uma chave específica, nunca `Read`/`cat` do arquivo. Mudanças nele vêm só de `tools/gen_provinces.py`.
- **PROIBIDO LER** binários e mídia: `.glb`, `.gltf`, `.bin`, `.png`, `.jpg`, `.mp3`, `.ogg`, `.mp4`, `.wav`, fontes, e dados de mapa (`.json`, `.geojson`, `.topojson`), salvo pedido explícito do usuário de uma chave específica.
- Edições direcionadas: ler só o JS/HTML/CSS necessário. Não varrer o repositório inteiro a cada pedido.
- Compatibilidade Three.js r147: usar `THREE.sRGBEncoding` (não `SRGBColorSpace`, que é do r152).
- Modelos animados: sempre `SkeletonUtils.clone()` ao instanciar soldados `.glb` rigged nas batalhas 3D.

## Escopo das edições (RÍGIDO)
- PROIBIDO editar arquivos fora da lista explícita do pedido. Precisa de outro arquivo? Pergunte antes.
- PROIBIDO remover linhas (`-` no `git diff`) que não sejam estritamente necessárias para o bug ou feature atual. Antes de commitar, confira o diff e desfaça qualquer remoção ou reformatação alheia ao pedido.

## Prova de Entrega (OBRIGATÓRIO ANTES DE RESPONDER)
- Nunca diga que fez sem rodar `git status` e `git log -1 --stat` antes.
- Sempre faça `git add`, `git commit` e `git push` na branch do PR.
- Na resposta final, cole: (1) hash do commit, (2) arquivos alterados no `git diff --stat` e (3) o novo número `?v=` no `index.html`.

## Proteção do `save.js` (RÍGIDO)
- NUNCA deletar, renomear ou esvaziar funções, listeners (`addEventListener`) ou chaves existentes de `save.js`: `VER`, `LS`, `CODE_KEY`, `SLOTS`, `SAVE.VER` e as funções de salvar, carregar, exportar e importar. Só acrescentar.
- Mudou o formato do estado do jogo (províncias, `S`, frotas, cargas)? Some 1 em `VER` e em `?v=` do `save.js`, sem remover o tratamento de versão antiga: `loadGame` confere a versão antes de apagar a partida atual.
- Depois de qualquer mudança em `save.js` ou no estado salvo, rode `node tests/save.test.js`.

## Fluxo
- Ao mexer em UI, cena 3D ou províncias, validar com `tests/smoke.js` (Playwright) se houver servidor local ativo.
- Antes de editar o jogo, siga a skill `safe-edit` (`.claude/skills/safe-edit/SKILL.md`): edição cirúrgica, `?v=` no `index.html`, `python build_dev.py` e conferência do `git diff`.
- A cada Pull Request, o GitHub Actions roda `tests/smoke.js` (`.github/workflows/smoke.yml`). PR com smoke vermelho não recebe merge.
- Não mover arquivos da raiz (`index.html`, `eco.js`, `naval.js`, `save.js`, `provinces.js`, `vis.js`, `generals.js`): o `index.html` os carrega por caminho relativo.
- Respostas concisas, com diffs ou trechos exatos.
