import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderComQuery } from '@/test/g3Render';
import { chamadasDe, limparFake, operacao, responder } from '@/test/g3SupabaseFake';

vi.mock('@/integrations/supabase/client', async () => {
  const { fakeSupabase } = await import('@/test/g3SupabaseFake');
  return { supabase: fakeSupabase };
});
vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

import { ComiteDeCompraCard } from './ComiteDeCompraCard';

const membro = {
  id: 'm1',
  sale_id: 's1',
  contact_name: 'Ana Souza',
  role: 'decision_maker',
  sentiment: 'positive',
  influence_level: 5,
  notes: 'Assina o contrato',
  created_at: '2026-12-01T10:00:00Z',
  updated_at: null,
};

describe('ComiteDeCompraCard', () => {
  beforeEach(() => limparFake());

  it('lista os contatos com papel, sentimento e influência', async () => {
    responder('from:buying_committee', { data: [membro] });
    renderComQuery(<ComiteDeCompraCard saleId="s1" />);

    expect(await screen.findByText('Ana Souza')).toBeInTheDocument();
    expect(screen.getByText(/Decisor · influência 5/)).toBeInTheDocument();
    expect(screen.getByText('Positivo')).toBeInTheDocument();
    expect(screen.getByText(/single-threaded/)).toBeInTheDocument();
  });

  it('mostra o estado vazio', async () => {
    responder('from:buying_committee', { data: [] });
    renderComQuery(<ComiteDeCompraCard saleId="s1" />);

    expect(await screen.findByText(/Nenhum contato mapeado/)).toBeInTheDocument();
  });

  it('mostra o erro da consulta', async () => {
    responder('from:buying_committee', { error: { message: 'permission denied' } });
    renderComQuery(<ComiteDeCompraCard saleId="s1" />);

    expect(await screen.findByRole('alert')).toHaveTextContent('permission denied');
  });

  it('adiciona um contato gravando sale_id e campos validados', async () => {
    responder('from:buying_committee', { data: [] });
    renderComQuery(<ComiteDeCompraCard saleId="s1" />);
    await screen.findByText(/Nenhum contato mapeado/);

    await userEvent.click(screen.getByRole('button', { name: /adicionar contato/i }));
    await userEvent.type(screen.getByLabelText('Nome do contato'), 'Carlos Lima');
    await userEvent.click(screen.getByRole('button', { name: /salvar contato/i }));

    await waitFor(() => {
      const insert = chamadasDe('from:buying_committee')
        .map(c => operacao(c, 'insert'))
        .find(Boolean);
      expect(insert?.args[0]).toMatchObject({
        sale_id: 's1',
        contact_name: 'Carlos Lima',
        role: 'influencer',
        sentiment: 'neutral',
        influence_level: 3,
      });
    });
  });

  it('não grava com nome curto e avisa', async () => {
    responder('from:buying_committee', { data: [] });
    renderComQuery(<ComiteDeCompraCard saleId="s1" />);
    await screen.findByText(/Nenhum contato mapeado/);

    await userEvent.click(screen.getByRole('button', { name: /adicionar contato/i }));
    await userEvent.click(screen.getByRole('button', { name: /salvar contato/i }));

    const { toast } = await import('sonner');
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(chamadasDe('from:buying_committee').some(c => operacao(c, 'insert'))).toBe(
      false
    );
  });

  it('remove um contato', async () => {
    responder('from:buying_committee', { data: [membro] });
    renderComQuery(<ComiteDeCompraCard saleId="s1" />);

    await userEvent.click(
      await screen.findByRole('button', { name: 'Remover Ana Souza' })
    );

    await waitFor(() => {
      const del = chamadasDe('from:buying_committee').find(c => operacao(c, 'delete'));
      expect(operacao(del, 'eq')?.args).toEqual(['id', 'm1']);
    });
  });
});
