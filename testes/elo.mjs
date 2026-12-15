// teste das contas (alcunha + palavra-passe), do ELO, do ranking e do som, contra os emuladores do Firebase
// uso: node elo.mjs [pasta-das-fotos]
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const URL0 = process.env.URL0 || "http://127.0.0.1:8766/?emulador";
const DB = "http://127.0.0.1:9000", NS = "demo-xadrez-default-rtdb", DONO = { Authorization: "Bearer owner" };
const OUT = (process.argv[2] || "/tmp/xadrez-testes") + "/"; mkdirSync(OUT, { recursive: true });
const log = (...a) => console.log(...a);
const rest = async c => (await fetch(`${DB}/${c}.json?ns=${NS}`, { headers: DONO })).json();
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true });
const erros = [];
const sufixo = String(Date.now()).slice(-4);
async function pagina() {
  const ctx = await browser.newContext({ viewport: { width: 1300, height: 900 } });
  const p = await ctx.newPage();
  p.on("pageerror", e => erros.push("pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error") erros.push("consola: " + m.text()); });
  await p.addInitScript(() => {   // conta os sons tocados (sem os ouvir)
    window.__sons = 0; const O = window.AudioContext;
    window.AudioContext = class extends O { createOscillator() { window.__sons++; return super.createOscillator(); } };
  });
  await p.goto(URL0); await p.waitForTimeout(800);
  return p;
}
const txt = (p, s) => p.$eval(s, e => e.textContent.trim());
async function conta(p, nome, senha, criar) {
  await p.fill("#alcunha", nome); await p.fill("#senha", senha); await p.click(criar ? "#b-criar" : "#b-entrar"); await p.waitForTimeout(1500);
  return (await p.$eval("#on-sala", e => !e.hidden)) ? "entrou" : await txt(p, "#on-msg");
}
async function casa(p, sq) {
  const r = await p.$eval("#tabuleiro", e => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width }; });
  const preto = await p.evaluate(() => !!document.querySelector(".cg-wrap.orientation-black"));
  let f = sq.charCodeAt(0) - 97, rk = Number(sq[1]) - 1;
  if (preto) { f = 7 - f; rk = 7 - rk; }
  const s = r.w / 8; return [r.x + (f + .5) * s, r.y + (7 - rk + .5) * s];
}
async function mover(p, de, para) {
  const [x1, y1] = await casa(p, de), [x2, y2] = await casa(p, para);
  await p.mouse.move(x1, y1); await p.mouse.down(); await p.mouse.move(x2, y2, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(700);
}
const nA = "Ana" + sufixo, nB = "Rui" + sufixo;
const A = await pagina(), B = await pagina();
log("criar com senha curta:", await conta(A, nA, "123", true));
log("criar Ana:", await conta(A, nA, "segredo1", true));
log("criar outra vez a mesma alcunha (minúsculas):", await conta(B, nA.toLowerCase(), "outra123", true));
log("entrar com a senha errada:", await conta(B, nA, "errada99", false));
log("criar Rui:", await conta(B, nB, "segredo2", true));
await A.waitForTimeout(800);
log("Ana:", await txt(A, "#on-eu"), await txt(A, "#on-eu-elo"), "| lista:", await txt(A, "#on-lista"));
// som ligado nos dois
await A.click("#b-som"); await B.click("#b-som");
await A.selectOption("#ritmo", { label: "Unlimited (sem relógio)" });
await A.click(`#on-lista li:has-text('${nB}') button`); await A.waitForTimeout(800);
log("pedido em B:", await txt(B, "#on-pedidos"));
await B.click("#on-pedidos button:text('Aceitar')"); await B.waitForTimeout(1500);
const brancas = (await txt(A, "#estado-txt")).startsWith("É a tua vez") ? A : B, pretas = brancas === A ? B : A;
const s0 = await pretas.evaluate(() => window.__sons);
await mover(brancas, "e2", "e4"); await mover(pretas, "f7", "f5"); await mover(brancas, "e4", "f5");   // captura
await mover(pretas, "g7", "g5"); await mover(brancas, "d1", "h5");   // xeque-mate (Dh5#)
await pretas.waitForTimeout(1500);
log("fim:", await txt(pretas, "#estado-txt"), "| sons tocados nas pretas:", (await pretas.evaluate(() => window.__sons)) - s0);
log("painel das brancas:", await txt(brancas, "#on-jogadores"));
const perfis = await rest("jogadores");
log("perfis:", Object.values(perfis).filter(p => p.nome.endsWith(sufixo)).map(p => `${p.nome} ${p.r} (n=${p.n}, ${p.v}V ${p.e}E ${p.d}D)`).join(" | "));
await brancas.screenshot({ path: OUT + "elo-fim.png" });
await brancas.click("#b-sala"); await brancas.waitForTimeout(800);
await brancas.click("#on-ranking summary"); await brancas.waitForTimeout(300);
log("ranking:", await txt(brancas, "#on-rank"));
log("Ana na sala:", await txt(A, "#on-eu-elo"));
await brancas.screenshot({ path: OUT + "elo-ranking.png" });
// sair e voltar a entrar noutro navegador: o ELO acompanha a conta
const quem = brancas === A ? nA : nB, senha = brancas === A ? "segredo1" : "segredo2";
await brancas.click("#b-sair"); await brancas.waitForTimeout(800);
const C = await pagina();
log("entrar noutro navegador:", await conta(C, quem, senha, false), "|", await txt(C, "#on-eu-elo"));
await C.reload(); await C.waitForTimeout(3500);
log("depois de recarregar (sessão guardada):", await C.$eval("#on-sala", e => !e.hidden), await txt(C, "#on-eu"));
log("ERROS:", erros.length ? erros.join("\n") : "nenhum");
await browser.close();
