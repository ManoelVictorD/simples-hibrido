import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../App';

describe('App — Simples Híbrido', () => {
  beforeEach(() => { window.localStorage.clear(); });

  it('abre com exemplo fictício, veredito, prazo e ponto de virada', async () => {
    render(<App />);
    expect(await screen.findByRole('heading', { name: /Simples Híbrido/ })).toBeTruthy();
    expect(screen.getByText(/Veredito da simulação/)).toBeTruthy();
    expect(screen.getByText(/cancelar a opção até 20\/12\/2026/)).toBeTruthy();
    expect(screen.getByText(/Ponto de virada da carteira/)).toBeTruthy();
    expect(screen.getByText(/não substitui contador/)).toBeTruthy();
    expect(screen.getByText(/Checklist do cancelamento/)).toBeTruthy();
  });

  it('importa CSV e atualiza a receita', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: /Simples Híbrido/ });
    fireEvent.click(screen.getByRole('button', { name: 'Importar CSV' }));
    expect(await screen.findByText(/Meses importados: 1/)).toBeTruthy();
  });

  it('CSV inválido mostra erro sem quebrar', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: /Simples Híbrido/ });
    fireEvent.change(screen.getByLabelText(/Importar meses em CSV/), { target: { value: 'lixo' } });
    fireEvent.click(screen.getByRole('button', { name: 'Importar CSV' }));
    expect(await screen.findByRole('alert')).toBeTruthy();
  });

  it('começar do zero mostra estado vazio com próxima ação', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: /Simples Híbrido/ });
    fireEvent.click(screen.getByRole('button', { name: 'Começar do zero' }));
    expect(await screen.findByText(/Nenhuma receita digitada/)).toBeTruthy();
  });

  it('relatório imprimível abre e fecha; checklist marca', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: /Simples Híbrido/ });
    fireEvent.click(screen.getByRole('button', { name: 'Relatório imprimível' }));
    expect(await screen.findByText(/relatório de simulação/)).toBeTruthy();
    const caixas = screen.getAllByRole('checkbox');
    fireEvent.click(caixas[0]);
    await waitFor(() => expect(screen.getByText(/Checklist do cancelamento \(1\/8\)/)).toBeTruthy());
  });

  it('JSON inválido é recusado com erro', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: /Simples Híbrido/ });
    fireEvent.change(screen.getByLabelText(/Estado em JSON/), { target: { value: '{x' } });
    fireEvent.click(screen.getByRole('button', { name: 'Importar JSON' }));
    expect(await screen.findByText(/JSON inválido/)).toBeTruthy();
  });
});

describe('App — interações completas', () => {
  beforeEach(() => { window.localStorage.clear(); });

  it('edita empresa, anexo, mês e parâmetros', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: /Simples Híbrido/ });
    fireEvent.change(screen.getByLabelText('Empresa'), { target: { value: 'Padaria Central' } });
    fireEvent.change(screen.getByLabelText('Anexo do Simples'), { target: { value: 'I' } });
    const b2b = screen.getByLabelText('B2B de 2027-01');
    fireEvent.change(b2b, { target: { value: '90000,00' } });
    fireEvent.blur(b2b);
    const ibs = screen.getByLabelText(/IBS \(%\)/);
    fireEvent.change(ibs, { target: { value: '18,00' } });
    fireEvent.blur(ibs);
    fireEvent.change(screen.getByLabelText('Fonte dos parâmetros'), { target: { value: 'LC 214/2025' } });
    expect(screen.getByDisplayValue('Padaria Central')).toBeTruthy();
  });

  it('valor inválido no mês volta ao anterior', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: /Simples Híbrido/ });
    const b2c = screen.getByLabelText('B2C de 2027-01') as HTMLInputElement;
    const antes = b2c.value;
    fireEvent.change(b2c, { target: { value: 'abc' } });
    fireEvent.blur(b2c);
    expect(b2c.value).toBe(antes);
  });

  it('exporta e reimporta JSON válido', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: /Simples Híbrido/ });
    const { estadoExemplo } = await import('../../lib/core');
    fireEvent.change(screen.getByLabelText(/Estado em JSON/), {
      target: { value: JSON.stringify({ ...estadoExemplo(), empresa: 'Importada Ltda' }) },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Importar JSON' }));
    expect(await screen.findByText(/Estado importado do JSON/)).toBeTruthy();
    expect(screen.getByDisplayValue('Importada Ltda')).toBeTruthy();
  });

  it('exemplo fictício recarrega e responsável do checklist edita', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: /Simples Híbrido/ });
    fireEvent.click(screen.getByRole('button', { name: 'Exemplo fictício' }));
    expect(await screen.findByText(/Exemplo fictício carregado/)).toBeTruthy();
    const resp = screen.getAllByPlaceholderText('Responsável')[0];
    fireEvent.change(resp, { target: { value: 'Maria' } });
    expect(screen.getByDisplayValue('Maria')).toBeTruthy();
  });
});

describe('App — exportação e campos', () => {
  beforeEach(() => { window.localStorage.clear(); });

  it('exportar JSON gera download local', async () => {
    const criar = vi.fn(() => 'blob:teste');
    const revogar = vi.fn();
    URL.createObjectURL = criar;
    URL.revokeObjectURL = revogar;
    render(<App />);
    await screen.findByRole('heading', { name: /Simples Híbrido/ });
    fireEvent.click(screen.getByRole('button', { name: 'Exportar JSON' }));
    expect(await screen.findByText(/Estado exportado em JSON/)).toBeTruthy();
    expect(criar).toHaveBeenCalled();
  });

  it('campo de reais e percentual inválidos revertem', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: /Simples Híbrido/ });
    const rbt = screen.getByLabelText(/Receita bruta 12 meses/) as HTMLInputElement;
    fireEvent.change(rbt, { target: { value: 'xyz' } });
    fireEvent.blur(rbt);
    expect(rbt.value).toContain('1500000');
    const cbs = screen.getByLabelText(/CBS \(%\)/) as HTMLInputElement;
    fireEvent.change(cbs, { target: { value: '999' } });
    fireEvent.blur(cbs);
    expect(cbs.value).toBe('8,80');
  });
});

describe('App — estado carregando (A95/F75)', () => {
  beforeEach(() => { window.localStorage.clear(); });

  it('mostra skeleton com aria-busy enquanto o estado salvo não chega, sem números do exemplo', async () => {
    const { estadoExemplo } = await import('../../lib/core');
    let resolver: (valor: unknown) => void = () => undefined;
    const pendente = new Promise<unknown>((resolve) => { resolver = resolve; });
    window.simplesHibrido = {
      carregarEstado: () => pendente,
      salvarEstado: async () => true,
      infoApp: async () => ({ version: 'teste', platform: 'teste' }),
    };
    try {
      const { container } = render(<App />);
      // carregando: status anunciado, skeleton presente, grade real ausente
      expect(screen.getByRole('status', { name: /Carregando os números salvos/ })).toBeTruthy();
      expect(container.querySelectorAll('.esqueleto-cartao')).toHaveLength(3);
      expect(container.querySelector('main')?.getAttribute('aria-busy')).toBe('true');
      expect(screen.queryByText(/Veredito da simulação/)).toBeNull();
      // chega o estado salvo: skeleton sai, conteúdo real entra
      resolver({ ...estadoExemplo(), empresa: 'Salva Ltda' });
      expect(await screen.findByDisplayValue('Salva Ltda')).toBeTruthy();
      expect(screen.queryByText(/Carregando os números salvos/)).toBeNull();
      expect(container.querySelectorAll('.esqueleto-cartao')).toHaveLength(0);
      expect(container.querySelector('main')?.getAttribute('aria-busy')).toBe('false');
    } finally {
      delete window.simplesHibrido;
    }
  });
});

describe('App — valores e interações exatas (mutação 21/12)', () => {
  beforeEach(() => { window.localStorage.clear(); });

  it('mostra os números exatos do exemplo em cada cartão', async () => {
    const { container } = render(<App />);
    await screen.findByRole('heading', { name: /Simples Híbrido/ });
    const texto = container.textContent ?? '';
    for (const trecho of [
      'Manter IBS/CBS dentro do DAS compensa nestes números',
      'Diferença líquida de R$ 45.891,80',
      'caixa R$ 98.151,38',
      'R$ 771.000,00', '70,04%', '13,62%', 'R$ 132.804,75',
      'R$ 105.010,20', 'R$ 203.161,58', 'R$ 104.519,16',
      'R$ 70.356,83', 'R$ 204.315,00', '−R$ 71.510,25',
      'R$ 24.270,84', 'R$ 128.790,00',
      'Não há virada entre 0% e 100% de B2B',
      'Alíquota combinada IBS+CBS de virada: 8,72%',
      'sua carteira: 70,04%',
      'Conservador', 'R$ 42.682,65', 'Expansão B2B', 'R$ 46.116,35',
      'Checklist do cancelamento (0/8)',
      'prazo vencido',
    ]) expect(texto).toContain(trecho);
    // barras proporcionais exatas ao maior valor
    const barras = container.querySelectorAll('.barra');
    expect(barras.length).toBe(3);
    expect((barras[0] as HTMLElement).style.width).toBe(`${(10_501_020 / 20_316_158) * 100}%`);
    expect((barras[1] as HTMLElement).style.width).toBe('100%');
    expect((barras[2] as HTMLElement).style.width).toBe(`${(10_451_916 / 20_316_158) * 100}%`);
    const marcador = container.querySelector('.marcador') as HTMLElement;
    expect(marcador.style.left).toBe('70.04%');
    expect(container.querySelector('.virada')).toBeNull();
  });

  it('cada campo de parâmetro muda o estado e a tela', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: /Simples Híbrido/ });
    const mudarPct = (rotulo: RegExp, valor: string) => {
      const campo = screen.getByLabelText(rotulo);
      fireEvent.change(campo, { target: { value: valor } });
      fireEvent.blur(campo);
    };
    mudarPct(/Alíquota efetiva do DAS/, '10,00');
    expect(await screen.findByText('10,00%')).toBeTruthy();
    mudarPct(/Parcela IBS\/CBS dentro do DAS/, '0,00');
    mudarPct(/Compras com crédito/, '100,00');
    mudarPct(/Aproveitamento do cliente B2B/, '0,00');
    mudarPct(/Valor do crédito extra/, '0,00');
    mudarPct(/CBS \(%\)/, '0,00');
    mudarPct(/IBS \(%\)/, '0,00');
    // sem IBS/CBS e sem repartição: híbrido empata/vence no caixa
    expect(await screen.findByText(/O híbrido já empata ou vence no caixa/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Fonte dos parâmetros'), { target: { value: 'Fonte nova' } });
    expect(await screen.findByText(/Fonte dos parâmetros: Fonte nova/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Atualizados em'), { target: { value: '2026-12-21' } });
    expect(await screen.findByText(/atualizados em 2026-12-21/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Validade'), { target: { value: '2020-01-01' } });
    expect(await screen.findByText(/PARÂMETROS VENCIDOS/)).toBeTruthy();
  });

  it('percentual nas fronteiras 0 e 100 vale; fora reverte', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: /Simples Híbrido/ });
    const ibs = screen.getByLabelText(/IBS \(%\)/) as HTMLInputElement;
    fireEvent.change(ibs, { target: { value: '100' } }); fireEvent.blur(ibs);
    expect((screen.getByLabelText(/IBS \(%\)/) as HTMLInputElement).value).toBe('100,00');
    const ibs2 = screen.getByLabelText(/IBS \(%\)/) as HTMLInputElement;
    fireEvent.change(ibs2, { target: { value: '100,01' } }); fireEvent.blur(ibs2);
    expect((screen.getByLabelText(/IBS \(%\)/) as HTMLInputElement).value).toBe('100,00');
    const ibs3 = screen.getByLabelText(/IBS \(%\)/) as HTMLInputElement;
    fireEvent.change(ibs3, { target: { value: '-1' } }); fireEvent.blur(ibs3);
    expect((screen.getByLabelText(/IBS \(%\)/) as HTMLInputElement).value).toBe('100,00');
    const ibs4 = screen.getByLabelText(/IBS \(%\)/) as HTMLInputElement;
    fireEvent.change(ibs4, { target: { value: '0' } }); fireEvent.blur(ibs4);
    expect((screen.getByLabelText(/IBS \(%\)/) as HTMLInputElement).value).toBe('0,00');
  });

  it('mês B2C editado, RBT12 editado e anexo mudam os números', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: /Simples Híbrido/ });
    const b2c = screen.getByLabelText('B2C de 2027-06');
    fireEvent.change(b2c, { target: { value: '0,00' } }); fireEvent.blur(b2c);
    expect(await screen.findByText('R$ 728.000,00')).toBeTruthy();
    const rbt = screen.getByLabelText(/Receita bruta 12 meses/);
    fireEvent.change(rbt, { target: { value: '180000,00' } }); fireEvent.blur(rbt);
    expect(await screen.findByText('6,00%')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Anexo do Simples'), { target: { value: 'V' } });
    expect(await screen.findByText('15,50%')).toBeTruthy();
  });

  it('CSV com erro parcial importa o válido e mostra o erro; relatório alterna', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: /Simples Híbrido/ });
    fireEvent.change(screen.getByLabelText(/Importar meses em CSV/), {
      target: { value: 'mes;b2b;b2c\n2027-01;1000,00;500,00\nlixo' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Importar CSV' }));
    expect(await screen.findByText(/Meses importados: 1/)).toBeTruthy();
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByText('R$ 1.500,00')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Relatório imprimível' }));
    expect(await screen.findByRole('button', { name: 'Ocultar relatório' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Ocultar relatório' }));
    expect(await screen.findByRole('button', { name: 'Relatório imprimível' })).toBeTruthy();
    expect(screen.queryByText(/relatório de simulação \(educativo/)).toBeNull();
  });

  it('checklist marca e desmarca cada item; responsável por item', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: /Simples Híbrido/ });
    const caixas = screen.getAllByRole('checkbox');
    expect(caixas.length).toBe(8);
    fireEvent.click(caixas[7]);
    await waitFor(() => expect(screen.getByText(/Checklist do cancelamento \(1\/8\)/)).toBeTruthy());
    fireEvent.click(screen.getAllByRole('checkbox')[7]);
    await waitFor(() => expect(screen.getByText(/Checklist do cancelamento \(0\/8\)/)).toBeTruthy());
    const resps = screen.getAllByPlaceholderText('Responsável');
    fireEvent.change(resps[7], { target: { value: 'João' } });
    expect(screen.getByDisplayValue('João')).toBeTruthy();
    expect((resps[0] as HTMLInputElement).value).toBe('');
  });

  it('começar do zero: empate, receita zero e mensagem exata', async () => {
    const { container } = render(<App />);
    await screen.findByRole('heading', { name: /Simples Híbrido/ });
    fireEvent.click(screen.getByRole('button', { name: 'Começar do zero' }));
    expect(await screen.findByText(/Folha em branco: digite os números da empresa/)).toBeTruthy();
    expect(screen.getByText(/Empate nestes números/)).toBeTruthy();
    expect(screen.getByText(/Nenhuma receita digitada ainda/)).toBeTruthy();
    expect(container.textContent).toContain('0,00%');
    fireEvent.click(screen.getByRole('button', { name: 'Exemplo fictício' }));
    expect(await screen.findByText(/Exemplo fictício carregado/)).toBeTruthy();
    expect(screen.getByDisplayValue('Empresa exemplo (fictícia)')).toBeTruthy();
  });
});
