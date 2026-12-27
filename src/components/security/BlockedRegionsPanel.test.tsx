import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi, beforeEach } from 'vitest';

const navigate = vi.fn();
vi.mock('react-router-dom', () => ({ useNavigate: () => navigate }));

const eq = vi.fn();
const order = vi.fn();
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({ select: () => ({ eq: (...a: unknown[]) => eq(...a) }) }),
  },
}));

let resultado: { data: unknown; error: unknown } = { data: [], error: null };
eq.mockImplementation(() => ({ order: (...a: unknown[]) => order(...a) }));
order.mockImplementation(() => Promise.resolve(resultado));

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BlockedRegionsPanel } from './BlockedRegionsPanel';

function montar() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <BlockedRegionsPanel />
    </QueryClientProvider>
  );
}

describe('BlockedRegionsPanel', () => {
  beforeEach(() => {
    navigate.mockReset();
    resultado = { data: [], error: null };
  });

  it('sem pais cadastrado, avisa que e so cadastro', async () => {
    montar();
    expect(await screen.findByText(/Nenhum país cadastrado/i)).toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent(/não é bloqueado por país/i);
    expect(screen.getByText('0')).toBeInTheDocument();
  });

  it('lista os paises cadastrados, com codigo e motivo', async () => {
    resultado = {
      data: [
        {
          country_code: 'CN',
          country_name: 'China',
          reason: 'Tentativas de acesso suspeitas',
          blocked_at: '2026-11-20T10:00:00.000Z',
        },
        {
          country_code: 'ZA',
          country_name: 'África do Sul',
          reason: null,
          blocked_at: null,
        },
      ],
      error: null,
    };
    montar();
    // 'ZA' nao existia no mapa de 4 retangulos: antes ficava invisivel.
    expect(await screen.findByText('África do Sul')).toBeInTheDocument();
    expect(screen.getByText('ZA')).toBeInTheDocument();
    expect(screen.getByText('China')).toBeInTheDocument();
    expect(screen.getByText(/Tentativas de acesso suspeitas/)).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('erro de leitura aparece sem derrubar o painel', async () => {
    resultado = { data: null, error: new Error('falhou') };
    montar();
    expect(await screen.findByRole('alert')).toHaveTextContent(/não foi possível ler/i);
  });

  it('o botao leva para a tela onde a gestao completa existe', async () => {
    montar();
    await userEvent.click(
      await screen.findByRole('button', { name: /gerenciar cadastro de países/i })
    );
    expect(navigate).toHaveBeenCalledWith('/configuracoes');
  });
});
