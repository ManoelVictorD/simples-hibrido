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
