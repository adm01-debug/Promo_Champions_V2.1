import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { QbrSchedulePanel } from './QbrSchedulePanel';
import { RenewalsPanel } from './RenewalsPanel';

// Radix Select/Dialog dependem de APIs de ponteiro que o jsdom nao implementa.
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.releasePointerCapture = () => {};
  Element.prototype.scrollIntoView = () => {};
}

interface Lista {
  data: unknown;
  isLoading: boolean;
  error: unknown;
}
const renovacoes: Lista = { data: [], isLoading: false, error: null };
const agendas: Lista = { data: [], isLoading: false, error: null };
const salvarRenovacao = vi.fn();
const excluirRenovacao = vi.fn();
const salvarQbr = vi.fn();
const excluirQbr = vi.fn();

vi.mock('@/hooks/customer-success/useRenewalsQbr', async () => {
  const real = await vi.importActual<
    typeof import('@/hooks/customer-success/useRenewalsQbr')
  >('@/hooks/customer-success/useRenewalsQbr');
  return {
    ...real,
    useRenewals: () => renovacoes,
    useQbrSchedules: () => agendas,
    useCsAccountOptions: () => ({
      data: [{ id: 'a1', name: 'Conta Alfa' }],
      isLoading: false,
      error: null,
    }),
    useSaveRenewal: () => ({ mutate: salvarRenovacao, isPending: false }),
    useDeleteRenewal: () => ({ mutate: excluirRenovacao, isPending: false }),
    useSaveQbr: () => ({ mutate: salvarQbr, isPending: false }),
    useDeleteQbr: () => ({ mutate: excluirQbr, isPending: false }),
  };
});

vi.mock('@/hooks/sales/useSalespeopleMin', () => ({
  useSalespeopleMin: () => ({
    data: [{ id: 'v1', name: 'Vendedora' }],
    isLoading: false,
    error: null,
  }),
}));

const RENOVACAO = {
  id: 'r1',
  account_id: 'a1',
  contract_value: 1500,
  renewal_date: '2027-03-01',
  notice_period_days: 45,
  auto_renew: true,
  status: 'upcoming',
  owner_salesperson_id: 'v1',
  notes: 'contrato anual',
  accounts: { name: 'Conta Alfa' },
};

const AGENDA = {
  id: 'q1',
  account_id: 'a1',
  frequency: 'quarterly',
  next_qbr_at: '2027-04-01',
  last_qbr_at: '2027-01-01',
  owner_salesperson_id: null,
  auto_generate: true,
  is_active: false,
  accounts: { name: 'Conta Alfa' },
};

beforeEach(() => {
  for (const lista of [renovacoes, agendas]) {
    Object.assign(lista, { data: [], isLoading: false, error: null });
  }
  vi.clearAllMocks();
});

async function escolherConta() {
  await userEvent.click(screen.getByRole('combobox', { name: 'Conta' }));
  await userEvent.click(screen.getByRole('option', { name: 'Conta Alfa' }));
}

describe('RenewalsPanel', () => {
  it('mostra os estados vazio e erro', () => {
    const { rerender } = render(<RenewalsPanel />);
    expect(screen.getByText('Nenhuma renovação cadastrada ainda.')).toBeInTheDocument();

    renovacoes.error = new Error('x');
    rerender(<RenewalsPanel />);
    expect(
      screen.getByText('Não foi possível carregar as renovações.')
    ).toBeInTheDocument();
  });

  it('não mostra vazio enquanto carrega', () => {
    Object.assign(renovacoes, { data: undefined, isLoading: true });
    render(<RenewalsPanel />);
    expect(screen.queryByText(/Nenhuma renovação/)).not.toBeInTheDocument();
  });

  it('cadastra uma renovação nova', async () => {
    render(<RenewalsPanel />);
    await userEvent.click(screen.getByRole('button', { name: /Nova renovação/ }));

    const salvar = screen.getByRole('button', { name: 'Salvar' });
    expect(salvar).toBeDisabled();

    await escolherConta();
    fireEvent.change(screen.getByLabelText('Valor do contrato (R$)'), {
      target: { value: '2500.5' },
    });
    fireEvent.change(screen.getByLabelText('Data de renovação'), {
      target: { value: '2027-06-10' },
    });
    await userEvent.click(salvar);

    expect(salvarRenovacao.mock.calls[0]?.[0]).toEqual({
      id: undefined,
      input: {
        account_id: 'a1',
        owner_salesperson_id: null,
        contract_value: 2500.5,
        renewal_date: '2027-06-10',
        notice_period_days: 30,
        auto_renew: false,
        status: 'upcoming',
        notes: null,
      },
    });
  });

  it('não grava data com ano fora de 4 dígitos, que derrubaria o CS 360', async () => {
    render(<RenewalsPanel />);
    await userEvent.click(screen.getByRole('button', { name: /Nova renovação/ }));
    await escolherConta();
    fireEvent.change(screen.getByLabelText('Valor do contrato (R$)'), {
      target: { value: '100' },
    });

    const data = screen.getByLabelText('Data de renovação');
    expect(data).toHaveAttribute('max', '9999-12-31');
    fireEvent.change(data, { target: { value: '20261-06-10' } });

    expect(screen.getByRole('button', { name: 'Salvar' })).toBeDisabled();
  });

  it('edita preservando os campos gravados', async () => {
    renovacoes.data = [RENOVACAO];
    render(<RenewalsPanel />);
    await userEvent.click(
      screen.getByRole('button', { name: 'Editar renovação de Conta Alfa' })
    );
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(salvarRenovacao.mock.calls[0]?.[0]).toMatchObject({
      id: 'r1',
      input: {
        notice_period_days: 45,
        auto_renew: true,
        owner_salesperson_id: 'v1',
        notes: 'contrato anual',
      },
    });
  });

  it('só exclui depois de confirmar', async () => {
    renovacoes.data = [RENOVACAO];
    render(<RenewalsPanel />);
    await userEvent.click(
      screen.getByRole('button', { name: 'Excluir renovação de Conta Alfa' })
    );
    expect(excluirRenovacao).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Excluir' }));
    expect(excluirRenovacao).toHaveBeenCalledWith('r1');
  });
});

describe('QbrSchedulePanel', () => {
  it('mostra os estados vazio e erro', () => {
    const { rerender } = render(<QbrSchedulePanel />);
    expect(screen.getByText('Nenhum QBR agendado ainda.')).toBeInTheDocument();

    agendas.error = new Error('x');
    rerender(<QbrSchedulePanel />);
    expect(
      screen.getByText('Não foi possível carregar a agenda de QBR.')
    ).toBeInTheDocument();
  });

  it('cadastra calculando a próxima data pela frequência', async () => {
    render(<QbrSchedulePanel />);
    await userEvent.click(screen.getByRole('button', { name: /Nova agenda/ }));
    await escolherConta();

    const salvar = screen.getByRole('button', { name: 'Salvar' });
    expect(salvar).toBeDisabled();

    fireEvent.change(screen.getByLabelText('Última QBR (ou início do ciclo)'), {
      target: { value: '2099-01-01' },
    });
    expect(screen.getByText('Próxima QBR: 2099-04-01')).toBeInTheDocument();
    await userEvent.click(salvar);

    expect(salvarQbr.mock.calls[0]?.[0]).toEqual({
      id: undefined,
      input: {
        account_id: 'a1',
        owner_salesperson_id: null,
        frequency: 'quarterly',
        last_qbr_at: '2099-01-01',
        next_qbr_at: '2099-04-01',
        auto_generate: true,
        is_active: true,
      },
    });
  });

  it('avisa quando a próxima data já passou', async () => {
    render(<QbrSchedulePanel />);
    await userEvent.click(screen.getByRole('button', { name: /Nova agenda/ }));
    fireEvent.change(screen.getByLabelText('Última QBR (ou início do ciclo)'), {
      target: { value: '2020-01-01' },
    });
    expect(screen.getByText(/Essa data já passou/)).toBeInTheDocument();
  });

  it.each(['20261-01-01', '202600-01-01', '275760-09-01'])(
    'não derruba a tela com a última QBR em %s',
    async ultima => {
      render(<QbrSchedulePanel />);
      await userEvent.click(screen.getByRole('button', { name: /Nova agenda/ }));
      await escolherConta();

      const campo = screen.getByLabelText('Última QBR (ou início do ciclo)');
      expect(campo).toHaveAttribute('max', '9999-12-31');
      fireEvent.change(campo, { target: { value: ultima } });

      expect(screen.queryByText(/Próxima QBR:/)).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Salvar' })).toBeDisabled();
    }
  );

  it('lista a agenda inativa, permite editar e só exclui após confirmar', async () => {
    agendas.data = [AGENDA];
    render(<QbrSchedulePanel />);
    expect(screen.getByText('Inativo')).toBeInTheDocument();
    expect(screen.getByText(/Trimestral/)).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: 'Editar QBR de Conta Alfa' })
    );
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(salvarQbr.mock.calls[0]?.[0]).toMatchObject({
      id: 'q1',
      input: { is_active: false, last_qbr_at: '2027-01-01' },
    });
  });

  it('exclui a agenda confirmada', async () => {
    agendas.data = [AGENDA];
    render(<QbrSchedulePanel />);
    await userEvent.click(
      screen.getByRole('button', { name: 'Excluir QBR de Conta Alfa' })
    );
    expect(excluirQbr).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Excluir' }));
    expect(excluirQbr).toHaveBeenCalledWith('q1');
  });
});
