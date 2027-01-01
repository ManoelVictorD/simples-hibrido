// Simples Híbrido — núcleo de cálculo puro (sem DOM, sem rede).
// Decisão: manter IBS/CBS dentro do DAS ou apurar IBS/CBS pelo regime
// regular no 1º semestre de 2027 (Simples Híbrido, Res. CGSN 194/2026;
// cancelamento da opção até 20/12/2026, irretratável para o período).
// Tudo em centavos inteiros e pontos-base (bp): nenhum float de dinheiro.
// Simulação educativa com parâmetros editáveis, datados e com fonte —
// não substitui contador nem a legislação vigente na data da decisão.

export const LIMITES = {
  empresa: 120,
  campo: 200,
  valorCentavos: 9_000_000_000_00,
  meses: 24,
  checklist: 40,
  csvLinhas: 500,
  bp: 10_000,
} as const;

export type Anexo = 'I' | 'II' | 'III' | 'IV' | 'V';

export interface MesReceita {
  mes: string;
  b2bCentavos: number;
  b2cCentavos: number;
}

export interface Parametros {
  dasEfetivaBp: number;
  reparticaoIbsCbsBp: number;
  ibsBp: number;
  cbsBp: number;
  comprasBp: number;
  aproveitamentoClienteBp: number;
  valorCreditoBp: number;
  fonte: string;
  atualizadoEm: string;
  validade: string;
}

export interface ItemChecklist {
  id: string;
  descricao: string;
  responsavel: string;
  feito: boolean;
}

export interface Estado {
  versao: 1;
  empresa: string;
  anexo: Anexo;
  rbt12Centavos: number;
  meses: MesReceita[];
  parametros: Parametros;
  checklist: ItemChecklist[];
}

// Tabelas dos anexos da LC 123/2006 (alíquota nominal em bp, parcela a
// deduzir em centavos), por faixa de RBT12. Referência editável na
// prática pela alíquota efetiva manual — confira a tabela vigente.
const FAIXAS: Record<Anexo, ReadonlyArray<readonly [number, number, number]>> = {
  I: [
    [18_000_000, 400, 0], [36_000_000, 730, 594_000], [72_000_000, 950, 1_386_000],
    [180_000_000, 1070, 2_250_000], [360_000_000, 1430, 8_730_000], [480_000_000, 1900, 37_800_000],
  ],
  II: [
    [18_000_000, 450, 0], [36_000_000, 780, 594_000], [72_000_000, 1000, 1_386_000],
    [180_000_000, 1120, 2_250_000], [360_000_000, 1470, 8_550_000], [480_000_000, 3000, 72_000_000],
  ],
  III: [
    [18_000_000, 600, 0], [36_000_000, 1120, 936_000], [72_000_000, 1350, 1_764_000],
    [180_000_000, 1600, 3_564_000], [360_000_000, 2100, 12_564_000], [480_000_000, 3300, 64_800_000],
  ],
  IV: [
    [18_000_000, 450, 0], [36_000_000, 900, 810_000], [72_000_000, 1020, 1_242_000],
    [180_000_000, 1400, 3_978_000], [360_000_000, 2200, 18_378_000], [480_000_000, 3300, 82_800_000],
  ],
  V: [
    [18_000_000, 1550, 0], [36_000_000, 1800, 450_000], [72_000_000, 1950, 990_000],
    [180_000_000, 2050, 1_710_000], [360_000_000, 2300, 6_210_000], [480_000_000, 3050, 54_000_000],
  ],
};

export function faixaDoAnexo(anexo: Anexo, rbt12Centavos: number): number {
  const faixas = FAIXAS[anexo];
  for (let i = 0; i < faixas.length; i++) {
    if (rbt12Centavos <= faixas[i][0]) return i + 1;
  }
  return faixas.length;
}

export function aliquotaEfetivaBp(anexo: Anexo, rbt12Centavos: number): number {
  if (rbt12Centavos <= 0) return 0;
  const [, nominalBp, deducao] = FAIXAS[anexo][faixaDoAnexo(anexo, rbt12Centavos) - 1];
  const efetiva = (rbt12Centavos * nominalBp) / 10_000 - deducao;
  return Math.max(0, Math.round((efetiva / rbt12Centavos) * 10_000));
}

export function aplicarBp(centavos: number, bp: number): number {
  return Math.round((centavos * bp) / 10_000);
}

export interface Resultado {
  receitaCentavos: number;
  b2bCentavos: number;
  b2cCentavos: number;
  participacaoB2bBp: number;
  dasEfetivaBp: number;
  dasTotalCentavos: number;
  dasSemIbsCbsCentavos: number;
  ibsCbsBrutoCentavos: number;
  creditoEntradasCentavos: number;
  ibsCbsLiquidoCentavos: number;
  hibridoTotalCentavos: number;
  diferencaCaixaCentavos: number;
  creditoClienteDasCentavos: number;
  creditoClienteHibridoCentavos: number;
  creditoExtraClienteCentavos: number;
  valorCreditoExtraCentavos: number;
  diferencaLiquidaCentavos: number;
  veredito: 'das' | 'hibrido' | 'empate';
  pontoViradaB2bBp: number | null;
  pontoViradaAliquotaBp: number | null;
}

export function simular(estado: Estado): Resultado {
  const p = estado.parametros;
  const b2b = estado.meses.reduce((s, m) => s + m.b2bCentavos, 0);
  const b2c = estado.meses.reduce((s, m) => s + m.b2cCentavos, 0);
  const receita = b2b + b2c;
  const dasBp = p.dasEfetivaBp > 0 ? p.dasEfetivaBp : aliquotaEfetivaBp(estado.anexo, estado.rbt12Centavos);
  const combinadaBp = p.ibsBp + p.cbsBp;

  const dasTotal = aplicarBp(receita, dasBp);
  const parcelaIbsCbsDas = aplicarBp(dasTotal, p.reparticaoIbsCbsBp);
  const dasSem = dasTotal - parcelaIbsCbsDas;
  const bruto = aplicarBp(receita, combinadaBp);
  const creditoEntradas = Math.min(bruto, aplicarBp(aplicarBp(receita, p.comprasBp), combinadaBp));
  const liquido = bruto - creditoEntradas;
  const hibridoTotal = dasSem + liquido;
  const diferencaCaixa = hibridoTotal - dasTotal;

  const creditoClienteDas = aplicarBp(aplicarBp(b2b, dasBp), p.reparticaoIbsCbsBp);
  const creditoClienteHibrido = aplicarBp(aplicarBp(b2b, combinadaBp), p.aproveitamentoClienteBp);
  // Arredondamento único sobre a fração exata: subtrair dois valores já
  // arredondados em duas etapas fazia o crédito extra cair 1 centavo ao
  // aumentar o B2B (contraexemplo do fuzz: B2B 265239340 -> 265239343).
  // Os componentes exibidos seguem arredondados por parcela, então o extra
  // pode diferir da subtração deles em no máximo 1 centavo.
  const creditoExtra = Math.round(
    (b2b * (combinadaBp * p.aproveitamentoClienteBp - dasBp * p.reparticaoIbsCbsBp)) / 100_000_000,
  );
  const valorCreditoExtra = aplicarBp(Math.max(0, creditoExtra), p.valorCreditoBp);
  const diferencaLiquida = diferencaCaixa - valorCreditoExtra;

  const porRealB2b = (combinadaBp * p.aproveitamentoClienteBp) / 10_000
    - (dasBp * p.reparticaoIbsCbsBp) / 10_000;
  const k = (porRealB2b * p.valorCreditoBp) / 10_000 / 10_000;
  let pontoViradaB2bBp: number | null = null;
  if (receita > 0 && k > 0 && diferencaCaixa > 0) {
    const b2bVirada = diferencaCaixa / k;
    if (b2bVirada <= receita) pontoViradaB2bBp = Math.round((b2bVirada / receita) * 10_000);
  } else if (diferencaCaixa <= 0) {
    pontoViradaB2bBp = 0;
  }

  const coefX = receita * (1 - p.comprasBp / 10_000)
    - (b2b * p.aproveitamentoClienteBp * p.valorCreditoBp) / 10_000 / 10_000;
  const constX = -parcelaIbsCbsDas + (creditoClienteDas * p.valorCreditoBp) / 10_000;
  let pontoViradaAliquotaBp: number | null = null;
  if (coefX > 0) {
    const x = -constX / coefX;
    if (x >= 0 && x <= 1) pontoViradaAliquotaBp = Math.round(x * 10_000);
  }

  return {
    receitaCentavos: receita,
    b2bCentavos: b2b,
    b2cCentavos: b2c,
    participacaoB2bBp: receita > 0 ? Math.round((b2b / receita) * 10_000) : 0,
    dasEfetivaBp: dasBp,
    dasTotalCentavos: dasTotal,
    dasSemIbsCbsCentavos: dasSem,
    ibsCbsBrutoCentavos: bruto,
    creditoEntradasCentavos: creditoEntradas,
    ibsCbsLiquidoCentavos: liquido,
    hibridoTotalCentavos: hibridoTotal,
    diferencaCaixaCentavos: diferencaCaixa,
    creditoClienteDasCentavos: creditoClienteDas,
    creditoClienteHibridoCentavos: creditoClienteHibrido,
    creditoExtraClienteCentavos: creditoExtra,
    valorCreditoExtraCentavos: valorCreditoExtra,
    diferencaLiquidaCentavos: diferencaLiquida,
    veredito: diferencaLiquida === 0 ? 'empate' : diferencaLiquida < 0 ? 'hibrido' : 'das',
    pontoViradaB2bBp,
    pontoViradaAliquotaBp,
  };
}

export interface Cenario {
  nome: string;
  descricao: string;
  resultado: Resultado;
}

export function cenarios(estado: Estado): Cenario[] {
  const variar = (fatorReceitaBp: number, deslocaB2bBp: number): Estado => ({
    ...estado,
    meses: estado.meses.map((m) => {
      const total = aplicarBp(m.b2bCentavos + m.b2cCentavos, fatorReceitaBp);
      const b2bBase = aplicarBp(m.b2bCentavos, fatorReceitaBp);
      const b2b = Math.min(total, Math.max(0, b2bBase + aplicarBp(total, deslocaB2bBp)));
      return { mes: m.mes, b2bCentavos: b2b, b2cCentavos: total - b2b };
    }),
  });
  return [
    { nome: 'Conservador', descricao: 'Receita −20% e carteira 10 p.p. mais B2C', resultado: simular(variar(8_000, -1_000)) },
    { nome: 'Base', descricao: 'Os números digitados, sem ajuste', resultado: simular(estado) },
    { nome: 'Expansão B2B', descricao: 'Receita +20% e carteira 10 p.p. mais B2B', resultado: simular(variar(12_000, 1_000)) },
  ];
}

export function parametrosVencidos(p: Parametros, hojeIso: string): boolean {
  return p.validade < hojeIso;
}

export const PRAZO_CANCELAMENTO = '2026-12-20';

export function diasParaPrazo(hojeIso: string): number {
  const ms = Date.parse(`${PRAZO_CANCELAMENTO}T00:00:00Z`) - Date.parse(`${hojeIso}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}

export function checklistPadrao(): ItemChecklist[] {
  const itens = [
    'Conferir a opção vigente no Portal do Simples Nacional (regime regular IBS/CBS do 1º semestre de 2027)',
    'Rodar a simulação com faturamento e carteira B2B/B2C reais e guardar o relatório',
    'Validar alíquotas e repartição IBS/CBS com o contador (fonte e data registradas)',
    'Perguntar aos maiores clientes B2B se aproveitam o crédito integral de IBS/CBS',
    'Decidir e registrar a decisão com responsável e data (o cancelamento é irretratável no período)',
    'Se for cancelar: protocolar o cancelamento até 20/12/2026 e guardar o comprovante',
    'Avisar clientes B2B e ajustar contratos e preços conforme o regime escolhido',
    'Preparar a apuração do 1º semestre de 2027 (documentos fiscais e créditos de entrada)',
  ];
  return itens.map((descricao, i) => ({ id: `item-${i + 1}`, descricao, responsavel: '', feito: false }));
}

export function estadoExemplo(): Estado {
  const meses: MesReceita[] = [
    ['2027-01', 8_400_000, 3_600_000], ['2027-02', 7_900_000, 3_400_000],
    ['2027-03', 9_200_000, 3_800_000], ['2027-04', 8_800_000, 3_900_000],
    ['2027-05', 9_600_000, 4_100_000], ['2027-06', 10_100_000, 4_300_000],
  ].map(([mes, b2bCentavos, b2cCentavos]) => ({
    mes: mes as string, b2bCentavos: b2bCentavos as number, b2cCentavos: b2cCentavos as number,
  }));
  return {
    versao: 1,
    empresa: 'Empresa exemplo (fictícia)',
    anexo: 'III',
    rbt12Centavos: 150_000_000,
    meses,
    parametros: {
      dasEfetivaBp: 0,
      reparticaoIbsCbsBp: 3_300,
      ibsBp: 1_770,
      cbsBp: 880,
      comprasBp: 3_500,
      aproveitamentoClienteBp: 9_000,
      valorCreditoBp: 5_000,
      fonte: 'Parâmetros ilustrativos de nascimento, substitua pelas alíquotas oficiais vigentes (LC 214/2025, Res. CGSN 194/2026) com o contador',
      atualizadoEm: '2026-12-18',
      validade: '2027-01-31',
    },
    checklist: checklistPadrao(),
  };
}

export function estadoVazio(): Estado {
  const base = estadoExemplo();
  return {
    ...base,
    empresa: '',
    rbt12Centavos: 0,
    meses: base.meses.map((m) => ({ mes: m.mes, b2bCentavos: 0, b2cCentavos: 0 })),
    checklist: checklistPadrao(),
  };
}

export function importarCsv(texto: string): { meses: MesReceita[]; erros: string[] } {
  const meses: MesReceita[] = [];
  const erros: string[] = [];
  const linhas = texto.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  for (const [i, linha] of linhas.entries()) {
    if (i === 0 && /^mes\b/i.test(linha)) continue;
    if (meses.length >= LIMITES.csvLinhas) { erros.push('Limite de linhas do CSV atingido.'); break; }
    const partes = linha.split(';').map((p) => p.trim());
    if (partes.length !== 3 || !/^\d{4}-\d{2}$/.test(partes[0])) {
      erros.push(`Linha ${i + 1}: formato esperado mes;b2b;b2c (ex.: 2027-01;84000,00;36000,00).`);
      continue;
    }
    const b2b = parseReais(partes[1]);
    const b2c = parseReais(partes[2]);
    if (b2b === null || b2c === null) {
      erros.push(`Linha ${i + 1}: valor inválido ou negativo.`);
      continue;
    }
    meses.push({ mes: partes[0], b2bCentavos: b2b, b2cCentavos: b2c });
  }
  return { meses, erros };
}

export function parseReais(texto: string): number | null {
  const limpo = texto.replace(/^R\$\s?/, '').replace(/\./g, '').replace(',', '.').trim();
  if (!/^\d+(\.\d{1,2})?$/.test(limpo)) return null;
  const centavos = Math.round(Number(limpo) * 100);
  return centavos <= LIMITES.valorCentavos ? centavos : null;
}

export function formatarReais(centavos: number): string {
  const sinal = centavos < 0 ? '−' : '';
  const abs = Math.abs(centavos);
  const inteiro = Math.floor(abs / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sinal}R$ ${inteiro},${String(abs % 100).padStart(2, '0')}`;
}

export function formatarBp(bp: number): string {
  return `${(bp / 100).toFixed(2).replace('.', ',')}%`;
}

export function relatorioTexto(estado: Estado, r: Resultado): string {
  const linhas = [
    'SIMPLES HÍBRIDO, relatório de simulação (educativo, não substitui contador)',
    `Empresa: ${estado.empresa || '(sem nome)'} · Anexo ${estado.anexo} · RBT12 ${formatarReais(estado.rbt12Centavos)}`,
    `Parâmetros: ${estado.parametros.fonte} · atualizados em ${estado.parametros.atualizadoEm} · validade ${estado.parametros.validade}`,
    `Receita do semestre: ${formatarReais(r.receitaCentavos)} (B2B ${formatarReais(r.b2bCentavos)} · B2C ${formatarReais(r.b2cCentavos)})`,
    `DAS (IBS/CBS dentro): ${formatarReais(r.dasTotalCentavos)} à alíquota efetiva de ${formatarBp(r.dasEfetivaBp)}`,
    `Híbrido: DAS sem IBS/CBS ${formatarReais(r.dasSemIbsCbsCentavos)} + IBS/CBS líquido ${formatarReais(r.ibsCbsLiquidoCentavos)} = ${formatarReais(r.hibridoTotalCentavos)}`,
    `Diferença de caixa (híbrido − DAS): ${formatarReais(r.diferencaCaixaCentavos)}`,
    `Crédito extra ao cliente B2B: ${formatarReais(r.creditoExtraClienteCentavos)} (valor estimado para a empresa: ${formatarReais(r.valorCreditoExtraCentavos)})`,
    `Diferença líquida: ${formatarReais(r.diferencaLiquidaCentavos)} → ${r.veredito === 'hibrido' ? 'híbrido vantajoso nestes parâmetros' : r.veredito === 'das' ? 'manter IBS/CBS no DAS nestes parâmetros' : 'empate'}`,
    `Ponto de virada: ${r.pontoViradaB2bBp === null ? 'sem virada entre 0% e 100% de B2B' : `${formatarBp(r.pontoViradaB2bBp)} de B2B`} · alíquota combinada de virada: ${r.pontoViradaAliquotaBp === null ? '-' : formatarBp(r.pontoViradaAliquotaBp)}`,
    'Prazo do cancelamento da opção: 20/12/2026 (irretratável para o período, Res. CGSN 194/2026).',
  ];
  return linhas.join('\n');
}
