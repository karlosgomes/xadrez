// teste das partidas a decorrer (ver), do «reclamar vitória» e da limpeza das partidas antigas, contra os emuladores
// uso: node ideias.mjs [pasta-das-fotos]   (demora ~1,5 min: espera o minuto de ausência)
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const URL0 = process.env.URL0 || "http://127.0.0.1:8766/?emulador";
const DB = "http://127.0.0.1:9000", NS = "demo-xadrez-default-rtdb", DONO = { Authorization: "Bearer owner" };
const OUT = (process.argv[2] || "/tmp/xadrez-testes") + "/"; mkdirSync(OUT, { recursive: true });
const log = (...a) => console.log(...a);
const rest = async (caminho, op = "GET", corpo) => (await fetch(`${DB}/${caminho}.json?ns=${NS}`, { method: op, headers: DONO, body: corpo && JSON.stringify(corpo) })).json();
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
const vis = (p, s) => p.$eval(s, e => !e.hidden && e.offsetParent !== null);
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

const A = await jogador("Ana"), B = await jogador("Rui"), C = await jogador("Eva");
await A.waitForTimeout(600);
await A.selectOption("#ritmo", { label: "Unlimited (sem relógio)" });
await A.click("#on-lista li:has-text('Rui') button"); await A.waitForTimeout(800);
await B.click("#on-pedidos button:text('Aceitar')"); await B.waitForTimeout(1500);
const brancas = (await txt(A, "#estado-txt")).startsWith("É a tua vez") ? A : B, pretas = brancas === A ? B : A;
// 1) ver a partida
log("Eva vê «A decorrer»:", await vis(C, "#on-decorrer"), "|", await txt(C, "#on-jogos"));
log("Ana (a jogar) vê a sua partida na lista?", await A.$$eval("#on-jogos li", l => l.length));
await C.click("#on-jogos button"); await C.waitForTimeout(1200);
log("Eva a ver:", await txt(C, "#estado-txt"), "|", await txt(C, "#aviso"), "| botões:", await vis(C, "#b-empate"), await vis(C, "#b-desistir"), await txt(C, "#b-sala"));
await mover(C, "e2", "e4");   // a espectadora tenta mexer: nada
log("lances depois de a Eva tentar mexer:", await C.$$eval("#lances .l", l => l.length));
await mover(brancas, "e2", "e4");
await C.waitForTimeout(800);
log("Eva vê o lance:", await C.$$eval("#lances .l", l => l.map(e => e.textContent).join(" ")), "|", await txt(C, "#estado-txt"));
log("lista online vista pelo Rui (a Eva continua livre):", await txt(B, "#on-jogadores"));
// 2) as pretas fecham a página: as brancas esperam 1 minuto e reclamam a vitória
const nomePretas = pretas === A ? "Ana" : "Rui";
await pretas.context().close();
await brancas.waitForTimeout(3000);
log("brancas, logo depois:", await txt(brancas, "#on-ausente-txt"), "| reclamar ativo?", !(await brancas.$eval("#b-reclamar", b => b.disabled)));
await brancas.screenshot({ path: OUT + "ausente-espera.png" });
await brancas.waitForTimeout(58500);
log("brancas, ao fim de 1 min:", await txt(brancas, "#on-ausente-txt"), "| reclamar ativo?", !(await brancas.$eval("#b-reclamar", b => b.disabled)));
await brancas.click("#b-reclamar"); await brancas.waitForTimeout(1000);
log("fim:", await txt(brancas, "#estado-txt"), "| Eva:", await txt(C, "#estado-txt"));
await C.click("#b-sala"); await C.waitForTimeout(800);
log("Eva de volta à sala, «A decorrer» visível?", await vis(C, "#on-decorrer"), "| aDecorrer:", JSON.stringify(await rest("aDecorrer")));
// 3) limpeza: uma partida das brancas com 8 dias apaga-se quando elas voltam a entrar
const online = await rest("online"), uidB = Object.keys(online).find(u => online[u].nome === (brancas === A ? "Ana" : "Rui"));
const V = "velha" + Date.now(), criada = Date.now() - 8 * 86400000;
await rest("partidas/" + V, "PUT", { brancas: { uid: uidB, nome: "X" }, pretas: { uid: "outro", nome: "Y" }, tipo: "classico", criada, jogo: { n: 0, l: "-" } });
await rest("aDecorrer/" + V, "PUT", { brancas: "X", pretas: "Y", bu: uidB, pu: "outro" });
await rest(`meus/${uidB}/${V}`, "PUT", true);
log("antes da limpeza:", !!(await rest("partidas/" + V)), !!(await rest("aDecorrer/" + V)), !!(await rest(`meus/${uidB}/${V}`)));
await brancas.click("#b-sala"); await brancas.reload(); await brancas.waitForTimeout(4000);   // a sessão abre sozinha e limpa
log("depois de voltar a entrar:", !!(await rest("partidas/" + V)), !!(await rest("aDecorrer/" + V)), !!(await rest(`meus/${uidB}/${V}`)));
log("a partida acabada há pouco continua lá:", Object.keys((await rest("meus/" + uidB)) || {}).length, "entrada(s) em meus");
log("ERROS:", erros.length ? erros.join("\n") : "nenhum");
await browser.close();
