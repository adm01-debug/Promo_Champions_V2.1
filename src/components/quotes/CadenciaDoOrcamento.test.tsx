import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Quote } from '@/hooks/useQuotes';

const cadencias = vi.hoisted(() => ({
  atual: {} as { data?: unknown; isLoading: boolean; isError: boolean },
}));
const mutate = vi.hoisted(() => vi.fn());
vi.mock('@/hooks/cadences/useCadenceQueries', () => ({
  useCadences: () => cadencias.atual,
}));
vi.mock('@/hooks/cadences/useQuoteCadences', () => ({
  useEscolherCadenciaDoOrcamento: () => ({ mutate, isPending: false }),
}));

import { CadenciaDoOrcamento } from './CadenciaDoOrcamento';

const orcamento = (cadencia_id: string | null = null) =>
  ({ id: 'q1', status: 'draft', cadencia_id }) as Quote;
const abrir = () =>
  fireEvent.keyDown(screen.getByRole('combobox', { name: 'Cadência de follow-up' }), {
    key: 'ArrowDown',
  });

describe('CadenciaDoOrcamento', () => {
  beforeEach(() => {
    // O jsdom não tem scrollIntoView, que o Select chama ao abrir.
    Element.prototype.scrollIntoView = vi.fn();
    mutate.mockReset();
    cadencias.atual = {
      isLoading: false,
      isError: false,
      data: [
        { id: 'c1', name: '4/24/48 h', is_active: true, cadence_type: 'quote_followup' },
        { id: 'c2', name: 'Prospecção', is_active: true, cadence_type: 'prospecting' },
        {
          id: 'c3',
          name: 'Desligada',
          is_active: false,
          cadence_type: 'quote_followup',
        },
      ],
    };
  });

  it('oferece só cadência ativa de orçamento e grava a escolhida', async () => {
    render(<CadenciaDoOrcamento quote={orcamento()} />);
    abrir();
    expect((await screen.findAllByRole('option')).map(o => o.textContent)).toEqual([
      'Padrão do sistema',
      '4/24/48 h',
    ]);
    fireEvent.click(screen.getByRole('option', { name: '4/24/48 h' }));
    expect(mutate).toHaveBeenCalledWith(
      { quoteId: 'q1', cadenciaId: 'c1' },
      expect.anything()
    );
    await waitFor(() =>
      expect(screen.getByRole('combobox')).toHaveTextContent('4/24/48 h')
    );
  });

  it('voltar para a padrão limpa a escolha', async () => {
    render(<CadenciaDoOrcamento quote={orcamento('c1')} />);
    abrir();
    fireEvent.click(await screen.findByRole('option', { name: 'Padrão do sistema' }));
    expect(mutate).toHaveBeenCalledWith(
      { quoteId: 'q1', cadenciaId: null },
      expect.anything()
    );
  });

  it('falhou ao gravar: a tela volta para o que está salvo', async () => {
    mutate.mockImplementation((_v, opcoes: { onError: () => void }) => opcoes.onError());
    render(<CadenciaDoOrcamento quote={orcamento()} />);
    abrir();
    fireEvent.click(await screen.findByRole('option', { name: '4/24/48 h' }));
    await waitFor(() =>
      expect(screen.getByRole('combobox')).toHaveTextContent('Padrão do sistema')
    );
  });

  it('avisa quando a cadência escolhida saiu de uso', () => {
    render(<CadenciaDoOrcamento quote={orcamento('c3')} />);
    expect(screen.getByRole('status')).toHaveTextContent(/saiu de uso/i);
  });

  it('erro ao carregar bloqueia a escolha e diz o motivo', () => {
    cadencias.atual = { isLoading: false, isError: true };
    render(<CadenciaDoOrcamento quote={orcamento()} />);
    expect(screen.getByRole('alert')).toHaveTextContent(/não foi possível carregar/i);
    expect(screen.getByRole('combobox')).toBeDisabled();
  });
});
