# Xadrez (karlosgomes.github.io/xadrez)

Plataforma de xadrez para os alunos das turmas e o clube de xadrez da escola (pedido do utilizador, 2026-12-15). Texto sempre em português europeu.

## Stack (escolhas do utilizador)
- `index.html` único (HTML/CSS/JS, sem build da app), com o menu e a faixa do weblog (cópia do menu: **atualizar também aqui** se o menu mudar), modo escuro com a chave `quarto-color-scheme`, GoatCounter (só a visita).
- **chessground** (tabuleiro do Lichess) e **chessops** (regras, com Chess960), GPL-3.0, juntos em `lib/xadrez-libs.js` (módulo ES local, ver `lib/LEIA-ME.md`; não usar CDN). Por isso o repositório tem `LICENSE` GPL-3.0 e o rodapé da página diz de onde vêm (sem o endereço do repositório: retirado a pedido do utilizador, 2026-12-15).
- Fase 2: **Firebase Realtime Database** (presença com `onDisconnect`, plano Spark: 100 ligações em simultâneo), login anónimo, região europeia; o utilizador cria o projeto e dá o `firebaseConfig`. Proteção de dados: só alcunhas, sem nomes nem emails (alunos menores; aplicar a skill `dados-pessoais-escola`).

## Fase 1 (2026-12-15): jogo no mesmo ecrã
- Estado `S` = { v: "classico" | "960", n (posição 960), orient }; partida `J = refazer(lances UCI)` → posições `P`, `SAN`, `l`, `fim`, `pos` (refaz-se sempre do início, é barato). `ESC` = escolha do painel: sem lances aplica-se logo; com lances só com «Nova partida» (o aviso diz isso e o botão fica laranja).
- Chess960: `fila960(n)` (numeração de Scharnagl; 518 = clássica), FEN com `KQkq` (o chessops lê as torres de fora). Roque: `chessgroundDests(pos, { chess960 })` + `rookCastle: true` (no 960 arrasta-se o rei para a torre); `autoCastle: false` e o tabuleiro é sempre redesenhado pelo FEN depois de cada lance; `normalizeMove` antes de jogar.
- Promoção: janela `#promo` por cima do tabuleiro (dama, torre, bispo, cavalo; clicar fora cancela).
- Fim automático: mate, afogamento, material insuficiente, repetição tripla (chave = FEN EPD), 50 lances (`halfmoves ≥ 100`).
- Lista de lances em notação portuguesa (`sanPT`: R D T B C); PGN em inglês (padrão), com `Variant`/`SetUp`/`FEN` no 960.
- Rever: ⏮ ◀ ▶ ⏭, clicar num lance, teclas ←/→/Home/End (`S.ver`; a rever, o tabuleiro não deixa jogar); ↶ anular; ⇅ virar (tecla v).
- Cores do tabuleiro (pedido do utilizador, 2026-12-15): «Tabuleiro: Verde | Castanho» por cima dos botões de baixo; verde e branco por omissão (#769656 / #eeeed2, SVG em `#col-tab.verde cg-board`), o castanho é o do `chessground.brown.css`; escolha em `localStorage` `xadrez-cores`.
- Endereço `#960&pos=3&l=c1b3.h7h6&pretas` (recarregar não perde a partida).
- Tamanho: `ajustar()` põe `--lado` = maior quadrado que cabe (ecrã largo: por baixo do menu, ao lado do painel de 340 px; ao alto: largura).

## Fase 2 (2026-12-15): jogo online
- Projeto Firebase **`xadrez-esa`** (conta do utilizador, plano Spark; Realtime Database em europe-west1, `https://xadrez-esa-default-rtdb.europe-west1.firebasedatabase.app`; login anónimo ligado; regras publicadas a 2026-12-15). Mudar as regras = editar `database.rules.json`, testar nos emuladores e o utilizador cola-as na consola (Realtime Database → Rules → Publish).
- `firebase-config.js` exporta o `firebaseConfig` (ou `null`: o bloco «Jogar online» diz que não está configurado). O Firebase (app, auth, database 13.5.1, Apache-2.0) está em `lib/firebase-libs.js` (módulo local, ~300 KB) e só se carrega com `import()` ao entrar.
- Dados: `online/{uid}` = {nome, estado «livre»/«a jogar», desde} com `onDisconnect().remove()` (presença); `desafios/{para}/{de}` = {nome, tipo, pos} — quem aceita cria `partidas/{gid}` (cores sorteadas) e escreve `partida` no desafio, que o desafiador lê e apaga; `partidas/{gid}` = {brancas/pretas {uid, nome}, tipo, pos, jogo {n, l = "-.e2e4.e7e5"}, empate (uid de quem propõe), fim {r, txt}}.
- Regras em `database.rules.json` (colar na consola do Firebase): só os dois jogadores leem a partida; só joga quem tem a vez (`n % 2`), `n` sobe 1 e `l` só cresce; nada depois do `fim`; `fim` escreve-se uma vez; ninguém apaga partidas. As regras do xadrez (lances legais) só se verificam no navegador.
- Lance: mostra-se logo e grava-se com `runTransaction` (se `n` mudou entretanto, desiste e volta ao do servidor); quem faz o lance que acaba a partida escreve o `fim`; jogar recusa um empate proposto. Desistir pede confirmação (2.º clique em 4 s). Endereço `#online=<gid>`: recarregar volta à partida (mesma alcunha no `localStorage` `xadrez-alcunha` e o mesmo uid anónimo do navegador).
- Durante a partida online: tabuleiro virado para a cor do jogador, só se mexem as suas peças, sem «Anular», bloco «Tipo de partida» escondido; PGN com as alcunhas.
- Por fazer (falado): relógio, reclamar vitória se o outro desaparecer, limpeza das partidas antigas, ver partidas dos outros (clube).

## Testar
`node ~/.claude/skills/testar-headless/testar.mjs --pasta ~/site/xadrez --url 'index.html#…'` (módulo ES: não funciona em `file://`). Casas para arrastar: medir `#tabuleiro` com uma ação `js`.
- Online, sem tocar no projeto verdadeiro: emuladores do Firebase (precisam de Java; `firebase-tools` numa pasta temporária) com `testes/firebase.json` → `cd testes && firebase emulators:start --project demo-xadrez --only auth,database`; servir a pasta (`python3 -m http.server 8766`) e abrir `http://127.0.0.1:8766/?emulador` (liga aos emuladores, projeto `demo-xadrez`). `testes/dois-jogadores.mjs` (playwright-core + google-chrome) joga uma partida entre dois contextos isolados (desafio 960, lance fora de vez, roque, recarregar, empate, desistência, recusa, sair); no projeto verdadeiro: `URL0=http://localhost:8766/ node testes/dois-jogadores.mjs <pasta-das-fotos>` (deixa 2 partidas «Ana/Rui» na base de dados); `testes/regras.sh` testa as regras pela REST do emulador (instância `demo-xadrez-default-rtdb`).

## Publicação
Repositório público `karlosgomes/xadrez` → GitHub Pages (ramo `main`, raiz). Perguntar sempre «Faço commit e push?»; depois confirmar com `curl` e lembrar Ctrl+Shift+R.
