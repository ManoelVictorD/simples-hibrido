import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { estadoExemplo, importarCsv, simular, type Estado } from '../core';
import { importarJSON } from '../validate';

const centavos = fc.integer({ min: 0, max: 500_000_000 });
const bp = fc.integer({ min: 0, max: 10_000 });

describe('propriedades (fuzz)', () => {
  it('simulação nunca produz NaN nem quebra com entradas extremas', () => {
    fc.assert(fc.property(
      fc.array(fc.record({ b2bCentavos: centavos, b2cCentavos: centavos }), { minLength: 1, maxLength: 12 }),
      bp, bp, bp, bp, bp,
      (meses, ibsBp, cbsBp, comprasBp, aproveitamentoClienteBp, valorCreditoBp) => {
        const base = estadoExemplo();
        const estado: Estado = {
          ...base,
          meses: meses.map((m, i) => ({ mes: `2027-${String((i % 12) + 1).padStart(2, '0')}`, ...m })),
          parametros: { ...base.parametros, ibsBp, cbsBp, comprasBp, aproveitamentoClienteBp, valorCreditoBp },
        };
        const r = simular(estado);
        for (const valor of Object.values(r)) {
          if (typeof valor === 'number') expect(Number.isFinite(valor)).toBe(true);
        }
        expect(r.receitaCentavos).toBe(r.b2bCentavos + r.b2cCentavos);
        expect(r.ibsCbsLiquidoCentavos).toBeGreaterThanOrEqual(0);
        expect(r.creditoEntradasCentavos).toBeLessThanOrEqual(r.ibsCbsBrutoCentavos);
        if (r.pontoViradaB2bBp !== null) {
          expect(r.pontoViradaB2bBp).toBeGreaterThanOrEqual(0);
          expect(r.pontoViradaB2bBp).toBeLessThanOrEqual(10_000);
        }
      },
    ), { numRuns: 200 });
  });

  it('mais B2B nunca reduz o crédito extra do cliente (metamórfico)', () => {
    fc.assert(fc.property(centavos, centavos, (b2b, extra) => {
      const base = estadoExemplo();
      const mk = (v: number): Estado => ({
        ...base, meses: [{ mes: '2027-01', b2bCentavos: v, b2cCentavos: 10_000_000 }],
      });
      expect(simular(mk(b2b + extra)).creditoExtraClienteCentavos)
        .toBeGreaterThanOrEqual(simular(mk(b2b)).creditoExtraClienteCentavos);
    }), { numRuns: 100 });
  });

  it('regressão: B2B 265239340 + 3 centavos não reduz o crédito extra', () => {
    const base = estadoExemplo();
    const mk = (v: number): Estado => ({
      ...base, meses: [{ mes: '2027-01', b2bCentavos: v, b2cCentavos: 10_000_000 }],
    });
    expect(simular(mk(265_239_343)).creditoExtraClienteCentavos)
      .toBeGreaterThanOrEqual(simular(mk(265_239_340)).creditoExtraClienteCentavos);
  });

  it('CSV e JSON arbitrários nunca lançam exceção', () => {
    fc.assert(fc.property(fc.string({ maxLength: 2000 }), (texto) => {
      expect(() => importarCsv(texto)).not.toThrow();
      expect(() => importarJSON(texto)).not.toThrow();
    }), { numRuns: 100 });
  });
});
