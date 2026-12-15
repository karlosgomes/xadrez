# Xadrez

Plataforma de xadrez para os alunos e o clube de xadrez da Escola Secundária de Amarante: jogo clássico ou Chess960.

Página: https://karlosgomes.github.io/xadrez/

## No mesmo ecrã

- Clássico ou Chess960 (posição sorteada ou escolhida pelo número, 0–959).
- Lances legais, roque (no 960 arrasta-se o rei para cima da torre), promoção, xeque-mate, afogamento e empates.
- Lista de lances em notação inglesa (K Q R B N), rever a partida, anular, virar o tabuleiro, PGN.
- Tabuleiro verde ou castanho e som das peças (desligado por omissão).

## Online

- Conta com alcunha e palavra-passe, sem nome nem email; ranking ELO (começa em 1200, K = 32).
- Lista de quem está ligado, desafios (clássico ou Chess960) e cores sorteadas.
- Relógio: Unlimited, Bullet, Blitz, Rapid e Classical.
- Propor empate, desistir e pedir para anular um lance (o adversário tem de autorizar).
- Ver as partidas a decorrer; reclamar a vitória (ou terminar em empate) se o adversário perder a ligação durante 1 minuto.
- Recarregar a página não perde a partida.

Usa o Firebase (Authentication e Realtime Database), com as regras em `database.rules.json`. Os testes estão em `testes/`.

## Bibliotecas e licença

Tabuleiro [chessground](https://github.com/lichess-org/chessground) e regras [chessops](https://github.com/niklasf/chessops), do Lichess. Licença: GPL-3.0 (ver `LICENSE`).
