# Visão, escondidos e emboscada na batalha — design

## Intenção
Batalha menos repetitiva: tanques e tropas podem se esconder e atacar de surpresa. Pedido do Stéfano ("tanques escondidos, ataques surpresa"). Abordagem escolhida: **B, visão por unidade** (entre emboscada simples e névoa só global).

## Metas
- Cada unidade só vê inimigos dentro do seu alcance de visão. O que está fora fica invisível (2D, 3D, HUD) e não pode ser mirado.
- Terreno esconde: floresta, cidade e colina reduzem o alcance com que o inimigo detecta. Unidade parada se esconde mais; ordem **Emboscada** esconde mais ainda. Veículo em movimento é mais fácil de ver.
- Atirar revela a unidade por alguns segundos. Tiro de curta distância vindo de unidade não vista dá +50% de dano (surpresa).
- Reconhecimento: dobra a visão por alguns segundos (recarga).
- IA tem a mesma visão limitada: o atacante avança até achar; o defensor busca cobertura e emboscada.

## Não-metas
- Mapa de batalha maior, cerco, barragem, fumaça (próximos projetos).
- Névoa desenhada sobre o terreno.

## Valores (ajustáveis)
- Visão base (px, campo 1200×680): inf 200, mot 260, tank 240, at 200, art 180, gen 300.
- Detecção contra o alvo = visão × terreno (floresta .4, cidade .5, colina .75, plano 1) × parado .7 × emboscada .6 × veículo em movimento 1.25; mínimo 45 px.
- Revelado ao atirar: 3 s (blindado 4 s). Surpresa: +50% se o atirador não era visto e está a menos de 150 px.
- Reconhecer: visão ×2 por 8 s, recarga 40 s.
- Emboscada: a unidade só abre fogo quando um inimigo visto chega a 85% do alcance dela.

## Interface
Barra da batalha: **🌲 Emboscada** e **🔭 Reconhecer**. Placar do adversário mostra "avistadas" em vez do total.

## Fica para quem constrói
Balanceamento fino; mensagem de avistamento.
