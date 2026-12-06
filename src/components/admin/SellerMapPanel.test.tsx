import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { SellerMapPanel } from './SellerMapPanel';

const mapa: { data: unknown; isLoading: boolean; error: unknown } = {
  data: [],
  isLoading: false,
  error: null,
};
const pendentes: { data: unknown; isLoading: boolean; error: unknown } = {
  data: [],
  isLoading: false,
  error: null,
};
const linkMutate = vi.fn();
const unlinkMutate = vi.fn();

// Radix Select depende de APIs de ponteiro que o jsdom nao implementa.
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.releasePointerCapture = () => {};
  Element.prototype.scrollIntoView = () => {};
}

vi.mock('@/hooks/admin/useExternalSellerMap', () => ({
  useExternalSellerMap: () => mapa,
  useUnmappedInboundSellers: () => pendentes,
  useLinkExternalSeller: () => ({ mutate: linkMutate, isPending: false }),
  useUnlinkExternalSeller: () => ({ mutate: unlinkMutate, isPending: false }),
}));

vi.mock('@/hooks/sales/useSalespeopleMin', () => ({
  useSalespeopleMin: () => ({ data: [{ id: 'v1', name: 'Ana Vendedora' }] }),
}));

describe('SellerMapPanel', () => {
  it('avisa quando todos os e-mails já têm vínculo', () => {
    pendentes.data = [];
    mapa.data = [];

    render(<SellerMapPanel />);

    expect(screen.getByText(/já têm vendedor vinculado/i)).toBeInTheDocument();
    expect(screen.getByText(/nenhum vínculo cadastrado/i)).toBeInTheDocument();
  });

  it('lista o e-mail pendente e só libera o botão depois de escolher o vendedor', async () => {
    pendentes.data = [
      { external_email: 'bruno@externo.com', external_source: 'gift_store', quotes: 2 },
    ];
    mapa.data = [];
    linkMutate.mockClear();

    render(<SellerMapPanel />);

    expect(screen.getByText('bruno@externo.com')).toBeInTheDocument();
    expect(screen.getByText(/2 orçamentos recebidos/i)).toBeInTheDocument();

    const botao = screen.getByRole('button', { name: /vincular/i });
    expect(botao).toBeDisabled();

    await userEvent.click(screen.getByRole('combobox', { name: /vendedor do crm/i }));
    await userEvent.click(screen.getByRole('option', { name: 'Ana Vendedora' }));

    expect(screen.getByRole('button', { name: /vincular/i })).toBeEnabled();
  });

  it('remove o vínculo pelo id da linha', async () => {
    pendentes.data = [];
    mapa.data = [
      {
        id: 'm1',
        external_id: 'ana@externo.com',
        external_source: 'gift_store',
        external_email: 'ana@externo.com',
        external_name: null,
        salesperson_id: 'v1',
        salesperson_name: 'Ana Vendedora',
        updated_at: '2026-12-01T00:00:00.000Z',
      },
    ];
    unlinkMutate.mockClear();

    render(<SellerMapPanel />);
    await userEvent.click(screen.getByRole('button', { name: /remover/i }));

    expect(unlinkMutate).toHaveBeenCalledWith('m1');
  });

  it('mostra o erro de carregamento', () => {
    mapa.error = new Error('falhou o de-para');

    render(<SellerMapPanel />);

    expect(screen.getByText(/falhou o de-para/)).toBeInTheDocument();
    mapa.error = null;
  });
});
