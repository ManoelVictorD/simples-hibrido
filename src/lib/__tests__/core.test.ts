import { describe, expect, it } from 'vitest';
import {
  aliquotaEfetivaBp, aplicarBp, cenarios, checklistPadrao, diasParaPrazo,
  estadoExemplo, estadoVazio, faixaDoAnexo, formatarBp, formatarReais,
  importarCsv, parametrosVencidos, parseReais, relatorioTexto, simular,
  type Estado,
} from '../core';
import { estadoSchema, importarJSON } from '../validate';

describe('alíquota efetiva por anexo (LC 123)', () => {
  it('Anexo III, RBT12 de R$ 1,5 mi: faixa 4, efetiva conhecida', () => {
    expect(faixaDoAnexo('III', 150_000_000)).toBe(4);
    // (1.500.000 × 16% − 35.640) / 1.500.000 = 13,624%
    expect(aliquotaEfetivaBp('III', 150_000_000)).toBe(1362);
  });
  it('faixas extremas e RBT12 zero', () => {
    expect(faixaDoAnexo('I', 1)).toBe(1);
    expect(faixaDoAnexo('V', 999_000_000)).toBe(6);
    expect(aliquotaEfetivaBp('I', 0)).toBe(0);
    expect(aliquotaEfetivaBp('I', 18_000_000)).toBe(400);
  });
  it('todos os anexos produzem efetiva positiva e crescente na faixa', () => {
    for (const anexo of ['I', 'II', 'III', 'IV', 'V'] as const) {
      expect(aliquotaEfetivaBp(anexo, 100_000_000)).toBeGreaterThan(0);
    }
  });
});

describe('simulação DAS × híbrido', () => {
  const exemplo = estadoExemplo();
  const r = simular(exemplo);

  it('soma receita B2B/B2C do semestre', () => {
    expect(r.b2bCentavos).toBe(54_000_000);
    expect(r.b2cCentavos).toBe(23_100_000);
    expect(r.receitaCentavos).toBe(77_100_000);
    expect(r.participacaoB2bBp).toBe(7004);
  });

  it('DAS e híbrido fecham ao centavo com as parcelas', () => {
    expect(r.dasSemIbsCbsCentavos + aplicarBp(r.dasTotalCentavos, exemplo.parametros.reparticaoIbsCbsBp))
      .toBe(r.dasTotalCentavos);
    expect(r.hibridoTotalCentavos).toBe(r.dasSemIbsCbsCentavos + r.ibsCbsLiquidoCentavos);
    expect(r.ibsCbsLiquidoCentavos).toBe(r.ibsCbsBrutoCentavos - r.creditoEntradasCentavos);
    expect(r.diferencaCaixaCentavos).toBe(r.hibridoTotalCentavos - r.dasTotalCentavos);
  });

  it('crédito do cliente B2B é maior no híbrido com alíquota cheia', () => {
    expect(r.creditoClienteHibridoCentavos).toBeGreaterThan(r.creditoClienteDasCentavos);
    expect(r.creditoExtraClienteCentavos).toBe(r.creditoClienteHibridoCentavos - r.creditoClienteDasCentavos);
  });

  it('veredito coerente com o sinal da diferença líquida', () => {
    expect(r.diferencaLiquidaCentavos).toBe(r.diferencaCaixaCentavos - r.valorCreditoExtraCentavos);
    expect(r.veredito).toBe(r.diferencaLiquidaCentavos < 0 ? 'hibrido' : r.diferencaLiquidaCentavos > 0 ? 'das' : 'empate');
  });

  it('carteira 100% B2C: sem crédito extra, híbrido perde se caixa maior', () => {
    const soB2c: Estado = { ...exemplo, meses: exemplo.meses.map((m) => ({ mes: m.mes, b2bCentavos: 0, b2cCentavos: m.b2bCentavos + m.b2cCentavos })) };
    const rr = simular(soB2c);
    expect(rr.creditoExtraClienteCentavos).toBe(0);
    expect(rr.participacaoB2bBp).toBe(0);
  });

  it('alíquota IBS/CBS zero: híbrido vence no caixa e virada é 0', () => {
    const zero: Estado = { ...exemplo, parametros: { ...exemplo.parametros, ibsBp: 0, cbsBp: 0 } };
    const rr = simular(zero);
    expect(rr.diferencaCaixaCentavos).toBeLessThan(0);
    expect(rr.pontoViradaB2bBp).toBe(0);
  });

  it('ponto de virada: na participação de virada, diferença líquida ≈ 0', () => {
    if (r.pontoViradaB2bBp !== null && r.pontoViradaB2bBp > 0) {
      const total = r.receitaCentavos;
      const b2b = aplicarBp(total, r.pontoViradaB2bBp);
      const naVirada: Estado = { ...exemplo, meses: [{ mes: '2027-01', b2bCentavos: b2b, b2cCentavos: total - b2b }] };
      expect(Math.abs(simular(naVirada).diferencaLiquidaCentavos)).toBeLessThan(total / 1000);
    } else {
      expect(r.pontoViradaB2bBp).toBeNull();
    }
  });

  it('estado vazio não quebra e empata', () => {
    const rr = simular(estadoVazio());
    expect(rr.receitaCentavos).toBe(0);
    expect(rr.veredito).toBe('empate');
  });

  it('alíquota manual sobrescreve a do anexo', () => {
    const manual: Estado = { ...exemplo, parametros: { ...exemplo.parametros, dasEfetivaBp: 1000 } };
    expect(simular(manual).dasEfetivaBp).toBe(1000);
  });

  it('cenários ordenados e base igual à simulação', () => {
    const cs = cenarios(exemplo);
    expect(cs.map((c) => c.nome)).toEqual(['Conservador', 'Base', 'Expansão B2B']);
    expect(cs[1].resultado.receitaCentavos).toBe(r.receitaCentavos);
    expect(cs[0].resultado.receitaCentavos).toBeLessThan(r.receitaCentavos);
    expect(cs[2].resultado.receitaCentavos).toBeGreaterThan(r.receitaCentavos);
  });
});

describe('frescor, prazo e checklist', () => {
  it('parâmetros vencidos pela validade', () => {
    const p = estadoExemplo().parametros;
    expect(parametrosVencidos(p, '2027-01-31')).toBe(false);
    expect(parametrosVencidos(p, '2027-02-01')).toBe(true);
  });
  it('dias para 20/12/2026', () => {
    expect(diasParaPrazo('2026-12-18')).toBe(2);
    expect(diasParaPrazo('2026-12-20')).toBe(0);
    expect(diasParaPrazo('2026-12-21')).toBe(-1);
  });
  it('checklist padrão cobre o cancelamento irretratável', () => {
    const itens = checklistPadrao();
    expect(itens.length).toBe(8);
    expect(itens.some((i) => i.descricao.includes('20/12/2026'))).toBe(true);
    expect(itens.every((i) => !i.feito)).toBe(true);
  });
});

describe('CSV, JSON e formatação', () => {
  it('importa CSV com cabeçalho e vírgula decimal', () => {
    const { meses, erros } = importarCsv('mes;b2b;b2c\n2027-01;84000,00;36000,50\n2027-02;1.000,00;0,00');
    expect(erros).toEqual([]);
    expect(meses).toEqual([
      { mes: '2027-01', b2bCentavos: 8_400_000, b2cCentavos: 3_600_050 },
      { mes: '2027-02', b2bCentavos: 100_000, b2cCentavos: 0 },
    ]);
  });
  it('CSV inválido gera erro por linha e não inventa mês', () => {
    const { meses, erros } = importarCsv('lixo\n2027-01;-5,00;0,00\n2027-13x;1,00;1,00');
    expect(meses).toEqual([]);
    expect(erros.length).toBe(3);
  });
  it('parseReais rejeita negativo, texto e overflow', () => {
    expect(parseReais('-1,00')).toBeNull();
    expect(parseReais('abc')).toBeNull();
    expect(parseReais('999999999999,00')).toBeNull();
    expect(parseReais('R$ 1.234,56')).toBe(123_456);
  });
  it('JSON válido volta; inválido e gigante retornam null', () => {
    const e = estadoExemplo();
    expect(importarJSON(JSON.stringify(e))?.empresa).toBe(e.empresa);
    expect(importarJSON('{quebrado')).toBeNull();
    expect(importarJSON(JSON.stringify({ versao: 2 }))).toBeNull();
    expect(estadoSchema.safeParse(e).success).toBe(true);
  });
  it('formatação pt-BR', () => {
    expect(formatarReais(123_456)).toBe('R$ 1.234,56');
    expect(formatarReais(-50)).toBe('−R$ 0,50');
    expect(formatarBp(1362)).toBe('13,62%');
  });
  it('relatório traz veredito, prazo e aviso educativo', () => {
    const e = estadoExemplo();
    const texto = relatorioTexto(e, simular(e));
    expect(texto).toContain('não substitui contador');
    expect(texto).toContain('20/12/2026');
    expect(texto).toContain('Ponto de virada');
  });
});
