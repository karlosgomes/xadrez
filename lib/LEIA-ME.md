# Bibliotecas (não editar à mão)

- `xadrez-libs.js` — um só módulo ES, minificado, com:
  - **chessops 0.15.2** (regras, Chess960, SAN, FEN) — https://github.com/niklasf/chessops — GPL-3.0-or-later;
  - **@lichess-org/chessground 10.5.0** (tabuleiro) — https://github.com/lichess-org/chessground — GPL-3.0-or-later.
- `firebase-libs.js` — **Firebase JS SDK 13.5.1** (app, auth, database), Apache-2.0, carregado só no jogo online; feito da mesma maneira a partir de `entrada-fb.js`:
  `export { initializeApp } from 'firebase/app'; export { getAuth, signInAnonymously, onAuthStateChanged, connectAuthEmulator, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'firebase/auth'; export { getDatabase, ref, child, set, update, remove, push, get, onValue, off, onDisconnect, serverTimestamp, runTransaction, connectDatabaseEmulator, query, orderByChild, limitToLast } from 'firebase/database';`
- `chessground.base.css`, `chessground.brown.css`, `chessground.cburnett.css` — copiados de `@lichess-org/chessground/assets/` (peças cburnett e tabuleiro castanho, em SVG embutido).

Ficam no repositório (e não num CDN) para a app funcionar mesmo que um CDN falhe na rede da escola e para as versões não mudarem sozinhas.

## Como refazer (outra versão)
Numa pasta temporária:

```bash
npm i chessops@X @lichess-org/chessground@Y esbuild
# entrada.js: exporta só o que a app usa (ver o import no index.html)
npx esbuild entrada.js --bundle --format=esm --minify --legal-comments=eof --outfile=<site>/xadrez/lib/xadrez-libs.js
cp node_modules/@lichess-org/chessground/assets/chessground.{base,brown,cburnett}.css <site>/xadrez/lib/
```

`entrada.js` (2026-12-15):

```js
export { Chessground } from '@lichess-org/chessground';
export { Chess, normalizeMove } from 'chessops/chess';
export { parseFen, makeFen, makeBoardFen, INITIAL_FEN } from 'chessops/fen';
export { makeSan, parseSan } from 'chessops/san';
export { parseSquare, makeSquare, parseUci, makeUci, opposite } from 'chessops/util';
export { chessgroundDests } from 'chessops/compat';
```
