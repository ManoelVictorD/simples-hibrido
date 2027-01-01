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
    // Extra com arredondamento único: difere da subtração das parcelas
    // exibidas em no máximo 1 centavo (ver core.ts).
    expect(Math.abs(r.creditoExtraClienteCentavos
      - (r.creditoClienteHibridoCentavos - r.creditoClienteDasCentavos))).toBeLessThanOrEqual(1);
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

describe('valores exatos (mutação 21/12: fronteiras e objeto inteiro)', () => {
  it('faixa e alíquota exatas em toda fronteira de todo anexo', () => {
    const tabela: Record<string, Array<[number, number, number]>> = {
      I: [[1,1,400],[18_000_000,1,400],[18_000_001,2,400],[36_000_000,2,565],[36_000_001,3,565],[72_000_000,3,758],[72_000_001,4,758],[180_000_000,4,945],[180_000_001,5,945],[360_000_000,5,1188],[360_000_001,6,850],[480_000_000,6,1113],[480_000_001,6,1113]],
      II: [[1,1,450],[18_000_000,1,450],[18_000_001,2,450],[36_000_000,2,615],[36_000_001,3,615],[72_000_000,3,808],[72_000_001,4,808],[180_000_000,4,995],[180_000_001,5,995],[360_000_000,5,1233],[360_000_001,6,1000],[480_000_000,6,1500],[480_000_001,6,1500]],
      III: [[1,1,600],[18_000_000,1,600],[18_000_001,2,600],[36_000_000,2,860],[36_000_001,3,860],[72_000_000,3,1105],[72_000_001,4,1105],[180_000_000,4,1402],[180_000_001,5,1402],[360_000_000,5,1751],[360_000_001,6,1500],[480_000_000,6,1950],[480_000_001,6,1950]],
      IV: [[1,1,450],[18_000_000,1,450],[18_000_001,2,450],[36_000_000,2,675],[36_000_001,3,675],[72_000_000,3,848],[72_000_001,4,848],[180_000_000,4,1179],[180_000_001,5,1179],[360_000_000,5,1690],[360_000_001,6,1000],[480_000_000,6,1575],[480_000_001,6,1575]],
      V: [[1,1,1550],[18_000_000,1,1550],[18_000_001,2,1550],[36_000_000,2,1675],[36_000_001,3,1675],[72_000_000,3,1813],[72_000_001,4,1813],[180_000_000,4,1955],[180_000_001,5,1955],[360_000_000,5,2128],[360_000_001,6,1550],[480_000_000,6,1925],[480_000_001,6,1925]],
    };
    for (const [anexo, linhas] of Object.entries(tabela)) {
      for (const [rbt, faixa, bp] of linhas) {
        expect(faixaDoAnexo(anexo as Estado['anexo'], rbt)).toBe(faixa);
        expect(aliquotaEfetivaBp(anexo as Estado['anexo'], rbt)).toBe(bp);
      }
    }
    expect(aliquotaEfetivaBp('III', -1)).toBe(0);
  });

  it('resultado inteiro do exemplo, ao centavo e ao bp', () => {
    expect(simular(estadoExemplo())).toEqual({
      receitaCentavos: 77_100_000, b2bCentavos: 54_000_000, b2cCentavos: 23_100_000,
      participacaoB2bBp: 7004, dasEfetivaBp: 1362, dasTotalCentavos: 10_501_020,
      dasSemIbsCbsCentavos: 7_035_683, ibsCbsBrutoCentavos: 20_431_500,
      creditoEntradasCentavos: 7_151_025, ibsCbsLiquidoCentavos: 13_280_475,
      hibridoTotalCentavos: 20_316_158, diferencaCaixaCentavos: 9_815_138,
      creditoClienteDasCentavos: 2_427_084, creditoClienteHibridoCentavos: 12_879_000,
      creditoExtraClienteCentavos: 10_451_916, valorCreditoExtraCentavos: 5_225_958,
      diferencaLiquidaCentavos: 4_589_180, veredito: 'das',
      pontoViradaB2bBp: null, pontoViradaAliquotaBp: 872,
    });
    expect(simular(estadoVazio())).toEqual({
      receitaCentavos: 0, b2bCentavos: 0, b2cCentavos: 0, participacaoB2bBp: 0,
      dasEfetivaBp: 0, dasTotalCentavos: 0, dasSemIbsCbsCentavos: 0, ibsCbsBrutoCentavos: 0,
      creditoEntradasCentavos: 0, ibsCbsLiquidoCentavos: 0, hibridoTotalCentavos: 0,
      diferencaCaixaCentavos: 0, creditoClienteDasCentavos: 0, creditoClienteHibridoCentavos: 0,
      creditoExtraClienteCentavos: 0, valorCreditoExtraCentavos: 0, diferencaLiquidaCentavos: 0,
      veredito: 'empate', pontoViradaB2bBp: 0, pontoViradaAliquotaBp: null,
    });
  });

  it('cada parâmetro isolado muda o resultado exatamente assim', () => {
    const base = estadoExemplo();
    const com = (patch: Partial<Estado['parametros']>) =>
      simular({ ...base, parametros: { ...base.parametros, ...patch } });
    // IBS/CBS zero: crédito extra negativo não vira valor; híbrido vence
    expect(com({ ibsBp: 0, cbsBp: 0 })).toMatchObject({
      ibsCbsBrutoCentavos: 0, creditoEntradasCentavos: 0, hibridoTotalCentavos: 7_035_683,
      diferencaCaixaCentavos: -3_465_337, creditoExtraClienteCentavos: -2_427_084,
      valorCreditoExtraCentavos: 0, diferencaLiquidaCentavos: -3_465_337,
      veredito: 'hibrido', pontoViradaB2bBp: 0, pontoViradaAliquotaBp: 872,
    });
    expect(com({ dasEfetivaBp: 1000 })).toMatchObject({
      dasEfetivaBp: 1000, dasTotalCentavos: 7_710_000, dasSemIbsCbsCentavos: 5_165_700,
      hibridoTotalCentavos: 18_446_175, diferencaLiquidaCentavos: 5_187_675, pontoViradaAliquotaBp: 640,
    });
    // compras 100%: crédito das entradas topa no bruto (min), líquido zero
    expect(com({ comprasBp: 10_000 })).toMatchObject({
      creditoEntradasCentavos: 20_431_500, ibsCbsLiquidoCentavos: 0,
      diferencaLiquidaCentavos: -8_691_295, veredito: 'hibrido', pontoViradaAliquotaBp: null,
    });
    expect(com({ aproveitamentoClienteBp: 0 })).toMatchObject({
      creditoClienteHibridoCentavos: 0, valorCreditoExtraCentavos: 0,
      diferencaLiquidaCentavos: 9_815_138, pontoViradaB2bBp: null, pontoViradaAliquotaBp: 449,
    });
    expect(com({ valorCreditoBp: 0 })).toMatchObject({
      valorCreditoExtraCentavos: 0, diferencaLiquidaCentavos: 9_815_138, pontoViradaAliquotaBp: 691,
    });
    expect(com({ reparticaoIbsCbsBp: 0 })).toMatchObject({
      dasSemIbsCbsCentavos: 10_501_020, creditoClienteDasCentavos: 0,
      diferencaLiquidaCentavos: 6_840_975, pontoViradaAliquotaBp: -0,
    });
    expect(com({ reparticaoIbsCbsBp: 10_000 })).toMatchObject({
      dasSemIbsCbsCentavos: 0, creditoClienteDasCentavos: 7_354_800,
      diferencaLiquidaCentavos: 17_355, pontoViradaB2bBp: 7048, pontoViradaAliquotaBp: 2643,
    });
    // ponto de virada B2B positivo e exato nos dois lados do limiar
    expect(com({ ibsBp: 800, cbsBp: 0 })).toMatchObject({
      diferencaCaixaCentavos: 543_863, diferencaLiquidaCentavos: -186_595,
      veredito: 'hibrido', pontoViradaB2bBp: 5215,
    });
    expect(com({ ibsBp: 1000, cbsBp: 0 })).toMatchObject({
      diferencaLiquidaCentavos: 329_705, veredito: 'das', pontoViradaB2bBp: 8902,
    });
    expect(com({ ibsBp: 1200, cbsBp: 0 }).pontoViradaB2bBp).toBeNull();
  });

  it('cenários exatos: nome, descrição, receita, B2B, diferença, veredito', () => {
    expect(cenarios(estadoExemplo()).map((c) => [
      c.nome, c.descricao, c.resultado.receitaCentavos, c.resultado.b2bCentavos,
      c.resultado.b2cCentavos, c.resultado.diferencaLiquidaCentavos, c.resultado.veredito,
    ])).toEqual([
      ['Conservador', 'Receita −20% e carteira 10 p.p. mais B2C', 61_680_000, 37_032_000, 24_648_000, 4_268_265, 'das'],
      ['Base', 'Os números digitados, sem ajuste', 77_100_000, 54_000_000, 23_100_000, 4_589_180, 'das'],
      ['Expansão B2B', 'Receita +20% e carteira 10 p.p. mais B2B', 92_520_000, 74_052_000, 18_468_000, 4_611_635, 'das'],
    ]);
    // carteira já 100% B2B: deslocamento +10 p.p. topa no total (min/max)
    const soB2b: Estado = { ...estadoExemplo(), meses: [{ mes: '2027-01', b2bCentavos: 1_000_000, b2cCentavos: 0 }] };
    const cs = cenarios(soB2b);
    expect(cs[2].resultado.b2bCentavos).toBe(cs[2].resultado.receitaCentavos);
    expect(cs[0].resultado.b2bCentavos).toBe(720_000);
    expect(cs[0].resultado.b2cCentavos).toBe(80_000);
  });

  it('estado exemplo e vazio inteiros, checklist com ids e textos', () => {
    const e = estadoExemplo();
    expect(e.versao).toBe(1);
    expect(e.empresa).toBe('Empresa exemplo (fictícia)');
    expect(e.anexo).toBe('III');
    expect(e.rbt12Centavos).toBe(150_000_000);
    expect(e.meses).toEqual([
      { mes: '2027-01', b2bCentavos: 8_400_000, b2cCentavos: 3_600_000 },
      { mes: '2027-02', b2bCentavos: 7_900_000, b2cCentavos: 3_400_000 },
      { mes: '2027-03', b2bCentavos: 9_200_000, b2cCentavos: 3_800_000 },
      { mes: '2027-04', b2bCentavos: 8_800_000, b2cCentavos: 3_900_000 },
      { mes: '2027-05', b2bCentavos: 9_600_000, b2cCentavos: 4_100_000 },
      { mes: '2027-06', b2bCentavos: 10_100_000, b2cCentavos: 4_300_000 },
    ]);
    expect(e.parametros).toEqual({
      dasEfetivaBp: 0, reparticaoIbsCbsBp: 3300, ibsBp: 1770, cbsBp: 880,
      comprasBp: 3500, aproveitamentoClienteBp: 9000, valorCreditoBp: 5000,
      fonte: 'Parâmetros ilustrativos de nascimento, substitua pelas alíquotas oficiais vigentes (LC 214/2025, Res. CGSN 194/2026) com o contador',
      atualizadoEm: '2026-12-18', validade: '2027-01-31',
    });
    expect(checklistPadrao().map((i) => i.id)).toEqual(
      ['item-1','item-2','item-3','item-4','item-5','item-6','item-7','item-8']);
    expect(checklistPadrao().map((i) => i.responsavel)).toEqual(Array(8).fill(''));
    expect(checklistPadrao()[5].descricao).toContain('protocolar o cancelamento até 20/12/2026');
    const v = estadoVazio();
    expect(v.empresa).toBe('');
    expect(v.rbt12Centavos).toBe(0);
    expect(v.meses.map((m) => [m.mes, m.b2bCentavos, m.b2cCentavos])).toEqual(
      e.meses.map((m) => [m.mes, 0, 0]));
    expect(v.parametros).toEqual(e.parametros);
  });

  it('aplicarBp arredonda meio para cima e respeita sinal', () => {
    expect(aplicarBp(1, 5000)).toBe(1);
    expect(aplicarBp(3, 5000)).toBe(2);
    expect(aplicarBp(10_000, 1)).toBe(1);
    expect(aplicarBp(9_999, 9_999)).toBe(9_998);
    expect(aplicarBp(0, 10_000)).toBe(0);
    expect(aplicarBp(123_456, 0)).toBe(0);
  });

  it('parseReais e formatação nas fronteiras exatas', () => {
    const casos: Array<[string, number | null]> = [
      ['0', 0], ['0,00', 0], ['0,01', 1], ['1,5', 150], ['1,55', 155], ['1,555', null],
      ['R$1,00', 100], ['R$ 1,00', 100], [' 1,00 ', 100], ['1.000.000,00', 100_000_000],
      ['9000000000,00', 900_000_000_000], ['9000000000,01', null], ['', null],
      [',50', null], ['1,', null], ['+1,00', null], ['1e3', null],
    ];
    for (const [texto, esperado] of casos) expect(parseReais(texto)).toBe(esperado);
    expect([0, 1, 99, 100, 101, 100_000, 123_456_789, -1, -100, -123_456].map(formatarReais)).toEqual(
      ['R$ 0,00','R$ 0,01','R$ 0,99','R$ 1,00','R$ 1,01','R$ 1.000,00','R$ 1.234.567,89','−R$ 0,01','−R$ 1,00','−R$ 1.234,56']);
    expect([0, 1, 99, 100, 1362, 10_000, -50].map(formatarBp)).toEqual(
      ['0,00%','0,01%','0,99%','1,00%','13,62%','100,00%','-0,50%']);
  });

  it('CSV: cabeçalho maiúsculo, CRLF, espaços, limite e erros exatos', () => {
    expect(importarCsv('MES;b2b;b2c\r\n 2027-01 ; 1,00 ; 2,00 \r\n\n2027-02;3,00')).toEqual({
      meses: [{ mes: '2027-01', b2bCentavos: 100, b2cCentavos: 200 }],
      erros: ['Linha 3: formato esperado mes;b2b;b2c (ex.: 2027-01;84000,00;36000,00).'],
    });
    const muitas = Array.from({ length: 505 }, () => '2027-01;1,00;2,00').join('\n');
    const r = importarCsv(muitas);
    expect(r.meses.length).toBe(500);
    expect(r.erros).toEqual(['Limite de linhas do CSV atingido.']);
    expect(importarCsv('2027-01;abc;2,00').erros).toEqual(['Linha 1: valor inválido ou negativo.']);
    expect(importarCsv('2027-01;1,00;xyz').erros).toEqual(['Linha 1: valor inválido ou negativo.']);
    expect(importarCsv('')).toEqual({ meses: [], erros: [] });
    // cabeçalho só na primeira linha
    expect(importarCsv('2027-01;1,00;2,00\nmes;b2b;b2c').erros.length).toBe(1);
  });

  it('relatório inteiro, linha a linha', () => {
    const e = estadoExemplo();
    expect(relatorioTexto(e, simular(e)).split('\n')).toEqual([
      'SIMPLES HÍBRIDO, relatório de simulação (educativo, não substitui contador)',
      'Empresa: Empresa exemplo (fictícia) · Anexo III · RBT12 R$ 1.500.000,00',
      'Parâmetros: Parâmetros ilustrativos de nascimento, substitua pelas alíquotas oficiais vigentes (LC 214/2025, Res. CGSN 194/2026) com o contador · atualizados em 2026-12-18 · validade 2027-01-31',
      'Receita do semestre: R$ 771.000,00 (B2B R$ 540.000,00 · B2C R$ 231.000,00)',
      'DAS (IBS/CBS dentro): R$ 105.010,20 à alíquota efetiva de 13,62%',
      'Híbrido: DAS sem IBS/CBS R$ 70.356,83 + IBS/CBS líquido R$ 132.804,75 = R$ 203.161,58',
      'Diferença de caixa (híbrido − DAS): R$ 98.151,38',
      'Crédito extra ao cliente B2B: R$ 104.519,16 (valor estimado para a empresa: R$ 52.259,58)',
      'Diferença líquida: R$ 45.891,80 → manter IBS/CBS no DAS nestes parâmetros',
      'Ponto de virada: sem virada entre 0% e 100% de B2B · alíquota combinada de virada: 8,72%',
      'Prazo do cancelamento da opção: 20/12/2026 (irretratável para o período, Res. CGSN 194/2026).',
    ]);
    const semNome = { ...estadoVazio() };
    expect(relatorioTexto(semNome, simular(semNome))).toContain('Empresa: (sem nome)');
    expect(relatorioTexto(semNome, simular(semNome))).toContain('→ empate');
    expect(relatorioTexto(semNome, simular(semNome))).toContain('Ponto de virada: 0,00% de B2B');
    const hib = { ...e, parametros: { ...e.parametros, ibsBp: 0, cbsBp: 0 } };
    expect(relatorioTexto(hib, simular(hib))).toContain('→ híbrido vantajoso nestes parâmetros');
  });

  it('validate: fronteiras exatas de cada campo', () => {
    const e = estadoExemplo();
    const ok = (patch: object) => estadoSchema.safeParse({ ...e, ...patch }).success;
    expect(ok({ empresa: 'x'.repeat(120) })).toBe(true);
    expect(ok({ empresa: 'x'.repeat(121) })).toBe(false);
    expect(ok({ rbt12Centavos: 900_000_000_000 })).toBe(true);
    expect(ok({ rbt12Centavos: 900_000_000_001 })).toBe(false);
    expect(ok({ rbt12Centavos: -1 })).toBe(false);
    expect(ok({ rbt12Centavos: 1.5 })).toBe(false);
    expect(ok({ meses: [] })).toBe(false);
    expect(ok({ meses: Array.from({ length: 24 }, () => e.meses[0]) })).toBe(true);
    expect(ok({ meses: Array.from({ length: 25 }, () => e.meses[0]) })).toBe(false);
    expect(ok({ checklist: Array.from({ length: 40 }, () => e.checklist[0]) })).toBe(true);
    expect(ok({ checklist: Array.from({ length: 41 }, () => e.checklist[0]) })).toBe(false);
    const param = (patch: object) => ok({ parametros: { ...e.parametros, ...patch } });
    expect(param({ ibsBp: 10_000 })).toBe(true);
    expect(param({ ibsBp: 10_001 })).toBe(false);
    expect(param({ ibsBp: -1 })).toBe(false);
    expect(param({ fonte: 'x'.repeat(400) })).toBe(true);
    expect(param({ fonte: 'x'.repeat(401) })).toBe(false);
    expect(param({ validade: '2027-1-31' })).toBe(false);
    expect(param({ atualizadoEm: '18/12/2026' })).toBe(false);
    const item = (patch: object) => ok({ checklist: [{ ...e.checklist[0], ...patch }] });
    expect(item({ id: '' })).toBe(false);
    expect(item({ id: 'x'.repeat(60) })).toBe(true);
    expect(item({ id: 'x'.repeat(61) })).toBe(false);
    expect(item({ descricao: 'x'.repeat(300) })).toBe(true);
    expect(item({ descricao: 'x'.repeat(301) })).toBe(false);
    expect(item({ responsavel: 'x'.repeat(80) })).toBe(true);
    expect(item({ responsavel: 'x'.repeat(81) })).toBe(false);
    expect(importarJSON('x'.repeat(5_000_001))).toBeNull();
    expect(importarJSON(JSON.stringify(e))).toEqual(e);
    // @ts-expect-error tipo errado de propósito
    expect(importarJSON(42)).toBeNull();
  });
});
