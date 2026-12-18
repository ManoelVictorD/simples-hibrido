// QA visual (A94): guarda de que o gate de screenshot nos 3 viewports
// continua existindo — desktop 1440×900, tablet/média 1024×768 e
// mínima 900×620, com baselines versionadas e axe no mesmo script.
// A demo web pública entra no mesmo gate em 768×1024 e 390×844
// (overflow + axe + console): a auditoria especializada de 18/12/2026
// achou overflow nessas larguras fora do gate — nunca mais só revisão.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const raiz = process.cwd();

describe('gate visual de 3 viewports', () => {
  it('script captura screenshot desktop, tablet e mínima com axe e overflow', () => {
    const script = readFileSync(join(raiz, 'scripts/elevacao-ui.mjs'), 'utf8');
    expect(script).toContain('page.screenshot');
    expect(script).toContain('width: 1440');
    expect(script).toContain('width: 1024');
    expect(script).toContain('width: 900');
    expect(script).toContain('width: 768');
    expect(script).toContain('width: 390');
    expect(script).toContain('axe');
    expect(script).toContain('overflow');
    expect(script).toContain('visual-regression');
  });

  it('baselines dos 3 viewports estão versionadas e não vazias', () => {
    for (const nome of ['baseline-desktop.png', 'baseline-media.png', 'baseline-minima.png']) {
      const caminho = join(raiz, 'tests/visual', nome);
      expect(existsSync(caminho), nome).toBe(true);
      expect(statSync(caminho).size, nome).toBeGreaterThan(10_000);
    }
  });
});
