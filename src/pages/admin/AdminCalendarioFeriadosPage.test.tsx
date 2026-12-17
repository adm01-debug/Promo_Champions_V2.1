import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({
  rows: [] as Record<string, unknown>[],
  error: null as { message: string } | null,
  writes: [] as { op: string; payload?: unknown }[],
  rpcCalls: [] as { nome: string; args: unknown }[],
  rpcRetorno: 0 as number,
}));

vi.mock('react-helmet-async', () => ({ Helmet: () => null }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

vi.mock('@/integrations/supabase/client', () => {
  const make = () => {
    const q: Record<string, unknown> = {};
    const chain = () => q;
    Object.assign(q, {
      select: chain,
      eq: chain,
      gte: chain,
      lte: chain,
      order: chain,
      limit: chain,
      insert: (payload: unknown) => {
        db.writes.push({ op: 'insert', payload });
        return Promise.resolve({ data: null, error: null });
      },
      update: (payload: unknown) => {
        db.writes.push({ op: 'update', payload });
        return { eq: () => Promise.resolve({ data: null, error: null }) };
      },
      delete: () => {
        db.writes.push({ op: 'delete' });
        return { eq: () => Promise.resolve({ data: null, error: null }) };
      },
      then: (resolve: (value: unknown) => unknown) =>
        Promise.resolve({ data: db.rows, error: db.error }).then(resolve),
    });
    return q;
  };
  return {
    supabase: {
      from: () => make(),
      rpc: (nome: string, args: unknown) => {
        db.rpcCalls.push({ nome, args });
        return Promise.resolve({ data: db.rpcRetorno, error: null });
      },
    },
  };
});

import AdminCalendarioFeriadosPage from './AdminCalendarioFeriadosPage';
import { toBusinessDate } from '@/lib/date';

const ANO = Number(toBusinessDate().slice(0, 4));

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AdminCalendarioFeriadosPage />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  db.rows = [];
  db.error = null;
  db.writes = [];
  db.rpcCalls = [];
  db.rpcRetorno = 0;
});

describe('AdminCalendarioFeriadosPage', () => {
  it('lista os feriados do ano separando nacional de UF', async () => {
    db.rows = [
      {
        id: 'a',
        data: `${ANO}-01-01`,
        nome: 'Confraternização Universal',
        uf: null,
        origem: 'calendario_base',
        created_at: `${ANO}-01-01T00:00:00Z`,
      },
      {
        id: 'b',
        data: `${ANO}-07-09`,
        nome: 'Revolução Constitucionalista',
        uf: 'SP',
        origem: 'gestao_comercial',
        created_at: `${ANO}-01-01T00:00:00Z`,
      },
    ];
    renderPage();

    expect(await screen.findByText('Confraternização Universal')).toBeInTheDocument();
    expect(screen.getByText('Revolução Constitucionalista')).toBeInTheDocument();
    expect(screen.getByText('Nacional')).toBeInTheDocument();
    expect(screen.getByText('Somente SP')).toBeInTheDocument();
  });

  it('avisa quando o ano não tem feriado cadastrado', async () => {
    db.rows = [];
    renderPage();

    expect(
      await screen.findByText(new RegExp(`Nenhum feriado cadastrado em ${ANO}`))
    ).toBeInTheDocument();
    const alerta = await screen.findByRole('alert');
    expect(within(alerta).getByText(String(ANO))).toBeInTheDocument();
  });

  it('importa os 13 feriados nacionais pela RPC com a origem do calendário base', async () => {
    db.rpcRetorno = 13;
    renderPage();

    const botao = await screen.findByRole('button', {
      name: `Importar nacionais de ${ANO}`,
    });
    await userEvent.click(botao);

    await waitFor(() => expect(db.rpcCalls).toHaveLength(1));
    const chamada = db.rpcCalls[0];
    if (!chamada) throw new Error('nenhuma RPC foi chamada');
    expect(chamada.nome).toBe('calendario_feriado_importar');
    const args = chamada.args as { _feriados: unknown[]; _origem: string };
    expect(args._origem).toBe('calendario_base');
    expect(args._feriados).toHaveLength(13);
    expect(args._feriados[0]).toEqual({
      data: `${ANO}-01-01`,
      nome: 'Confraternização Universal',
      uf: null,
    });
  });

  it('cadastra feriado avulso com a origem de gestão', async () => {
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: /Novo feriado/i }));
    await userEvent.type(screen.getByLabelText('Nome'), 'Recesso de fim de ano');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(db.writes).toHaveLength(1));
    expect(db.writes[0]).toEqual({
      op: 'insert',
      payload: {
        data: `${ANO}-01-01`,
        nome: 'Recesso de fim de ano',
        uf: null,
        origem: 'gestao_comercial',
      },
    });
  });

  it('remove o feriado selecionado', async () => {
    db.rows = [
      {
        id: 'a',
        data: `${ANO}-12-24`,
        nome: 'Véspera de Natal',
        uf: null,
        origem: 'gestao_comercial',
        created_at: `${ANO}-01-01T00:00:00Z`,
      },
    ];
    renderPage();

    await userEvent.click(
      await screen.findByRole('button', { name: 'Remover Véspera de Natal' })
    );
    await waitFor(() => expect(db.writes).toEqual([{ op: 'delete' }]));
  });

  it('mostra erro com opção de tentar de novo quando a consulta falha', async () => {
    db.error = { message: 'permission denied' };
    renderPage();

    expect(
      await screen.findByText('Não foi possível carregar o calendário.')
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument();
  });
});
