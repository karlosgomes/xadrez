// teste com dois jogadores (dois contextos isolados) contra os emuladores do Firebase
import { chromium } from "playwright-core";
const URL0 = process.env.URL0 || "http://127.0.0.1:8766/?emulador";
const OUT = (process.argv[2] || "/tmp/xadrez-testes") + "/"; (await import("node:fs")).mkdirSync(OUT, { recursive: true });
const log = (...a) => console.log(...a);
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true });
const erros = [];
async function jogador(nome) {
  const ctx = await browser.newContext({ viewport: { width: 1300, height: 860 } });
  const p = await ctx.newPage();
  p.on("pageerror", e => erros.push(nome + ": " + e.message));
  p.on("console", m => { if (m.type() === "error") erros.push(nome + " consola: " + m.text()); });
  await p.goto(URL0); await p.waitForTimeout(800);
  await p.fill("#alcunha", nome); await p.fill("#senha", "segredo1"); await p.click("#b-criar");   // conta nova, ou entra se já existir
  try { await p.waitForSelector("#on-sala:not([hidden])", { timeout: 4000 }); }
  catch (e) { await p.click("#b-entrar"); await p.waitForSelector("#on-sala:not([hidden])", { timeout: 8000 }); }
  return p;
}
const txt = (p, s) => p.$eval(s, e => e.textContent.trim());
async function casa(p, sq) {   // centro de uma casa, conforme a orientação
  const r = await p.$eval("#tabuleiro", e => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width }; });
  const preto = await p.evaluate(() => !!document.querySelector(".cg-wrap.orientation-black"));
  let f = sq.charCodeAt(0) - 97, rk = Number(sq[1]) - 1;
  if (preto) { f = 7 - f; rk = 7 - rk; }
  const s = r.w / 8; return [r.x + (f + .5) * s, r.y + (7 - rk + .5) * s];
}
async function mover(p, de, para) {
  const [x1, y1] = await casa(p, de), [x2, y2] = await casa(p, para);
  await p.mouse.move(x1, y1); await p.mouse.down(); await p.mouse.move(x2, y2, { steps: 8 }); await p.mouse.up();
  await p.waitForTimeout(600);
}
const lances = p => p.$$eval("#lances .l", l => l.map(e => e.textContent).join(" "));

const A = await jogador("Ana"), B = await jogador("Rui");
await A.waitForTimeout(800);
log("lista A:", await txt(A, "#on-lista"), "| lista B:", await txt(B, "#on-lista"));
// A escolhe Chess960 n.º 3 e desafia o Rui
await A.click("#b-960"); await A.fill("#pos960", "3"); await A.waitForTimeout(200);
await A.click("#on-lista button"); await A.waitForTimeout(800);
log("pedido em B:", await txt(B, "#on-pedidos"), "| A:", await txt(A, "#on-pedidos"));
await A.screenshot({ path: OUT + "1-sala-A.png" });
await B.click("#on-pedidos button:text('Aceitar')"); await B.waitForTimeout(1500);
log("jogo A:", await txt(A, "#on-jogadores"), "| estado A:", await txt(A, "#estado-txt"), "| estado B:", await txt(B, "#estado-txt"));
const brancas = (await txt(A, "#estado-txt")).startsWith("É a tua vez") ? A : B, pretas = brancas === A ? B : A;
log("hash A:", await A.evaluate(() => location.hash));
// lance fora de vez (as pretas tentam jogar primeiro): não deve acontecer nada
await mover(pretas, "h7", "h6");
log("depois do lance fora de vez:", JSON.stringify(await lances(brancas)), JSON.stringify(await lances(pretas)));
await mover(brancas, "c1", "b3");
await mover(pretas, "h7", "h6");
await mover(brancas, "d1", "e3");
await mover(pretas, "g7", "g6");
await mover(brancas, "f1", "e1");   // roque grande no 960
log("lances brancas:", await lances(brancas), "| pretas:", await lances(pretas));
log("estado pretas:", await txt(pretas, "#estado-txt"));
// lista vista de fora: ambos «a jogar»
// recarregar as pretas a meio: retoma a partida
await pretas.reload(); await pretas.waitForTimeout(2500);
log("pretas depois de recarregar:", await lances(pretas), "|", await txt(pretas, "#estado-txt"), "|", await pretas.evaluate(() => location.hash));
// empate: as pretas propõem, as brancas aceitam
await pretas.click("#b-empate"); await pretas.waitForTimeout(800);
log("empate em brancas:", await txt(brancas, "#on-empate"));
await brancas.click("#on-empate button:text('Aceitar')"); await brancas.waitForTimeout(800);
log("fim:", await txt(brancas, "#estado-txt"), "|", await txt(pretas, "#estado-txt"));
await brancas.screenshot({ path: OUT + "2-fim-brancas.png" });
// voltar à sala e nova partida clássica, as brancas desistem
await A.click("#b-sala"); await B.click("#b-sala"); await A.waitForTimeout(800);
log("sala A:", await txt(A, "#on-lista"));
await B.click("#b-classico"); await B.click("#on-lista button"); await B.waitForTimeout(800);
await A.click("#on-pedidos button:text('Aceitar')"); await A.waitForTimeout(1500);
const desiste = A;
await desiste.click("#b-desistir"); await desiste.click("#b-desistir"); await A.waitForTimeout(800);
log("desistência:", await txt(A, "#estado-txt"), "|", await txt(B, "#estado-txt"));
await B.screenshot({ path: OUT + "3-desistencia-B.png" });
// recusar um desafio
await A.click("#b-sala"); await B.click("#b-sala"); await A.waitForTimeout(500);
await A.click("#on-lista button"); await A.waitForTimeout(600);
await B.click("#on-pedidos button:text('Recusar')"); await B.waitForTimeout(800);
log("recusa vista por A:", await txt(A, "#on-msg"));
// o Rui sai: desaparece da lista da Ana
await B.close(); await A.waitForTimeout(2500);
log("lista A depois de o Rui fechar:", await txt(A, "#on-lista"));
log("ERROS:", erros.length ? erros.join("\n") : "nenhum");
await browser.close();
