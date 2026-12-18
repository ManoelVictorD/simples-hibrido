import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Regressão de personalidade (AUD-01): papel pautado de contador
// contemporâneo — roxo uva profundo, laranja queimado, grade de
// livro-caixa; nunca Armadaine, nunca o holerite do modelo.
const css = readFileSync('src/index.css', 'utf8');

describe('personalidade — livro-caixa uva/laranja', () => {
  it('tokens uva, laranja e pauta presentes', () => {
    expect(css).toContain('--uva: #3a123d');
    expect(css).toContain('--laranja: #c2511f');
    expect(css).toContain('--papel: #fbf5ea');
    expect(css).toContain('repeating-linear-gradient');
  });
  it('sem paleta Armadaine nem resíduo do modelo', () => {
    const baixo = css.toLowerCase();
    expect(baixo).not.toContain('#0a1628');
    expect(baixo).not.toContain('#00d4b8');
    expect(baixo).not.toContain('#ffb020');
    expect(baixo).not.toContain('#f7f1de');
    expect(baixo).not.toContain('#1d3f8f');
  });
});
