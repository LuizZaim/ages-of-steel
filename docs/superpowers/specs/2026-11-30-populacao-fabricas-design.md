# População e fábricas por cidade — design

## Intenção
Aprofundar a economia: cada província tem população; cidades-chave têm mais gente e mais espaço de fábrica. Fábrica civil faz a população e a renda crescerem; fábrica militar é o que permite recrutar na cidade. Recrutamento passa a gastar homens da província. (Pedido do Stéfano.)

## Metas
- População por província, com cidades-chave bem maiores.
- Fábricas civis e militares, construídas em províncias, com espaços conforme o tamanho da cidade.
- Recrutamento ligado à população e às fábricas militares.
- IA usa as mesmas regras.

## Não-metas
- Recursos (aço, petróleo), comércio, bombardeio estratégico, fábricas destruíveis (futuro).
- Mudar a batalha 3D.

## Abordagem (escolhida: B, população por província)
Descartadas: A (reserva só nacional, cidades sem peso) e C (híbrido, tropas sempre na capital).

## Modelo (minhas propostas, ajustáveis)
- `p.pop` (milhares): inicia por tamanho. Cidades-chave (tabela feita à mão, ~40 nomes de província existentes) 300–1000; resto 40–120. Capital conta como chave.
- `p.slots`: chave grande 4, chave média 3, capital +1, demais 1.
- `p.civ`, `p.mil`: fábricas construídas (civ+mil ≤ slots). Construir: custo em dinheiro + tempo de obra em turnos.
- Crescimento mensal: `pop += pop*0.004*(1+0.5*civ)`, teto por província (`cap = base*(1+0.3*civ)`).
- Renda: `income = base atual + 1.5 por fábrica civil` (a conta por país atual `ic×ind` fica; o botão "Expandir indústria" é substituído por construir fábrica).
- Recrutar: só em província própria com `mil ≥ 1` (a capital conta como `mil ≥ 1` de graça, para não travar o jogo). Gasta `homens = ceil(cost/4)` mil da população da província, além do dinheiro. Tempo de produção cai 1 turno se `mil ≥ 3` (mínimo 1). Divisão nasce nessa província.
- Conquista: província conquistada mantém pop e fábricas; fábricas ficam 3 turnos inativas.
- IA: no `aiTurn`, constrói fábrica civil/militar na cidade com mais espaço e recruta na província com mais pop e fábrica militar.

## Interface
- Painel da província: população, fábricas civ/mil, espaços livres, botões construir.
- Aba Economia (sem aba nova): dinheiro e renda, população total, fábricas civis/militares, e a lista das minhas cidades com botão "+ construir" (mockup em docs/mockups/menu-economia.png).
- Aba Produção: escolher a província de origem (menu), mostrar homens disponíveis.
- Mapa: ícone de fábrica nas cidades-chave.

## Restrições do projeto
Sem servidor, caminhos relativos, versionar `provinces.js` se mexer nele (`?v=N`), rodar `python build_dev.py` ao mudar `index.html`.

## Fica para quem constrói
Valores exatos de balanceamento, nomes da tabela de cidades-chave (conferir contra `provinces.js`), visual dos ícones.

## Organização dos menus (pedido do Stéfano: cada coisa no seu menu)
- **Economia:** só o que é econômico: dinheiro, renda, população, fábricas e a lista de cidades com construção.
- **Produção:** recrutar (com a cidade de origem) e fila de produção.
- **Política:** estabilidade, apoio à guerra, **Propaganda** (sai da Economia) e Alto comando com **Academia militar** (sai da Economia).
- **Província:** dados da província selecionada, incluindo população e fábricas.
- **Diplomacia:** sem mudança.
