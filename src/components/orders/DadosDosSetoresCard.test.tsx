import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const rpc = vi.hoisted(() => vi.fn());
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc } }));

import { toast } from 'sonner';
import { DadosDosSetoresCard } from './DadosDosSetoresCard';

const dados = {
  formalizado: true,
  cancelado: false,
  enviado_em: null as string | null,
  faltas: ['cnpj', 'fornecimento', 'endereco_entrega'],
  tipo: 'padrao',
  razao_social: 'ACME Ltda',
  cnpj: null,
  inscricao_estadual: null,
  condicao_pagamento: null,
  entregas: [],
  itens: [
    {
      id: 'i1',
      nome: 'Caneca',
      quantidade: 100,
      fornecimento: null,
      tem_produto: true,
      pessoas: [],
      grade_tamanhos: null,
    },
  ],
};
const abrir = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <DadosDosSetoresCard pedidoId="p1" />
    </QueryClientProvider>
  );

describe('DadosDosSetoresCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    rpc.mockResolvedValue({ data: dados, error: null });
  });

  it('diz em português o que falta para o pedido chegar aos setores', async () => {
    abrir();
    expect(await screen.findByText('Faltam 3')).toBeInTheDocument();
    expect(screen.getByText('CNPJ de faturamento')).toBeInTheDocument();
    expect(screen.getByText('Endereço de entrega completo')).toBeInTheDocument();
    expect(rpc).toHaveBeenCalledWith('pedido_setores_ler', { p_order_id: 'p1' });
  });

  it('completa e grava; o banco responde que o pedido seguiu', async () => {
    const user = userEvent.setup();
    abrir();
    await user.click(await screen.findByRole('button', { name: 'Completar dados' }));
    const tela = within(await screen.findByRole('dialog'));
    await user.type(tela.getByLabelText('CNPJ de faturamento'), '11.222.333/0001-82');
    expect(tela.getByText('Confira o CNPJ.')).toBeInTheDocument();
    expect(tela.getByRole('button', { name: 'Guardar' })).toBeDisabled();
    await user.clear(tela.getByLabelText('CNPJ de faturamento'));
    await user.type(tela.getByLabelText('CNPJ de faturamento'), '11.222.333/0001-81');
    await user.selectOptions(tela.getByLabelText('100 × Caneca'), 'liso');
    await user.type(tela.getByLabelText('CEP'), '01000-000');
    await user.type(tela.getByLabelText('Rua ou avenida'), 'Rua A');
    rpc.mockResolvedValue({
      data: { ...dados, faltas: [], enviado_em: '2026-12-27T12:00:00Z' },
      error: null,
    });
    await user.click(tela.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(screen.getByText('Enviado')).toBeInTheDocument());
    const [nome, corpo] = rpc.mock.calls.at(-1)!;
    expect(nome).toBe('pedido_setores_gravar');
    expect(corpo).toMatchObject({
      p_order_id: 'p1',
      p_dados: {
        tipo: 'padrao',
        cnpj: '11.222.333/0001-81',
        entregas: [{ cep: '01000-000', logradouro: 'Rua A' }],
        itens: [{ id: 'i1', fornecimento: 'liso' }],
      },
    });
    expect(toast.success).toHaveBeenCalledWith('Pedido completo: enviado aos setores.');
    expect(screen.queryByRole('button', { name: 'Completar dados' })).toBeNull();
  });

  it('com dois endereços, pergunta quanto vai para cada um', async () => {
    const user = userEvent.setup();
    abrir();
    await user.click(await screen.findByRole('button', { name: 'Completar dados' }));
    const tela = within(await screen.findByRole('dialog'));
    await user.click(tela.getByRole('button', { name: 'Outro endereço de entrega' }));
    const divisao = tela.getAllByLabelText('Caneca (total 100)');
    expect(divisao).toHaveLength(2);
    const [caneca] = divisao;
    const [cidade] = tela.getAllByLabelText('Cidade');
    await user.type(caneca!, '60');
    await user.type(cidade!, 'Campinas');
    await user.click(tela.getByRole('button', { name: 'Guardar' }));
    await waitFor(() =>
      expect(rpc.mock.calls.at(-1)![1].p_dados.entregas).toEqual([
        { cidade: 'Campinas', itens: [{ champions_item_id: 'i1', quantidade: 60 }] },
      ])
    );
  });

  it('erro ao carregar aparece e dá para tentar de novo', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'fora' } });
    abrir();
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível');
    rpc.mockResolvedValue({ data: dados, error: null });
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByText('Faltam 3')).toBeInTheDocument();
  });
});
