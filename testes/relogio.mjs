// teste do relógio online com dois jogadores, contra os emuladores do Firebase (ver CLAUDE.md)
// uso: node relogio.mjs [pasta-das-fotos]   (precisa de playwright-core e do google-chrome)
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const URL0 = process.env.URL0 || "http://127.0.0.1:8766/?emulador";
const DB = "http://127.0.0.1:9000", NS = "demo-xadrez-default-rtdb";
const OUT = (process.argv[2] || "/tmp/xadrez-testes") + "/"; mkdirSync(OUT, { recursive: true });
const log = (...a) => console.log(...a);
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true });
const erros = [];
async function jogador(nome) {
  const ctx = await browser.newContext({ viewport: { width: 1300, height: 900 } });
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
const relogios = async p => `cima ${await txt(p, "#rel-cima")} [${await p.$eval("#rel-cima", e => e.className)}] | baixo ${await txt(p, "#rel-baixo")} [${await p.$eval("#rel-baixo", e => e.className)}]`;
async function casa(p, sq) {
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

const A = await jogador("Ana"), B = await jogador("Rui");
await A.waitForTimeout(600);
log("opções do relógio:", await A.$$eval("#ritmo option", o => o.map(x => x.textContent).join(" · ")));
await A.selectOption("#ritmo", { label: "Blitz 3+2" });
await A.click("#on-lista button"); await A.waitForTimeout(800);
log("pedido em B:", await txt(B, "#on-pedidos"));
await B.click("#on-pedidos button:text('Aceitar')"); await B.waitForTimeout(1500);
const brancas = (await txt(A, "#estado-txt")).startsWith("É a tua vez") ? A : B, pretas = brancas === A ? B : A;
log("brancas, início:", await relogios(brancas));
await brancas.waitForTimeout(1500);
await mover(brancas, "e2", "e4");
await pretas.waitForTimeout(400);
log("depois de 1. e4 (brancas):", await relogios(brancas));
log("depois de 1. e4 (pretas):", await relogios(pretas));
await pretas.waitForTimeout(1000);
await mover(pretas, "e7", "e5");
log("depois de 1… e5 (pretas):", await relogios(pretas));
await brancas.screenshot({ path: OUT + "relogio-brancas.png" });
// as brancas ficam com 4 s (escrito diretamente no emulador) e não jogam: devem perder por tempo
const gid = (await brancas.evaluate(() => location.hash)).split("=")[1];
await fetch(`${DB}/partidas/${gid}/jogo.json?ns=${NS}`, { method: "PATCH", headers: { Authorization: "Bearer owner" },
  body: JSON.stringify({ w: 4000, t: { ".sv": "timestamp" } }) });
await brancas.waitForTimeout(1500);
log("com 4 s:", await relogios(brancas));
await brancas.waitForTimeout(4000);
log("fim:", await txt(brancas, "#estado-txt"), "|", await txt(pretas, "#estado-txt"));
log("relógios no fim (pretas):", await relogios(pretas));
await pretas.screenshot({ path: OUT + "relogio-fim-pretas.png" });
// telemóvel
await A.setViewportSize({ width: 400, height: 860 }); await A.waitForTimeout(500);
await A.screenshot({ path: OUT + "relogio-telemovel.png" });
log("ERROS:", erros.length ? erros.join("\n") : "nenhum");
await browser.close();
