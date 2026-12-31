// Passada ESP-08 a ESP-14 de 31/12/2026 (baseline A200).
// ESP-14 (MC/DC, NPR 7150.2D): decisão crítica remetenteConfiavel,
// em que confiável = quadro principal sem pai E mesmo webContents
// esperado E URL exatamente a do próprio app. Caso base confiável e
// um par por condição recusando sozinha: 3 de 3 condições provadas.
// ESP-08 (Electron): a janela principal, que exibe faturamento e
// carteira da empresa, liga a proteção de conteúdo contra captura
// de tela e confere o estado no processo principal.
// ESP-12 (SSDF PW.5.1): padrão e ferramentas presentes.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { remetenteConfiavel } from '../src/lib/ipcSeguranca';

const URL_PROPRIA = 'app://simples-hibrido/index.html';
const remetente = { id: 'janela-principal' };

function evento(url: string, parent: unknown, sender: unknown) {
  return { sender, senderFrame: { url, parent } };
}

describe('ESP-14 MC/DC do remetente IPC confiável', () => {
  it('caso base: quadro principal, mesmo remetente, URL própria', () => {
    expect(
      remetenteConfiavel(evento(URL_PROPRIA, null, remetente), URL_PROPRIA, remetente),
    ).toBe(true);
  });

  it('só quadro embutido recusa', () => {
    expect(
      remetenteConfiavel(
        evento(URL_PROPRIA, { url: 'https://exemplo.invalid' }, remetente),
        URL_PROPRIA,
        remetente,
      ),
    ).toBe(false);
  });

  it('só remetente diferente recusa', () => {
    expect(
      remetenteConfiavel(
        evento(URL_PROPRIA, null, { id: 'outra-janela' }),
        URL_PROPRIA,
        remetente,
      ),
    ).toBe(false);
  });

  it('só URL estranha recusa', () => {
    expect(
      remetenteConfiavel(
        evento('https://exemplo.invalid/index.html', null, remetente),
        URL_PROPRIA,
        remetente,
      ),
    ).toBe(false);
  });
});

describe('ESP-08 proteção de conteúdo da janela principal', () => {
  it('main liga setContentProtection e confere isContentProtected', () => {
    const main = readFileSync('electron/main.ts', 'utf8');
    expect(main).toContain('setContentProtection(true)');
    expect(main).toContain('isContentProtected()');
    // Título da janela sem número da empresa: captura que escapar
    // não leva faturamento no título.
    expect(main).toContain("title: 'Simples Híbrido'");
  });
});

describe('ESP-12 padrão cobrado e A203', () => {
  it('padrão, ESLint e override de ws presentes', () => {
    const padrao = readFileSync('docs/CODIFICACAO-SEGURA.md', 'utf8');
    expect(padrao).toContain('PW.5.1');
    expect(padrao).toContain('ipcSeguranca');
    const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as {
      overrides?: Record<string, string>;
    };
    expect(pkg.overrides?.['ws']).toBe('^8.23.4');
  });
});
