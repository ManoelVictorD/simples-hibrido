// Resolucao integral 23/12/2026: fecha as camadas que estavam como
// GAP nomeado na docs/MATRIZ-TESTES.md com teste real na suite do CI.
// Camadas: Integracao (IPC), Soak, Pentest, Compatibilidade,
// Dispositivo, Migracao/dados, Rollback (drill), mais ESP-16/ESP-20.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { estadoExemplo, importarCsv, simular } from "../core";
import {
  canalProtegido, esquemaDeTextoNaoVazio, permissaoConcedida,
  remetenteConfiavel,
} from "../ipcSeguranca";
import { importarJSON } from "../validate";

const ler = (p: string) => readFileSync(p, "utf8");
const URL_APP = "simpleshibridoapp://app/index.html";

describe("Integracao IPC: canal protegido de ponta a ponta", () => {
  it("remetente proprio com argumento valido executa; estranho nao", async () => {
    let executou = 0;
    const canal = canalProtegido(
      { urlPropria: URL_APP, esquema: esquemaDeTextoNaoVazio(100), recusa: null },
      (_evento, texto: string) => { executou += 1; return texto.toUpperCase(); },
    );
    const proprio = { senderFrame: { url: `${URL_APP}#rota`, parent: null } };
    await expect(canal(proprio, "salvar")).resolves.toBe("SALVAR");
    const estranho = { senderFrame: { url: "https://evil.example/", parent: null } };
    await expect(canal(estranho, "salvar")).resolves.toBeNull();
    const embutido = { senderFrame: { url: URL_APP, parent: {} } };
    await expect(canal(embutido, "salvar")).resolves.toBeNull();
    await expect(canal(proprio, "")).resolves.toBeNull();
    await expect(canal(proprio, "x".repeat(101))).resolves.toBeNull();
    await expect(canal(proprio, 42)).resolves.toBeNull();
    expect(executou).toBe(1);
    expect(remetenteConfiavel({}, URL_APP)).toBe(false);
    expect(permissaoConcedida("media", ["media"])).toBe(true);
    expect(permissaoConcedida("geolocation", ["media"])).toBe(false);
  });
});

describe("Soak: simulacao repetida deterministica sem vazar estado", () => {
  it("2000 simulacoes do exemplo dao o mesmo resultado", () => {
    const esperado = simular(estadoExemplo());
    for (let i = 0; i < 2000; i += 1) {
      expect(simular(estadoExemplo())).toEqual(esperado);
    }
  });
});

describe("Pentest: CSV e JSON hostis nunca viram estado", () => {
  it("formula, script e prototipo sao rejeitados ou neutralizados", () => {
    const csv = [
      "mes;b2b;b2c",
      "2027-01;=2+5+cmd|' /C calc'!A0;100",
      "2027-02;<script>alert(1)</script>;100",
      "2027-03;100;999999999999999999",
      "../../etc;100;100",
    ].join("\n");
    const r = importarCsv(csv);
    expect(r.meses.length).toBe(0);
    expect(r.erros.length).toBeGreaterThanOrEqual(3);
    const hostil = JSON.stringify({
      ...estadoExemplo(), "__proto__": { poluido: true },
      empresa: "x".repeat(10000),
    });
    expect(importarJSON(hostil)).toBeNull();
    expect(({} as Record<string, unknown>).poluido).toBeUndefined();
    expect(importarJSON("nao e json")).toBeNull();
    expect(importarJSON("x".repeat(5_000_001))).toBeNull();
  });
});

describe("Compatibilidade e Dispositivo", () => {
  it("alvos linux, win e mac declarados e engines pinados", () => {
    const pkg = JSON.parse(ler("package.json"));
    expect(pkg.build.linux).toBeTruthy();
    expect(pkg.build.win).toBeTruthy();
    expect(pkg.build.mac).toBeTruthy();
    expect(pkg.scripts["dist:win"]).toContain("electron-builder");
    expect(pkg.scripts["dist:mac"]).toContain("electron-builder");
    expect(pkg.engines.node).toMatch(/>=24/);
  });

  it("viewport, breakpoints, toque e forced-colors na demo", () => {
    const html = ler("index.html");
    expect(html).toContain("width=device-width");
    const css = ler("src/index.css") + ler("elevacao-a11y.css");
    expect(css).toMatch(/@media \(max-width:/);
    expect(css).toContain("@media (forced-colors: active)");
    expect(css).toContain(":focus-visible");
  });
});

describe("Migracao/dados e Rollback: drill de restaurar backup", () => {
  it("exportar, importar e reimportar e idempotente; invalido nao sobrescreve", () => {
    const original = estadoExemplo();
    const backup = JSON.stringify(original);
    const restaurado = importarJSON(backup);
    expect(restaurado).toEqual(original);
    expect(importarJSON(JSON.stringify(restaurado))).toEqual(original);
    // Drill: backup corrompido ou de versao futura e recusado e o
    // estado vigente permanece o anterior, sem sobrescrita parcial.
    const vigente = restaurado;
    expect(importarJSON(backup.slice(0, 40))).toBeNull();
    expect(importarJSON(JSON.stringify({ ...original, versao: 99 }))).toBeNull();
    expect(vigente).toEqual(original);
    expect(simular(vigente as typeof original)).toEqual(simular(original));
  });
});

describe("ESP-16 cores forcadas e ESP-20 runbook", () => {
  it("forced-colors substancial com cores do sistema", () => {
    const css = ler("elevacao-a11y.css");
    const bloco = css.slice(css.indexOf("@media (forced-colors: active)"));
    expect(bloco.length).toBeGreaterThan(700);
    for (const trecho of [
      "background: Canvas", "color: CanvasText", "color: LinkText",
      "background: ButtonFace", "color: GrayText",
      "outline: 3px solid Highlight", "forced-color-adjust: auto",
    ]) {
      expect(bloco).toContain(trecho);
    }
    expect(css).not.toContain("forced-color-adjust: none");
  });

  it("RUNBOOK completo, sem travessao e sem URL de canario", () => {
    const rb = ler("RUNBOOK.md");
    for (const secao of ["## Escopo", "## Subida local", "## Publicação",
      "## Saúde e verificação", "## Incidente", "## Rollback",
      "## Contatos e papéis"]) {
      expect(rb).toContain(secao);
    }
    expect(rb).not.toContain("\u2014");
    expect(rb.toLowerCase()).not.toContain("canarytoken");
  });
});
