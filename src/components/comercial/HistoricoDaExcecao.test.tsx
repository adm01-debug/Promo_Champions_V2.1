import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({
  historico: [] as Record<string, unknown>[],
  pessoas: [] as Record<string, unknown>[],
  erroHistorico: null as { message: string } | null,
  erroPessoas: null as { message: string } | null,
  filtros: [] as { tabela: string; coluna: string; valor: unknown }[],
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

vi.mock('@/integrations/supabase/client', () => {
  const make = (tabela: string) => {
    const dados = () =>
      tabela === 'salespeople'
        ? { data: db.pessoas, error: db.erroPessoas }
        : { data: db.historico, error: db.erroHistorico };
    const q: Record<string, unknown> = {};
    const chain = () => q;
    Object.assign(q, {
      select: chain,
      order: chain,
      limit: chain,
      eq: (coluna: string, valor: unknown) => {
        db.filtros.push({ tabela, coluna, valor });
        return q;
      },
      in: (coluna: string, valor: unknown) => {
        db.filtros.push({ tabela, coluna, valor });
        return q;
      },
      then: (resolve: (value: unknown) => unknown) =>
        Promise.resolve(dados()).then(resolve),
    });
    return q;
  };
  return { supabase: { from: (tabela: string) => make(tabela) } };
});

import { HistoricoDaExcecao } from './HistoricoDaExcecao';

function renderComponente() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <HistoricoDaExcecao excecaoId="exc-1" rotuloDaExcecao="Prazo menor para feira" />
    </QueryClientProvider>
  );
}

async function abrir() {
  await userEvent.click(
    screen.getByRole('button', { name: 'Histórico da exceção: Prazo menor para feira' })
  );
}

beforeEach(() => {
  db.historico = [];
  db.pessoas = [];
  db.erroHistorico = null;
  db.erroPessoas = null;
  db.filtros = [];
});

describe('HistoricoDaExcecao', () => {
  it('mostra quem decidiu e o que mudou', async () => {
    db.historico = [
      {
        id: 'h1',
        excecao_id: 'exc-1',
        acao: 'decidida',
        antes: { decisao: 'pendente', observacao: null },
        depois: { decisao: 'aprovada', observacao: 'Cliente aceitou taxa' },
        por: 'auth-1',
        em: '2026-12-10T12:00:00Z',
      },
    ];
    db.pessoas = [{ auth_user_id: 'auth-1', name: 'Marina Alves' }];
    renderComponente();
    await abrir();

    expect(await screen.findByText('Decidida')).toBeInTheDocument();
    expect(screen.getByText(/por Marina Alves/)).toBeInTheDocument();
    expect(screen.getByText('pendente')).toBeInTheDocument();
    expect(screen.getByText('aprovada')).toBeInTheDocument();
    expect(screen.getByText('Cliente aceitou taxa')).toBeInTheDocument();
    // Só a exceção pedida é consultada.
    expect(db.filtros).toContainEqual({
      tabela: 'comercial_excecao_historico',
      coluna: 'excecao_id',
      valor: 'exc-1',
    });
  });

  it('esconde campo que não mudou', async () => {
    db.historico = [
      {
        id: 'h1',
        excecao_id: 'exc-1',
        acao: 'alterada',
        antes: { decisao: 'aprovada', motivo: 'Feira' },
        depois: { decisao: 'aprovada', motivo: 'Feira em outra praça' },
        por: null,
        em: '2026-12-11T12:00:00Z',
      },
    ];
    renderComponente();
    await abrir();

    expect(await screen.findByText('Alterada')).toBeInTheDocument();
    expect(screen.getByText('Feira em outra praça')).toBeInTheDocument();
    expect(screen.queryByText('Decisão:')).not.toBeInTheDocument();
    expect(screen.getByText(/usuário fora da equipe de vendas/)).toBeInTheDocument();
  });

  it('não quebra a trilha quando o nome do autor não resolve', async () => {
    db.historico = [
      {
        id: 'h1',
        excecao_id: 'exc-1',
        acao: 'decidida',
        antes: { decisao: 'pendente' },
        depois: { decisao: 'recusada' },
        por: 'auth-sumido',
        em: '2026-12-12T12:00:00Z',
      },
    ];
    db.erroPessoas = { message: 'permission denied for table salespeople' };
    renderComponente();
    await abrir();

    expect(await screen.findByText('recusada')).toBeInTheDocument();
    expect(screen.getByText(/usuário fora da equipe de vendas/)).toBeInTheDocument();
  });

  it('avisa quando a exceção ainda não teve movimentação', async () => {
    renderComponente();
    await abrir();

    expect(
      await screen.findByText(/Nenhuma movimentação registrada/)
    ).toBeInTheDocument();
  });

  it('mostra erro com nova tentativa quando a consulta falha', async () => {
    db.erroHistorico = { message: 'permission denied' };
    renderComponente();
    await abrir();

    expect(
      await screen.findByText('Não foi possível carregar o histórico.')
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument();
  });
});
