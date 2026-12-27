import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const limite = vi.hoisted(() => vi.fn());
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({
      select: () => ({ eq: () => ({ order: () => ({ limit: limite }) }) }),
    }),
  },
}));

import { EtapasDoPedidoCard } from './EtapasDoPedidoCard';

const itens = [
  { id: 'i1', order_id: 'p1', product_name: 'Caneca', quantity: 100, unit_price: 1 },
  { id: 'i2', order_id: 'p1', product_name: 'Caderno', quantity: 50, unit_price: 1 },
];
const linha = (mudanca: object) => ({
  evento_id: 'e1',
  order_item_id: null,
  titulo: 'Compra emitida',
  detalhe: 'Ordem OC-1, chega em 10/01/2027',
  quantidade: null,
  ocorrido_em: '2026-12-27T12:00:00Z',
  ...mudanca,
});
const abrir = (etapa: string | null = 'compra_emitida') =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <EtapasDoPedidoCard pedidoId="p1" etapa={etapa} itens={itens} />
    </QueryClientProvider>
  );

describe('EtapasDoPedidoCard', () => {
  beforeEach(() => limite.mockReset());

  it('junta as linhas do mesmo aviso e diz os itens pelo nome', async () => {
    limite.mockResolvedValue({
      data: [
        linha({ order_item_id: 'i1', quantidade: 103 }),
        linha({ order_item_id: 'i2', quantidade: 50 }),
        linha({ evento_id: 'e2', titulo: 'Arte fechada', detalhe: null }),
      ],
      error: null,
    });
    abrir();
    expect(await screen.findAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('103 × Caneca, 50 × Caderno')).toBeInTheDocument();
    expect(screen.getByText('Ordem OC-1, chega em 10/01/2027')).toBeInTheDocument();
    expect(screen.getAllByText('Compra emitida')).toHaveLength(2);
  });

  it('sem aviso nenhum, diz isso e não inventa etapa', async () => {
    limite.mockResolvedValue({ data: [], error: null });
    abrir(null);
    expect(await screen.findByText(/Nenhum setor avisou/)).toBeInTheDocument();
  });

  it('erro aparece como erro e dá para tentar de novo', async () => {
    limite.mockResolvedValueOnce({ data: null, error: { message: 'fora' } });
    limite.mockResolvedValue({ data: [], error: null });
    abrir(null);
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByText(/Nenhum setor avisou/)).toBeInTheDocument();
  });
});
