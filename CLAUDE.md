# Xadrez (karlosgomes.github.io/xadrez)

Plataforma de xadrez para os alunos das turmas e o clube de xadrez da escola (pedido do utilizador, 2026-12-15). Texto sempre em português europeu.

## Stack (escolhas do utilizador)
- `index.html` único (HTML/CSS/JS, sem build da app), com o menu e a faixa do weblog (cópia do menu: **atualizar também aqui** se o menu mudar), modo escuro com a chave `quarto-color-scheme`, GoatCounter (só a visita).
- **chessground** (tabuleiro do Lichess) e **chessops** (regras, com Chess960), GPL-3.0, juntos em `lib/xadrez-libs.js` (módulo ES local, ver `lib/LEIA-ME.md`; não usar CDN). Por isso o repositório tem `LICENSE` GPL-3.0 e o rodapé da página diz de onde vêm.
- Fase 2: **Firebase Realtime Database** (presença com `onDisconnect`, plano Spark: 100 ligações em simultâneo), login anónimo, região europeia; o utilizador cria o projeto e dá o `firebaseConfig`. Proteção de dados: só alcunhas, sem nomes nem emails (alunos menores; aplicar a skill `dados-pessoais-escola`).

## Fase 1 (2026-12-15): jogo no mesmo ecrã
- Estado `S` = { v: "classico" | "960", n (posição 960), orient }; partida `J = refazer(lances UCI)` → posições `P`, `SAN`, `l`, `fim`, `pos` (refaz-se sempre do início, é barato). `ESC` = escolha do painel: sem lances aplica-se logo; com lances só com «Nova partida» (o aviso diz isso e o botão fica laranja).
- Chess960: `fila960(n)` (numeração de Scharnagl; 518 = clássica), FEN com `KQkq` (o chessops lê as torres de fora). Roque: `chessgroundDests(pos, { chess960 })` + `rookCastle: true` (no 960 arrasta-se o rei para a torre); `autoCastle: false` e o tabuleiro é sempre redesenhado pelo FEN depois de cada lance; `normalizeMove` antes de jogar.
- Promoção: janela `#promo` por cima do tabuleiro (dama, torre, bispo, cavalo; clicar fora cancela).
- Fim automático: mate, afogamento, material insuficiente, repetição tripla (chave = FEN EPD), 50 lances (`halfmoves ≥ 100`).
- Lista de lances em notação portuguesa (`sanPT`: R D T B C); PGN em inglês (padrão), com `Variant`/`SetUp`/`FEN` no 960.
- Rever: ⏮ ◀ ▶ ⏭, clicar num lance, teclas ←/→/Home/End (`S.ver`; a rever, o tabuleiro não deixa jogar); ↶ anular; ⇅ virar (tecla v).
- Endereço `#960&pos=3&l=c1b3.h7h6&pretas` (recarregar não perde a partida).
- Tamanho: `ajustar()` põe `--lado` = maior quadrado que cabe (ecrã largo: por baixo do menu, ao lado do painel de 340 px; ao alto: largura).

## Testar
`node ~/.claude/skills/testar-headless/testar.mjs --pasta ~/site/xadrez --url 'index.html#…'` (módulo ES: não funciona em `file://`). Casas para arrastar: medir `#tabuleiro` com uma ação `js`.

## Publicação
Repositório público `karlosgomes/xadrez` → GitHub Pages (ramo `main`, raiz). Perguntar sempre «Faço commit e push?»; depois confirmar com `curl` e lembrar Ctrl+Shift+R.
