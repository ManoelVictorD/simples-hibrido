// Elevação UI (nascimento 18/12/2026): axe + regressão visual em 3
// tamanhos de janela (desktop maximizada 1440×900, média 1024×768 e
// mínima suportada do app 900×620) + performance budget.
// Uso: node scripts/elevacao-ui.mjs [--update-baseline]
// Ferramentas reais e fixadas (devDependencies): axe-core, playwright-core, pngjs.
// Falha (exit != 0) com violação axe critical/serious, estouro de budget
// (bytes transferidos ou tempo de load), overflow horizontal ou diff
// visual acima do teto em qualquer viewport.
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { closeSync, existsSync, fstatSync, mkdirSync, openSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { extname, join, normalize } from "node:path";

const ROOT = "dist";
const ENTRY = "index.html";
const BUDGET_BYTES = 348000; // teto ratchet: medido 316.411 bytes no nascimento 18/12/2026 + margem de ~10% registrada em docs/MATRIZ-TESTES.md
const BUDGET_MS = 8000; // ratchet ESP-15: teto apertado de 20000 (frouxo) para 8000
const MAX_DIFF_RATIO = 0.02;
// Demo web pública também em tablet/celular: overflow + axe + console
// (sem baseline visual — o app desktop tem mínima de 900px, mas a demo
// no Pages é aberta em qualquer tela; auditoria especializada 18/12/2026
// achou overflow de 84px em 768px e 40px em 390px fora deste gate).
const VIEWPORTS_DEMO = [
  { nome: "tablet-demo", width: 768, height: 1024 },
  { nome: "mobile-demo", width: 390, height: 844 },
];
const VIEWPORTS = [
  { nome: "desktop", width: 1440, height: 900, baseline: "tests/visual/baseline-desktop.png" },
  { nome: "media", width: 1024, height: 768, baseline: "tests/visual/baseline-media.png" },
  { nome: "minima", width: 900, height: 620, baseline: "tests/visual/baseline-minima.png" },
];

const requireFrom = createRequire(join(process.cwd(), "package.json"));
const { chromium } = requireFrom("playwright-core");
const { PNG } = requireFrom("pngjs");
const axePath = requireFrom.resolve("axe-core/axe.min.js");

function findChrome() {
  if (process.env.CHROME_PATH && existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
  if (process.env.CHROMIUM_EXECUTABLE && existsSync(process.env.CHROMIUM_EXECUTABLE)) return process.env.CHROMIUM_EXECUTABLE;
  const cache = join(homedir(), ".cache", "ms-playwright");
  if (existsSync(cache)) {
    for (const entry of readdirSync(cache).sort().reverse()) {
      for (const rel of ["chrome-headless-shell-linux64/chrome-headless-shell", "chrome-linux/chrome", "chrome-linux64/chrome"]) {
        const candidate = join(cache, entry, rel);
        if (existsSync(candidate)) return candidate;
      }
    }
  }
  for (const name of ["google-chrome-stable", "google-chrome", "chromium", "chromium-browser"]) {
    for (const dir of (process.env.PATH || "").split(":")) {
      const candidate = join(dir, name);
      if (existsSync(candidate)) return candidate;
    }
  }
  throw new Error("Chromium não encontrado (CHROME_PATH, cache do Playwright ou PATH).");
}

const MIME = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".ico": "image/x-icon", ".woff": "font/woff", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };

// Leitura sem TOCTOU (CodeQL js/file-system-race): abre uma vez, confere
// o descritor e lê dele — nunca existsSync/statSync antes de ler.
function lerArquivo(caminho) {
  let fd;
  try {
    fd = openSync(caminho, "r");
    if (!fstatSync(fd).isFile()) return null;
    return readFileSync(fd);
  } catch {
    return null;
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}

const server = createServer((req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname);
  const rel = normalize(urlPath === "/" ? ENTRY : urlPath.slice(1));
  if (rel.startsWith("..")) { res.writeHead(403).end(); return; }
  let conteudo = lerArquivo(join(process.cwd(), ROOT, rel));
  let servido = rel;
  if (conteudo === null && rel.includes("/")) {
    const semBase = rel.split("/").slice(1).join("/");
    conteudo = lerArquivo(join(process.cwd(), ROOT, semBase));
    servido = semBase;
  }
  if (conteudo === null) { res.writeHead(404, { "content-type": "application/json" }).end("{}"); return; }
  res.writeHead(200, { "content-type": MIME[extname(servido)] || "application/octet-stream" });
  res.end(conteudo);
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}/`;

let browser;
try {
  browser = await chromium.launch({ executablePath: findChrome(), args: ["--no-sandbox"] });
  const fonte = (nome) => readFileSync(join(process.cwd(), "tests/visual", nome)).toString("base64");
  const estiloFonte = `
    @font-face { font-family: "FonteElevacao"; font-weight: 400; src: url(data:font/woff2;base64,${fonte("fonte-elevacao.woff2")}) format("woff2"); }
    @font-face { font-family: "FonteElevacao"; font-weight: 700; src: url(data:font/woff2;base64,${fonte("fonte-elevacao-Bold.woff2")}) format("woff2"); }
    * { font-family: "FonteElevacao", sans-serif !important; }
    html, body { scrollbar-width: none !important; }
    ::-webkit-scrollbar { width: 0 !important; height: 0 !important; }`;

  const falhasVisuais = [];
  for (const viewport of VIEWPORTS) {
    const page = await browser.newPage({
      bypassCSP: true,
      viewport: { width: viewport.width, height: viewport.height },
      reducedMotion: "reduce",
    });
    let bytes = 0;
    const vistas = new Set();
    page.on("response", async (response) => {
      if (vistas.has(response.url())) return;
      vistas.add(response.url());
      try {
        const cabecalho = response.headers()["content-length"];
        bytes += cabecalho !== undefined ? Number(cabecalho) : (await response.body()).length;
      } catch { /* corpo indisponível */ }
    });
    const started = Date.now();
    // Data congelada: a contagem regressiva do prazo não pode quebrar a baseline.
    await page.clock.install({ time: new Date("2026-12-18T12:00:00-03:00") });
    await page.goto(base, { waitUntil: "networkidle", timeout: 30000 });
    await page.waitForTimeout(800);
    const loadMs = Date.now() - started;

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (overflow > 0) throw new Error(`overflow horizontal de ${overflow}px em ${viewport.nome} (${viewport.width}×${viewport.height})`);

    await page.addScriptTag({ path: axePath });
    const axe = await page.evaluate(async () => await window.axe.run(document, { resultTypes: ["violations"] }));
    const KNOWN = {};
    const blocking = axe.violations.filter(
      (v) => ["critical", "serious"].includes(v.impact) && v.nodes.length > (KNOWN[v.id] || 0),
    );
    console.log(`[${viewport.nome}] axe: ${axe.violations.length} violações (${blocking.length} bloqueantes)`);
    for (const v of axe.violations) console.log(`  [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} nós)`);
    if (blocking.length) throw new Error(`axe: ${blocking.length} violações critical/serious em ${viewport.nome}`);

    console.log(`[${viewport.nome}] performance: ${bytes} bytes (budget ${BUDGET_BYTES}), load ${loadMs}ms (budget ${BUDGET_MS}ms)`);
    if (bytes > BUDGET_BYTES) throw new Error(`budget de bytes estourado: ${bytes} > ${BUDGET_BYTES}`);
    if (loadMs > BUDGET_MS) throw new Error(`budget de load estourado: ${loadMs}ms > ${BUDGET_MS}ms`);

    await page.addStyleTag({ content: estiloFonte });
    await page.evaluate(async () => { await document.fonts.ready; });
    await page.waitForTimeout(300);
    const shot = await page.screenshot({ animations: "disabled" });
    if (process.argv.includes("--update-baseline")) {
      mkdirSync(join(process.cwd(), "tests/visual"), { recursive: true });
      writeFileSync(join(process.cwd(), viewport.baseline), shot);
      console.log(`[${viewport.nome}] baseline atualizada: ${viewport.baseline} (${shot.length} bytes) — revisão visual obrigatória`);
    } else {
      const expected = PNG.sync.read(readFileSync(join(process.cwd(), viewport.baseline)));
      const actual = PNG.sync.read(shot);
      if (expected.width !== actual.width || expected.height !== actual.height) {
        throw new Error(`visual ${viewport.nome}: dimensões diferem da baseline`);
      }
      let diff = 0;
      for (let i = 0; i < expected.data.length; i += 4) {
        if (Math.abs(expected.data[i] - actual.data[i]) > 16 || Math.abs(expected.data[i + 1] - actual.data[i + 1]) > 16 || Math.abs(expected.data[i + 2] - actual.data[i + 2]) > 16) diff++;
      }
      const ratio = diff / (expected.width * expected.height);
      if (ratio > MAX_DIFF_RATIO) {
        writeFileSync(join(process.cwd(), "tests/visual", `actual-${viewport.nome}.png`), shot);
        falhasVisuais.push(`${viewport.nome}: diff ${(ratio * 100).toFixed(2)}%`);
      }
      console.log(`[${viewport.nome}] visual-regression: diff ${(ratio * 100).toFixed(3)}% (máx ${MAX_DIFF_RATIO * 100}%)`);

    }
    await page.close();
  }
  for (const viewport of VIEWPORTS_DEMO) {
    const page = await browser.newPage({
      bypassCSP: true,
      viewport: { width: viewport.width, height: viewport.height },
      reducedMotion: "reduce",
    });
    const mensagens = [];
    page.on("console", (msg) => mensagens.push(`console.${msg.type()}: ${msg.text()}`));
    page.on("pageerror", (erro) => mensagens.push(`pageerror: ${erro.message}`));
    await page.clock.install({ time: new Date("2026-12-18T12:00:00-03:00") });
    await page.goto(base, { waitUntil: "networkidle", timeout: 30000 });
    await page.waitForTimeout(800);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (overflow > 0) throw new Error(`overflow horizontal de ${overflow}px em ${viewport.nome} (${viewport.width}×${viewport.height})`);
    if (mensagens.length) throw new Error(`console não silencioso em ${viewport.nome}: ${mensagens.join("; ")}`);
    await page.addScriptTag({ path: axePath });
    const axe = await page.evaluate(async () => await window.axe.run(document, { resultTypes: ["violations"] }));
    const blocking = axe.violations.filter((v) => ["critical", "serious"].includes(v.impact));
    console.log(`[${viewport.nome}] overflow 0, console 0, axe: ${axe.violations.length} violações (${blocking.length} bloqueantes)`);
    if (blocking.length) throw new Error(`axe: ${blocking.length} violações critical/serious em ${viewport.nome}`);
    await page.close();
  }
  if (falhasVisuais.length) throw new Error(`regressão visual acima do teto — ${falhasVisuais.join("; ")}`);
  console.log("elevacao-ui: OK (3 viewports do app + tablet/mobile da demo)");
} finally {
  if (browser) await browser.close();
  server.close();
}
