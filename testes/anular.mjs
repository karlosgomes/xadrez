// teste do «pedir para anular» (voltar atrás com autorização do adversário), contra os emuladores do Firebase
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const URL0 = process.env.URL0 || "http://127.0.0.1:8766/?emulador";
const DB = "http://127.0.0.1:9000", NS = "demo-xadrez-default-rtdb", DONO = { Authorization: "Bearer owner" };
const OUT = (process.argv[2] || "/tmp/xadrez-testes") + "/"; mkdirSync(OUT, { recursive: true });
const log = (...a) => console.log(...a);
const rest = async c => (await fetch(`${DB}/${c}.json?ns=${NS}`, { headers: DONO })).json();
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true });
const erros = [], suf = String(Date.now()).slice(-4);
async function jogador(nome) {
  const ctx = await browser.newContext({ viewport: { width: 1300, height: 900 } });
  const p = await ctx.newPage();
  p.on("pageerror", e => erros.push(nome + ": " + e.message));
  p.on("console", m => { if (m.type() === "error" && !m.text().includes("Failed to load resource")) erros.push(nome + " consola: " + m.text().split("\n")[0]); });
  await p.goto(URL0); await p.waitForTimeout(800);
  await p.fill("#alcunha", nome); await p.fill("#senha", "segredo1"); await p.click("#b-criar");
  await p.waitForSelector("#on-sala:not([hidden])", { timeout: 8000 });
  return p;
}
const txt = (p, s) => p.$eval(s, e => e.textContent.trim());
const lances = p => p.$$eval("#lances .l", l => l.map(e => e.textContent).join(" ") || "(nenhum)");
async function casa(p, sq) {
  const r = await p.$eval("#tabuleiro", e => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width }; });
  const preto = await p.evaluate(() => !!document.querySelector(".cg-wrap.orientation-black"));
  let f = sq.charCodeAt(0) - 97, rk = Number(sq[1]) - 1;
  if (preto) { f = 7 - f; rk = 7 - rk; }
  const s = r.w / 8; return [r.x + (f + .5) * s, r.y + (7 - rk + .5) * s];
}
async function mover(p, de, para) {
  const [x1, y1] = await casa(p, de), [x2, y2] = await casa(p, para);
  await p.mouse.move(x1, y1); await p.mouse.down(); await p.mouse.move(x2, y2, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(800);
}
const A = await jogador("Ana" + suf), B = await jogador("Rui" + suf);
await A.waitForTimeout(600);
await A.selectOption("#ritmo", { label: "Blitz 3+2" });
await A.click(`#on-lista li:has-text('Rui${suf}') button`); await A.waitForTimeout(800);
await B.click("#on-pedidos button:text('Aceitar')"); await B.waitForTimeout(1500);
const W = (await txt(A, "#estado-txt")).startsWith("É a tua vez") ? A : B, P = W === A ? B : A;
const gid = (await W.evaluate(() => location.hash)).split("=")[1];
log("início: pedir para anular (brancas) desativado?", await W.$eval("#b-pedir-anular", b => b.disabled));
await mover(W, "e2", "e4");
log("depois de 1. e4: brancas podem pedir?", !(await W.$eval("#b-pedir-anular", b => b.disabled)), "| pretas podem pedir?", !(await P.$eval("#b-pedir-anular", b => b.disabled)));
await W.click("#b-pedir-anular"); await W.waitForTimeout(800);
log("brancas:", await txt(W, "#on-anular"), "| pretas:", await txt(P, "#on-anular"));
await P.click("#on-anular button:text('Recusar')"); await P.waitForTimeout(800);
log("recusado →", await lances(W), "| caixa brancas:", JSON.stringify(await txt(W, "#on-anular")));
await W.click("#b-pedir-anular"); await W.waitForTimeout(800);
await P.click("#on-anular button:text('Aceitar')"); await P.waitForTimeout(1000);
log("aceite (1 meio-lance) →", await lances(W), "|", await lances(P), "|", await txt(W, "#estado-txt"));
await mover(W, "d2", "d4"); await mover(P, "d7", "d5");
await W.click("#b-pedir-anular"); await W.waitForTimeout(800);
await P.click("#on-anular button:text('Aceitar')"); await P.waitForTimeout(1000);
log("brancas pedem depois da resposta (2 meios-lances) →", await lances(W), "|", await txt(W, "#estado-txt"), "|", JSON.stringify((await rest(`partidas/${gid}/jogo`))));
await mover(W, "c2", "c4");
await W.click("#b-pedir-anular"); await W.waitForTimeout(600);
await mover(P, "e7", "e5");   // as pretas jogam em vez de responder: o pedido deixa de valer
await W.waitForTimeout(1000);
log("pedido ultrapassado: caixa brancas", JSON.stringify(await txt(W, "#on-anular")), "| pretas", JSON.stringify(await txt(P, "#on-anular")), "| anular na BD:", JSON.stringify(await rest(`partidas/${gid}/anular`)), "|", await lances(W));
log("relógios:", await txt(W, "#rel-baixo"), "/", await txt(W, "#rel-cima"));
await W.screenshot({ path: OUT + "anular.png" });
log("ERROS:", erros.length ? erros.join("\n") : "nenhum");
await browser.close();
