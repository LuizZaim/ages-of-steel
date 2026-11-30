# População e fábricas por cidade — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cada província tem população e espaços de fábrica (civil/militar); recrutar passa a exigir fábrica militar e gastar homens da província.

**Architecture:** Lógica pura num arquivo novo `eco.js` (lê os globais `P`, `S`, `C`, `UNITS`, expõe `ECO`), testável em Node com `node --test`. `index.html` só chama `ECO` e desenha a UI na aba Economia/painel de província. Sem servidor, só caminhos relativos.

**Tech Stack:** HTML/JS puro (scripts globais, não módulos), `node --test` para a lógica, Playwright (já instalado) para um teste de fumaça da UI.

**Spec:** `docs/superpowers/specs/2026-11-30-populacao-fabricas-design.md` (mockups em `docs/mockups/`, em especial `menu-economia.png`)

## Global Constraints

- Jogo estático; nada de caminhos absolutos/`localhost`; respostas e textos do jogo em português.
- `eco.js` entra no HTML como `<script src="eco.js?v=1"></script>` antes do script principal (linha ~197); a cada mudança em `eco.js` incrementar `?v=`.
- Depois de qualquer mudança em `index.html`, rodar `python build_dev.py`.
- Valores do spec: pop em milhares; cidade-chave pop 300–1000, demais 40–120; slots: chave grande 4, chave média 3, capital +1, demais 1; crescimento mensal `pop += pop*0.004*(1+0.5*civ)`; teto `base*(1+0.3*civ)`; renda `+1.5` por fábrica civil; recrutar custa `ceil(cost/4)` mil homens; `mil>=3` reduz tempo em 1 turno (mínimo 1); capital conta como `mil>=1` grátis; conquistada: fábricas inativas 3 turnos; construir: civil $120, militar $150, 3 turnos.
- Estilo visual da aba Economia: igual ao mockup (`.row`, `h3` dourado, botões padrão do jogo; ícone civil = chaminé azul, militar = engrenagem vermelha; espaço livre tracejado com "+").
- Remover o botão "Expandir indústria (+10%)" (`invest()`).

## Review Focus

- Província com `pop` menor que o custo em homens: recrutar fica desabilitado e `canRecruit` retorna falso (nunca pop negativa).
- País perde a capital ou ela é conquistada: a regra "capital = mil grátis" vale só para o dono atual da capital.
- Construir com espaços cheios ou dinheiro insuficiente: recusado, nada é cobrado.
- Província conquistada com obra em andamento: obra cancelada, sem reembolso.
- País sem nenhuma fábrica militar além da capital (IA e jogador) ainda consegue recrutar na capital.

---

### Task 1: Modelo de dados e tabela de cidades-chave (`eco.js`)

**Files:**
- Create: `eco.js`, `tests/eco.test.js`

**Interfaces:**
- Produces (globais, em `globalThis.ECO`):
  - `ECO.KEY: {[provName:string]: 'grande'|'media'}` — ~40 nomes de província (nomes exatos de `provinces.js`, ex.: `Brandemburgo`, `Renânia do Norte-Vestfália`, `Baviera`, `Silésia`, `Norte`, `Leningrado`, `Bratislava`, `Sófia`; completar até 35–50 cobrindo todos os países grandes).
  - `ECO.initProvinces(): void` — para cada `p` em `P` define `p.pop, p.popCap, p.slots, p.civ=0, p.mil=0, p.idle=0`. Capitais (`p.cap`) ganham +1 slot e pop de chave grande.
  - `ECO.milOf(p): number` — `p.mil + (p.cap && C[p.owner].capProv===p.id ? 1 : 0)`.

- [ ] **Step 1: Teste** `tests/eco.test.js` com `node:test`: (a) todo nome em `ECO.KEY` existe em `window.PROVINCES.features[].properties.name` (carregar `provinces.js` com `globalThis.window={}`) e `Object.keys(ECO.KEY).length` entre 35 e 50; (b) após `initProvinces` com um `P` de 3 stubs (grande, comum, capital): grande `pop` 300–1000 e `slots===4`; comum `pop` 40–120 e `slots===1`; capital `slots` ≥ 4+1... (capital grande = 5) e `milOf(capital)===1`; `milOf(comum)===0`.
- [ ] **Step 2:** `node --test tests/` — FAIL (eco.js não existe).
- [ ] **Step 3:** Implementar. Pop aleatório dentro da faixa com semente determinística por `p.id` (para teste estável). Detalhe: nomes de capital vêm de `CAPNAME` em runtime, então a chave deve ser pelo nome original do `provinces.js`; guardar `p.orig=p.name` em `initProvinces` só se ainda não existir.
- [ ] **Step 4:** `node --test tests/` — PASS.
- [ ] **Step 5:** Commit `feat: modelo de população e cidades-chave (eco.js)`.

### Task 2: Crescimento, construção e renda

**Files:** Modify `eco.js`, `tests/eco.test.js`

**Interfaces:**
- Consumes: Task 1.
- Produces:
  - `ECO.growMonth(t: string): void` — para cada província de `t`: aplica crescimento até `popCap`; `popCap = base*(1+0.3*civ)` onde `base` é o `popCap` inicial guardado em `p.popBase`; decrementa `p.idle` se >0.
  - `ECO.canBuild(t, provId, kind:'civ'|'mil'): boolean` — dono da província é `t`, `civ+mil+obras pendentes < slots`, dinheiro ≥ custo.
  - `ECO.startBuild(t, provId, kind): boolean` — cobra e adiciona `{t,prov,kind,left:3}` em `S.builds` (array novo, criado em `initWorld`).
  - `ECO.tickBuilds(): void` — decrementa `left`; ao zerar incrementa `p.civ`/`p.mil` (se o dono atual ainda é `t`; senão descarta).
  - `ECO.ecoIncome(t): number` — `1.5 * soma de civ ativas` (província com `idle>0` não conta) arredondado.
  - `ECO.onConquer(p, newOwner): void` — `p.idle=3`, remove obras pendentes da província de `S.builds`.

- [ ] **Step 1: Testes** (Review Focus 3 e 4): `growMonth` com pop 100, civ 2 → `100*(1+0.004*2)=100.8`; nunca passa de `popCap`; `startBuild` com espaços cheios retorna false e não cobra; com dinheiro 100 e civ custa 120 retorna false; sucesso cobra 120/150 e cria obra; após 3 `tickBuilds` `p.civ===1`; `onConquer` zera obras da província, `idle===3` e `ecoIncome` ignora essa província.
- [ ] **Step 2:** rodar — FAIL.
- [ ] **Step 3:** Implementar as funções acima.
- [ ] **Step 4:** rodar — PASS.
- [ ] **Step 5:** Commit `feat: crescimento, construção de fábricas e renda`.

### Task 3: Recrutamento ligado à população

**Files:** Modify `eco.js`, `tests/eco.test.js`

**Interfaces:**
- Produces:
  - `ECO.menCost(u: string): number` — `Math.ceil(UNITS[u].cost/4)`.
  - `ECO.recruitTime(provId, u): number` — `UNITS[u].time - (milOf(p)>=3 ? 1 : 0)`, mínimo 1.
  - `ECO.canRecruit(t, provId, u): boolean` — dono `t`, `milOf(p)>=1`, `p.idle===0`, `p.pop >= menCost(u)`, dinheiro ≥ custo.
  - `ECO.recruit(t, provId, u): boolean` — cobra dinheiro e `p.pop -= menCost(u)`, faz `S.queue.push({t,u,left:recruitTime(provId,u),prov:provId})`.

- [ ] **Step 1: Testes:** província sem fábrica e não capital → false; capital sem fábrica → true; capital de um país que a perdeu (dono ≠ t) → false; `pop` 5 e `tank` (custo 120 → 30 mil) → false e `pop` inalterado; sucesso reduz `pop` em 30 e dinheiro em 120; `mil=3` + `tank` (time 3) → left 2; `inf` (time 1) com `mil=3` → left 1.
- [ ] **Step 2–4:** FAIL → implementar → PASS.
- [ ] **Step 5:** Commit `feat: recrutamento gasta população e exige fábrica militar`.

### Task 4: Integrar no jogo (dados, turno, renda, conquista)

**Files:** Modify `index.html` (script principal: `initWorld` ~l.329, `income` l.309, `endTurnRest` l.556, `build` l.820, remover `invest` l.821, conquistas de província — achar com `grep -n "\.owner=" index.html`), `build_dev.py` não muda.

**Interfaces:**
- Consumes: Tasks 1–3 (`ECO.*`).
- Produces: `S.builds=[]`; `income(t)` passa a somar `ECO.ecoIncome(t)`; `build(u, provId)` chama `ECO.recruit(S.me, provId, u)`; no fim da divisão em `endTurnRest` a unidade nasce em `q.prov` (se ainda é do dono, senão capital como hoje); `endTurnRest` chama `ECO.growMonth(t)` por país vivo e `ECO.tickBuilds()` uma vez; todo ponto que muda `p.owner` chama `ECO.onConquer(p, novoDono)`.

- [ ] **Step 1:** Adicionar `<script src="eco.js?v=1"></script>` e chamar `ECO.initProvinces()` após `P` ser montado (l.274) e `S.builds=[]` em `initWorld`.
- [ ] **Step 2:** Aplicar as integrações acima. Teste de fumaça Playwright `tests/smoke.js`: abre `file://…/index.html`, escolhe um país via `page.evaluate`, avança 3 turnos chamando `endTurnRest()`, confere sem erros de console e `S.builds` existe; chamar `ECO.startBuild(S.me, C[S.me].capProv, 'mil')` e depois 3 turnos → `P[capProv].mil===1`. (Se os CDNs d3/three estiverem bloqueados, baixar com curl para o scratchpad e servir via `page.route`.)
- [ ] **Step 3:** Rodar `node tests/smoke.js` — saída `OK`, sem `pageerror`.
- [ ] **Step 4:** `python build_dev.py`; commit `feat: integra população e fábricas ao turno`.

### Task 5: IA usa as mesmas regras

**Files:** Modify `index.html` (`aiTurn` l.497–510)

**Interfaces:** Consumes `ECO.canBuild/startBuild/canRecruit/recruit`.

- [ ] **Step 1:** Em `aiTurn`, antes do laço de recrutamento: se dinheiro > 250 e há província própria com espaço, construir 1 fábrica por turno (militar se `inWar(t)` ou `milOf` total < 2, senão civil) na província com mais espaço livre.
- [ ] **Step 2:** Trocar `S.queue.push` por `ECO.recruit(t, provId, u)` escolhendo a província própria com maior `pop` entre as que `canRecruit`; se nenhuma, `break`.
- [ ] **Step 3:** Estender `tests/smoke.js`: rodar 24 turnos com jogador passivo; esperar que ≥1 IA tenha `civ+mil>0` e que nenhum `P[i].pop` seja negativo ou NaN.
- [ ] **Step 4:** Rodar smoke → `OK`. `python build_dev.py`; commit `feat: IA constrói fábricas e recruta por província`.

### Task 6: UI — aba Economia, painel da província, aba Produção, mapa

**Files:** Modify `index.html` (`renderPanel` l.772–810: tabs `prov`, `eco`, `prod`; CSS l.8–60; camada do mapa `renderMapLayers` l.648)

- [ ] **Step 1: Aba Economia** conforme `docs/mockups/menu-economia.png`: seção "Resumo" (dinheiro, renda, população total, fábricas civ/mil) e "Cidades industriais" (provinciais próprias com `slots>1` ou `civ+mil>0`, ordenadas por pop, cada uma com nome em serifa, pop, barra, ícones de espaços e botão "Construir $120/150" — abre menu com as duas opções; "Sem espaço" desabilitado quando cheia). Clicar no nome seleciona a província (`selProv`, `tab='prov'`).
- [ ] **Step 2: Painel de província:** mostrar pop, `popCap`, fábricas e os mesmos botões de construir quando a província é minha.
- [ ] **Step 2b: Reorganizar menus:** mover "Propaganda" (`prop()`) para a aba Política, na seção do apoio à guerra, e "Academia militar" (`hireGen()`) para a seção "Alto comando" da Política. A aba Economia fica só com dinheiro, população, fábricas e cidades.
- [ ] **Step 3: Aba Produção:** menu `<select>` "Recrutar em:" com as províncias minhas onde `canRecruit` seria possível (nome + pop); cada botão de unidade mostra `$custo · N mil homens` e usa `ECO.canRecruit`; texto "Ficam prontas na capital" vira "Ficam prontas na cidade escolhida".
- [ ] **Step 4: Mapa:** ícone pequeno (chaminé) sobre `p.xy` para cidades-chave minhas com `civ+mil>0`, só em zoom onde os nomes aparecem (`z<0.45`, mesmo critério da l.673).
- [ ] **Step 5:** Smoke Playwright: iniciar partida, abrir aba Economia, tirar print 340px de largura em `/tmp`, conferir sem `pageerror`; olhar o print comparando com o mockup.
- [ ] **Step 6:** Incrementar `eco.js?v=`, `python build_dev.py`; commit `feat: UI de população e fábricas`.

### Task 7: Fechamento

- [ ] **Step 1:** `node --test tests/` e `node tests/smoke.js` passam.
- [ ] **Step 2:** `python build_dev.py` rodado, `dev.html` commitado.
- [ ] **Step 3:** Push na branch `claude/opa-chb1ck`; avisar o usuário que o Pull Request já pode receber merge (só criar PR se pedirem).

## Decisões minhas (confirmar)
- Estado inicial: nenhuma fábrica construída (só a capital tem militar grátis); o jogador e a IA constroem a partir daí.
- Efeito de `idle` só zera renda civil e bloqueia recrutar; a população continua crescendo.
