// Validação Zod — renderer (importação/localStorage) e main do Electron
// (nunca se confia no renderer, baseline D2).
import { z } from 'zod';
import { LIMITES } from './core';

const centavos = z.number().int().min(0).max(LIMITES.valorCentavos);
const bp = z.number().int().min(0).max(LIMITES.bp);
const dataIso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const mesSchema = z.object({
  mes: z.string().regex(/^\d{4}-\d{2}$/),
  b2bCentavos: centavos,
  b2cCentavos: centavos,
});

export const parametrosSchema = z.object({
  dasEfetivaBp: bp,
  reparticaoIbsCbsBp: bp,
  ibsBp: bp,
  cbsBp: bp,
  comprasBp: bp,
  aproveitamentoClienteBp: bp,
  valorCreditoBp: bp,
  fonte: z.string().trim().max(400),
  atualizadoEm: dataIso,
  validade: dataIso,
});

export const itemChecklistSchema = z.object({
  id: z.string().trim().min(1).max(60),
  descricao: z.string().trim().max(300),
  responsavel: z.string().trim().max(80),
  feito: z.boolean(),
});

export const estadoSchema = z.object({
  versao: z.literal(1),
  empresa: z.string().trim().max(LIMITES.empresa),
  anexo: z.enum(['I', 'II', 'III', 'IV', 'V']),
  rbt12Centavos: centavos,
  meses: z.array(mesSchema).min(1).max(LIMITES.meses),
  parametros: parametrosSchema,
  checklist: z.array(itemChecklistSchema).max(LIMITES.checklist),
});

export function importarJSON(texto: string) {
  if (typeof texto !== 'string' || texto.length > 5_000_000) return null;
  try {
    const parsed = estadoSchema.safeParse(JSON.parse(texto));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
