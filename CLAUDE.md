# Ages of Steel — regras do projeto

Jogo estático (HTML/JS puro, sem servidor). Entrada: `index.html` na raiz. `dev.html` (laboratório de batalhas) é gerado por `python build_dev.py` a partir do `index.html` — rode de novo sempre que mudar o `index.html`.
Publicado via GitHub Pages a partir da branch `main`.

## Regras permanentes
- A cada alteração em arquivo estático (.js, .css, mídia), incremente a versão no import dentro do HTML (`?v=1` → `?v=2` → `?v=3`...) para evitar cache velho. Arquivos versionados hoje: `provinces.js`, `img/gen-photos.js`, `models/soldier-model.js` (carregado via JS), `media/intro.mp4`.
- Nunca dependa do ambiente local do usuário nem peça para ele rodar comandos no PC. Tudo deve funcionar só com o repositório.
- Use apenas caminhos relativos (nada de `C:\...` ou `localhost`). Se um dia houver WebSocket/servidor, use `window.location.host`.
- Respostas curtas e objetivas (leitura no celular): diga o que mudou e avise quando o Pull Request já pode receber merge.
- Sempre responder em modo caveman (skill `caveman:caveman`): frases curtas e diretas, sem enrolação.

## Stack e restrições
- **Linguagem:** HTML5, CSS3 e JavaScript puro (ES6+).
- **Sem build:** NÃO sugerir Vite, Webpack, scripts npm de bundle, TypeScript, React, Phaser ou Babylon.js.
- **Hospedagem:** site estático no GitHub Pages (caminhos sempre relativos, ex.: `./assets/...`).
- **3D:** Three.js `r147` via CDN jsDelivr. `GLTFLoader` + `SkeletonUtils` de `three@0.147.0/examples/js/...` (scripts clássicos, como já está no `index.html`). Usado na batalha 3D e na intro cinematográfica.
- **Mapa 2D:** `d3-geo` + `d3-array` via CDN. Mapa mundi/regional e províncias interativas.
- **Testes:** Playwright smoke em `tests/smoke.js` (`npx playwright test` ou `node tests/smoke.js`).

## Economia de tokens e arquivos (RÍGIDO)
- NUNCA ler binários ou dados grandes: `.glb`, `.gltf`, `.bin`, `.png`, `.jpg`, `.mp3`, `.ogg`, nem dados de mapa (`.json`, `.geojson`, `.topojson`), salvo pedido explícito de uma chave específica.
- Edições direcionadas: ler só o JS/HTML/CSS necessário. Não varrer o repositório inteiro a cada pedido.
- Compatibilidade Three.js r147: usar `THREE.sRGBEncoding` (não `SRGBColorSpace`, que é do r152).
- Modelos animados: sempre `SkeletonUtils.clone()` ao instanciar soldados `.glb` rigged nas batalhas 3D.

## Fluxo
- Ao mexer em UI, cena 3D ou províncias, validar com `tests/smoke.js` (Playwright) se houver servidor local ativo.
- Respostas concisas, com diffs ou trechos exatos.
