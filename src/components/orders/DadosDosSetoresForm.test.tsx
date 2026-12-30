import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

const gravar = vi.hoisted(() => ({ mutate: vi.fn() }));
vi.mock('@/hooks/orders/usePedidoSetores', async original => ({
  ...(await original<typeof import('@/hooks/orders/usePedidoSetores')>()),
  useGravarPedidoSetores: () => ({ mutate: gravar.mutate, isPending: false }),
}));

import { DadosDosSetoresForm } from './DadosDosSetoresForm';
import type { PedidoSetores } from '@/hooks/orders/usePedidoSetores';

const dados = (mudanca: Partial<PedidoSetores> = {}): PedidoSetores => ({
  formalizado: false,
  cancelado: false,
  enviado_em: null,
  faltas: ['data_evento'],
  tipo: 'evento',
  razao_social: 'Cliente Teste',
  cnpj: '11.222.333/0001-81',
  inscricao_estadual: 'ISENTO',
  condicao_pagamento: '28 dias',
  data_evento: null,
  sem_evento: false,
  entregas: [],
  itens: [],
  ...mudanca,
});

const abrir = (d: PedidoSetores) =>
  render(<DadosDosSetoresForm pedidoId="p1" dados={d} aoTerminar={() => {}} />);

describe('DadosDosSetoresForm: data do evento', () => {
  it('manda a data quando o vendedor a informa', async () => {
    abrir(dados());
    await userEvent.type(
      screen.getByLabelText('Data do evento do cliente'),
      '2027-02-10'
    );
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(gravar.mutate).toHaveBeenCalledWith(
      expect.objectContaining({ data_evento: '2027-02-10', sem_evento: false }),
      expect.anything()
    );
  });

  it('manda a marca quando o cliente nao tem evento e apaga a data', async () => {
    abrir(dados({ data_evento: '2027-02-10' }));
    await userEvent.click(screen.getByLabelText('Cliente sem evento'));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(gravar.mutate).toHaveBeenCalledWith(
      expect.objectContaining({ data_evento: null, sem_evento: true }),
      expect.anything()
    );
  });

  it('desmarca a marca quando volta a ter data', async () => {
    abrir(dados({ sem_evento: true }));
    // com a marca ligada, o campo da data fica desligado: primeiro se desmarca
    await userEvent.click(screen.getByLabelText('Cliente sem evento'));
    await userEvent.type(
      screen.getByLabelText('Data do evento do cliente'),
      '2027-03-01'
    );
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(gravar.mutate).toHaveBeenCalledWith(
      expect.objectContaining({ data_evento: '2027-03-01', sem_evento: false }),
      expect.anything()
    );
  });
});
