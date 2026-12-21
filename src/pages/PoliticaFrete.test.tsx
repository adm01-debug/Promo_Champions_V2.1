import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const data = vi.hoisted(() => ({
  simularAsync: vi.fn(() => Promise.resolve({ situacao: 'ok' })),
}));

vi.mock('@/hooks/comercial/useComercialPoliticas', () => ({
  usePoliticas: () => ({
    data: [
      {
        id: 'pol-1',
        tipo: 'frete',
        nome: 'Frete padrão',
        situacao: 'ativa',
        versoes: [
          {
            id: 'ver-1',
            politica_id: 'pol-1',
            tipo: 'frete',
            numero: 1,
            situacao: 'publicada',
            vigencia_inicio: null,
            vigencia_fim: null,
            regras: [],
            publicada_em: '2026-11-01T00:00:00.000Z',
            created_at: '2026-11-01T00:00:00.000Z',
          },
        ],
      },
    ],
    isLoading: false,
  }),
  useAvaliacoesRecentes: () => ({ data: [] }),
  useSalvarRegras: () => ({ mutate: vi.fn(), isPending: false }),
  useNovaVersao: () => ({ mutate: vi.fn(), isPending: false }),
  usePublicarVersao: () => ({ mutate: vi.fn(), isPending: false }),
  useSimularFrete: () => ({ mutateAsync: data.simularAsync, isPending: false }),
  OPERADORES: [{ valor: 'igual', rotulo: 'igual a' }],
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/components/comercial/FilaDeExcecoesDeFrete', () => ({
  FilaDeExcecoesDeFrete: () => null,
}));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: vi.fn() } }));

const { default: PoliticaFrete } = await import('./PoliticaFrete');

const campoCep = () => screen.getByLabelText('CEP');
const botaoSimular = () => screen.getByRole('button', { name: 'Simular' });

describe('PoliticaFrete — CEP do simulador', () => {
  beforeEach(() => {
    data.simularAsync.mockClear();
  });

  it('recusa CEP fora do formato e não chama a simulação', () => {
    render(<PoliticaFrete />);

    fireEvent.change(campoCep(), { target: { value: '0100100' } });

    expect(screen.getByText('CEP inválido')).toBeInTheDocument();
    expect(botaoSimular()).toBeDisabled();

    fireEvent.click(botaoSimular());
    expect(data.simularAsync).not.toHaveBeenCalled();
  });

  it('recusa CEP com os oito dígitos iguais, que não existe nos Correios', () => {
    render(<PoliticaFrete />);

    fireEvent.change(campoCep(), { target: { value: '00000000' } });

    expect(screen.getByText('CEP inválido')).toBeInTheDocument();
    expect(botaoSimular()).toBeDisabled();
  });

  it('cobra o CEP quando o campo fica vazio', () => {
    render(<PoliticaFrete />);

    fireEvent.change(campoCep(), { target: { value: '' } });

    expect(screen.getByText('Informe o CEP')).toBeInTheDocument();
    expect(botaoSimular()).toBeDisabled();
  });

  it('aceita CEP válido e simula com o valor digitado', async () => {
    render(<PoliticaFrete />);

    fireEvent.change(campoCep(), { target: { value: '04538-133' } });

    expect(screen.queryByText('CEP inválido')).not.toBeInTheDocument();
    expect(botaoSimular()).not.toBeDisabled();

    await act(async () => {
      fireEvent.click(botaoSimular());
    });
    expect(data.simularAsync).toHaveBeenCalledWith(
      expect.objectContaining({ cep: '04538-133' })
    );
  });
});
