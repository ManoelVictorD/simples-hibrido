import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

function arquivos(dir: string): string[] {
  return readdirSync(dir).flatMap((nome) => {
    const caminho = join(dir, nome);
    return statSync(caminho).isDirectory() ? arquivos(caminho) : [caminho];
  });
}

const fontes = arquivos('src').filter((f) => /\.(ts|tsx|css)$/.test(f) && !f.includes('__tests__'));

describe('guardas de elevação (piso 694 + design)', () => {
  it('sem innerHTML/outerHTML/document.write/dangerouslySetInnerHTML', () => {
    for (const arquivo of fontes) {
      const conteudo = readFileSync(arquivo, 'utf8');
      expect(conteudo, arquivo).not.toMatch(/innerHTML|outerHTML|document\.write|dangerouslySetInnerHTML/);
    }
  });

  it('arquivo de UI com no máximo 800 linhas (ideal 500)', () => {
    for (const arquivo of fontes.filter((f) => f.endsWith('.tsx'))) {
      const linhas = readFileSync(arquivo, 'utf8').split('\n').length;
      expect(linhas, arquivo).toBeLessThanOrEqual(800);
    }
  });

  it('identidade própria: tokens de livro-caixa uva/laranja, nunca paleta Armadaine', () => {
    const css = readFileSync('src/index.css', 'utf8');
    expect(css).toContain('--papel');
    expect(css).toContain('--uva: #3a123d'); expect(css).toContain('--laranja: #c2511f');
    expect(css.toLowerCase()).not.toContain('#0a1628');
    expect(css.toLowerCase()).not.toContain('#00d4b8');
    expect(css.toLowerCase()).not.toContain('#ffb020');
  });

  it('sem console no código de produção (console silencioso A39)', () => {
    for (const arquivo of fontes.filter((f) => /\.(ts|tsx)$/.test(f))) {
      expect(readFileSync(arquivo, 'utf8'), arquivo).not.toMatch(/console\.(log|info|warn|error|debug)/);
    }
  });
});
