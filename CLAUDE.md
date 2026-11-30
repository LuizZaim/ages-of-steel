# Ages of Steel — regras do projeto

Jogo estático (HTML/JS puro, sem servidor). Entrada: `index.html` na raiz. `dev.html` (laboratório de batalhas) é gerado por `python build_dev.py` a partir do `index.html` — rode de novo sempre que mudar o `index.html`.
Publicado via GitHub Pages a partir da branch `main`.

## Regras permanentes
- A cada alteração em arquivo estático (.js, .css, mídia), incremente a versão no import dentro do HTML (`?v=1` → `?v=2` → `?v=3`...) para evitar cache velho. Arquivos versionados hoje: `provinces.js`, `img/gen-photos.js`, `models/soldier-model.js` (carregado via JS), `media/intro.mp4`.
- Nunca dependa do ambiente local do usuário nem peça para ele rodar comandos no PC. Tudo deve funcionar só com o repositório.
- Use apenas caminhos relativos (nada de `C:\...` ou `localhost`). Se um dia houver WebSocket/servidor, use `window.location.host`.
- Respostas curtas e objetivas (leitura no celular): diga o que mudou e avise quando o Pull Request já pode receber merge.
- Sempre responder em modo caveman (skill `caveman:caveman`): frases curtas e diretas, sem enrolação.
