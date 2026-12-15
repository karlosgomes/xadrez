NS=${NS:-demo-xadrez-default-rtdb}
A=http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo; DB="http://127.0.0.1:9000"
tok() { curl -s -X POST -H 'Content-Type: application/json' -d '{"returnSecureToken":true}' "$A" | python3 -c "import json,sys;d=json.load(sys.stdin);print(d['idToken'],d['localId'])"; }
read T1 U1 < <(tok); read T2 U2 < <(tok); read T3 U3 < <(tok)
G=t$RANDOM
put() { curl -s -o /dev/null -w "%{http_code}" -X PUT -d "$2" "$DB/$1.json?ns=$NS&auth=$3"; }
echo "cria partida (U1 brancas) [200]: $(put partidas/$G "{\"brancas\":{\"uid\":\"$U1\",\"nome\":\"A\"},\"pretas\":{\"uid\":\"$U2\",\"nome\":\"B\"},\"tipo\":\"classico\",\"pos\":518,\"jogo\":{\"n\":0,\"l\":\"-\"}}" $T1)"
echo "estranho cria partida com outros [401]: $(put partidas/x$G "{\"brancas\":{\"uid\":\"$U1\",\"nome\":\"A\"},\"pretas\":{\"uid\":\"$U2\",\"nome\":\"B\"},\"tipo\":\"classico\",\"jogo\":{\"n\":0,\"l\":\"-\"}}" $T3)"
echo "pretas jogam fora de vez [401]: $(put partidas/$G/jogo '{"n":1,"l":"-.e7e5"}' $T2)"
echo "brancas jogam [200]: $(put partidas/$G/jogo '{"n":1,"l":"-.e2e4"}' $T1)"
echo "pretas saltam n [401]: $(put partidas/$G/jogo '{"n":3,"l":"-.e2e4.e7e5"}' $T2)"
echo "pretas reescrevem lances [401]: $(put partidas/$G/jogo '{"n":2,"l":"-.d2d4.e7e5"}' $T2)"
echo "pretas jogam [200]: $(put partidas/$G/jogo '{"n":2,"l":"-.e2e4.e7e5"}' $T2)"
echo "estranho (com login) vê partida [200]: $(curl -s -o /dev/null -w "%{http_code}" "$DB/partidas/$G.json?ns=$NS&auth=$T3")  sem login [401]: $(curl -s -o /dev/null -w "%{http_code}" "$DB/partidas/$G.json?ns=$NS")"
echo "estranho escreve fim [401]: $(put partidas/$G/fim '{"r":"1-0","txt":"x"}' $T3)"
echo "estranho apaga partida [401]: $(put partidas/$G 'null' $T3)"
echo "jogador apaga partida recente [401]: $(put partidas/$G 'null' $T1)"
echo "fim [200]: $(put partidas/$G/fim '{"r":"1-0","txt":"x"}' $T2) segundo fim [401]: $(put partidas/$G/fim '{"r":"0-1","txt":"y"}' $T1)"
echo "jogar depois do fim [401]: $(put partidas/$G/jogo '{"n":3,"l":"-.e2e4.e7e5.g1f3"}' $T1)"
echo "U3 escreve online de U1 [401]: $(put online/$U1 '{"nome":"xx","estado":"livre"}' $T3)"
echo "U3 escreve o seu online [200]: $(put online/$U3 '{"nome":"xx","estado":"livre"}' $T3) alcunha de 1 letra [401]: $(put online/$U3 '{"nome":"x","estado":"livre"}' $T3)"
echo "sem login lê online [401]: $(curl -s -o /dev/null -w "%{http_code}" "$DB/online.json?ns=$NS")"
echo "U3 lê desafios de U1 [401]: $(curl -s -o /dev/null -w "%{http_code}" "$DB/desafios/$U1.json?ns=$NS&auth=$T3")"
echo "U3 desafia U1 [200]: $(put desafios/$U1/$U3 '{"nome":"xx","tipo":"classico","pos":518}' $T3)  U2 escreve desafio U3→U1 [401]: $(put desafios/$U1/$U3 'null' $T2)"
# partidas antigas, lista «A decorrer» e índice «meus»
V=v$RANDOM
echo "cria partida antiga (criada há 8 dias) [200]: $(put partidas/$V "{\"brancas\":{\"uid\":\"$U1\",\"nome\":\"A\"},\"pretas\":{\"uid\":\"$U2\",\"nome\":\"B\"},\"tipo\":\"classico\",\"criada\":$(( $(date +%s%3N) - 8*86400000 )),\"jogo\":{\"n\":0,\"l\":\"-\"}}" $T1)"
echo "estranho apaga partida antiga [401]: $(put partidas/$V 'null' $T3)  jogador apaga partida antiga [200]: $(put partidas/$V 'null' $T2)"
echo "jogador escreve aDecorrer [200]: $(put aDecorrer/$G '{"brancas":"A","pretas":"B"}' $T1)  estranho escreve aDecorrer [401]: $(put aDecorrer/$G '{"brancas":"X","pretas":"Y"}' $T3)"
echo "qualquer um lê aDecorrer [200]: $(curl -s -o /dev/null -w "%{http_code}" "$DB/aDecorrer.json?ns=$NS&auth=$T3")"
echo "estranho apaga aDecorrer de partida que existe [401]: $(put aDecorrer/$G 'null' $T3)"
echo "aDecorrer de partida que já não existe: escreve [401]: $(put aDecorrer/zz$V '{"brancas":"A"}' $T1)"
echo "   (sem partida, só o apagar é permitido) apaga [200]: $(put aDecorrer/zz$V 'null' $T3)"
echo "jogador põe a partida em meus do outro [200]: $(put meus/$U2/$G 'true' $T1)  estranho põe em meus de U1 [401]: $(put meus/$U1/$G 'true' $T3)"
echo "estranho lê meus de U2 [401]: $(curl -s -o /dev/null -w "%{http_code}" "$DB/meus/$U2.json?ns=$NS&auth=$T3")  U2 lê os seus [200]: $(curl -s -o /dev/null -w "%{http_code}" "$DB/meus/$U2.json?ns=$NS&auth=$T2")"
echo "jogador apaga meus do outro [401]: $(put meus/$U2/$G 'null' $T1)  dono apaga [200]: $(put meus/$U2/$G 'null' $T2)"
# perfis e ELO (jogadores/{uid})
pat() { curl -s -o /dev/null -w "%{http_code}" -X PATCH -d "$2" "$DB/$1.json?ns=$NS&auth=$3"; }
echo "U1 cria o seu perfil 1200/0 [200]: $(put jogadores/$U1 '{"nome":"Ana","r":1200,"n":0}' $T1)  U2 cria com 2000 [401]: $(put jogadores/$U2 '{"nome":"Rui","r":2000,"n":0}' $T2)"
echo "U2 cria o seu [200]: $(put jogadores/$U2 '{"nome":"Rui","r":1200,"n":0}' $T2)  U3 cria o perfil de U1 [401]: $(put jogadores/$U1 '{"nome":"X","r":1200,"n":0}' $T3)"
E=e$RANDOM
put partidas/$E "{\"brancas\":{\"uid\":\"$U1\",\"nome\":\"A\"},\"pretas\":{\"uid\":\"$U2\",\"nome\":\"B\"},\"tipo\":\"classico\",\"jogo\":{\"n\":0,\"l\":\"-\"}}" $T1 >/dev/null
echo "ELO antes do fim da partida [401]: $(pat "" "{\"jogadores/$U1/r\":1216,\"jogadores/$U1/n\":1,\"jogadores/$U1/ultima\":\"$E\",\"jogadores/$U1/feitas/$E\":16}" $T1)"
put partidas/$E/fim '{"r":"1-0","txt":"x"}' $T2 >/dev/null
echo "U3 (não jogou) muda ELO [401]: $(pat "" "{\"jogadores/$U1/r\":1216,\"jogadores/$U1/n\":1,\"jogadores/$U1/ultima\":\"$E\",\"jogadores/$U1/feitas/$E\":16}" $T3)"
echo "Δ de 50 [401]: $(pat "" "{\"jogadores/$U1/r\":1250,\"jogadores/$U1/n\":1,\"jogadores/$U1/ultima\":\"$E\",\"jogadores/$U1/feitas/$E\":50}" $T1)"
echo "mudar o nome [401]: $(pat "" "{\"jogadores/$U1/nome\":\"Outro\",\"jogadores/$U1/r\":1216,\"jogadores/$U1/n\":1,\"jogadores/$U1/ultima\":\"$E\",\"jogadores/$U1/feitas/$E\":16}" $T1)"
echo "ELO dos dois depois do fim [200]: $(pat "" "{\"jogadores/$U1/r\":1216,\"jogadores/$U1/n\":1,\"jogadores/$U1/ultima\":\"$E\",\"jogadores/$U1/feitas/$E\":16,\"jogadores/$U2/r\":1184,\"jogadores/$U2/n\":1,\"jogadores/$U2/ultima\":\"$E\",\"jogadores/$U2/feitas/$E\":-16}" $T2)"
echo "outra vez a mesma partida [401]: $(pat "" "{\"jogadores/$U1/r\":1232,\"jogadores/$U1/n\":2,\"jogadores/$U1/ultima\":\"$E\",\"jogadores/$U1/feitas/$E\":16}" $T1)"
echo "partida de outros jogadores [401]: $(pat "" "{\"jogadores/$U3/r\":1216,\"jogadores/$U3/n\":1,\"jogadores/$U3/ultima\":\"$E\",\"jogadores/$U3/feitas/$E\":16}" $T1)"
echo "qualquer um lê o ranking [200]: $(curl -s -o /dev/null -w "%{http_code}" "$DB/jogadores.json?ns=$NS&auth=$T3&orderBy=%22r%22&limitToLast=5")"
# pedir para anular (voltar atrás): só o adversário de quem pediu aceita, 1 ou 2 meios-lances, para a mesma posição
Z=z$RANDOM
put partidas/$Z "{\"brancas\":{\"uid\":\"$U1\",\"nome\":\"A\"},\"pretas\":{\"uid\":\"$U2\",\"nome\":\"B\"},\"tipo\":\"classico\",\"jogo\":{\"n\":0,\"l\":\"-\"}}" $T1 >/dev/null
put partidas/$Z/jogo '{"n":1,"l":"-.e2e4"}' $T1 >/dev/null; put partidas/$Z/jogo '{"n":2,"l":"-.e2e4.e7e5"}' $T2 >/dev/null
echo "anular sem pedido [401]: $(put partidas/$Z/jogo '{"n":1,"l":"-.e2e4"}' $T2)"
echo "pedido em nome de outro [401]: $(put partidas/$Z/anular "{\"uid\":\"$U2\",\"n\":2}" $T1)  estranho pede [401]: $(put partidas/$Z/anular "{\"uid\":\"$U3\",\"n\":2}" $T3)"
echo "U1 pede [200]: $(put partidas/$Z/anular "{\"uid\":\"$U1\",\"n\":2}" $T1)"
echo "quem pediu aceita o próprio pedido [401]: $(put partidas/$Z/jogo '{"n":0,"l":"-"}' $T1)"
echo "anular 3 meios-lances [401]: $(put partidas/$Z/jogo '{"n":-1,"l":"-"}' $T2)  lances diferentes [401]: $(put partidas/$Z/jogo '{"n":1,"l":"-.d2d4"}' $T2)"
echo "estranho aceita [401]: $(put partidas/$Z/jogo '{"n":0,"l":"-"}' $T3)"
echo "U2 aceita (2 meios-lances) [200]: $(pat partidas/$Z '{"jogo":{"n":0,"l":"-"},"anular":null}' $T2)"
echo "pedido antigo (n errado) aceite [401]: $(put partidas/$Z/anular "{\"uid\":\"$U1\",\"n\":5}" $T1 >/dev/null; put partidas/$Z/jogo '{"n":0,"l":"-"}' $T2)"
Y=y$RANDOM
put partidas/$Y "{\"brancas\":{\"uid\":\"$U1\",\"nome\":\"A\"},\"pretas\":{\"uid\":\"$U2\",\"nome\":\"B\"},\"tipo\":\"classico\",\"jogo\":{\"n\":0,\"l\":\"-\"}}" $T1 >/dev/null
put partidas/$Y/jogo '{"n":1,"l":"-.e2e4"}' $T1 >/dev/null; put partidas/$Y/jogo '{"n":2,"l":"-.e2e4.e7e5"}' $T2 >/dev/null
put partidas/$Y/anular "{\"uid\":\"$U1\",\"n\":2}" $T1 >/dev/null
echo "com um pedido aberto, as pretas jogam pelas brancas [401]: $(put partidas/$Y/jogo '{"n":3,"l":"-.e2e4.e7e5.g1f3"}' $T2)"
