# Xadrez

Plataforma de xadrez para os alunos e o clube de xadrez da Escola Secundária de Amarante: jogo clássico ou Chess960.

Página: https://karlosgomes.github.io/xadrez/

- Fase 1 (feita): partida no mesmo ecrã, clássico ou Chess960 (posição por número, 0–959), lances legais, roque (no 960 arrasta-se o rei para cima da torre), promoção, xeque-mate, afogamento e empates, lista de lances em notação portuguesa, rever a partida, anular, virar o tabuleiro, PGN.
- Fase 2: jogar online com uma alcunha — lista de quem está online, desafios (clássico ou Chess960), cores sorteadas, propor empate, desistir, voltar à partida depois de recarregar (Firebase Realtime Database, regras em `database.rules.json`).

Tabuleiro [chessground](https://github.com/lichess-org/chessground) e regras [chessops](https://github.com/niklasf/chessops), do Lichess. Licença: GPL-3.0 (ver `LICENSE`).
