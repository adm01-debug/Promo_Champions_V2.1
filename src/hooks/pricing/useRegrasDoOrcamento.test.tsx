import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({
  tables: {} as Record<string, Record<string, unknown>[]>,
  errors: {} as Record<string, { message: string } | null>,
  porSku: [] as Record<string, unknown>[],
  porNome: [] as Record<string, unknown>[],
  ilikeArg: '' as string,
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (table: string) => {
      let modo: 'lista' | 'sku' | 'nome' = 'lista';
      const q: Record<string, unknown> = {};
      const chain = () => q;
      Object.assign(q, {
        select: chain,
        is: chain,
        eq: (col: string) => {
          if (col === 'sku') modo = 'sku';
          return q;
        },
        ilike: (_c: string, v: string) => {
          modo = 'nome';
          db.ilikeArg = v;
          return q;
        },
        limit: chain,
        then: (resolve: (v: unknown) => unknown) =>
          Promise.resolve({
            data:
              modo === 'sku'
                ? db.porSku
                : modo === 'nome'
                  ? db.porNome
                  : (db.tables[table] ?? []),
            error: db.errors[table] ?? null,
          }).then(resolve),
      });
      return q;
    },
  },
}));

import { buscarProdutoPorNomeOuSku, useRegrasDoOrcamento } from './useRegrasDoOrcamento';
import { paraRegraEscalonamento } from './useRegrasDePreco';

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('useRegrasDoOrcamento', () => {
  beforeEach(() => {
    db.tables = {};
    db.errors = {};
    db.porSku = [];
    db.porNome = [];
  });

  it('converte linhas do banco em regras do cálculo e descarta tipo desconhecido', async () => {
    db.tables.pricing_rules = [
      {
        id: 'r1',
        name: 'Volume',
        rule_type: 'quantity_tier',
        product_id: null,
        min_quantity: 100,
        discount_percentage: '5.00',
        active: true,
      },
      {
        id: 'r2',
        name: 'Outro',
        rule_type: 'bundle',
        product_id: null,
        min_quantity: 10,
        discount_percentage: 3,
        active: true,
      },
    ];
    db.tables.price_protection_rules = [
      {
        id: 'p1',
        product_id: 'P1',
        min_margin_pct: '20.00',
        auto_apply: true,
        is_active: true,
      },
      {
        id: 'p2',
        product_id: null,
        min_margin_pct: null,
        auto_apply: false,
        is_active: true,
      },
    ];
    const { result } = renderHook(() => useRegrasDoOrcamento(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.escalonamento).toEqual([
      {
        id: 'r1',
        nome: 'Volume',
        produtoId: null,
        quantidadeMinima: 100,
        descontoPct: 5,
      },
    ]);
    expect(result.current.data?.protecao).toEqual([
      { id: 'p1', produtoId: 'P1', margemMinimaPct: 20, autoAplicar: true },
    ]);
  });

  it('sem regras cadastradas devolve listas vazias', async () => {
    const { result } = renderHook(() => useRegrasDoOrcamento(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ escalonamento: [], protecao: [] });
  });

  it('erro de leitura vira estado de erro', async () => {
    db.errors.pricing_rules = { message: 'boom' };
    const { result } = renderHook(() => useRegrasDoOrcamento(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

describe('paraRegraEscalonamento', () => {
  it('rejeita quantidade ou desconto inválidos', () => {
    const base = {
      id: 'x',
      name: 'n',
      rule_type: 'quantity_tier',
      product_id: null,
      active: true,
      created_at: null,
      // coluna acrescentada pela migration da #1165; obrigatória nos tipos gerados do banco
      updated_at: '2026-12-09T00:00:00Z',
    };
    expect(
      paraRegraEscalonamento({ ...base, min_quantity: 0, discount_percentage: 5 })
    ).toBeNull();
    expect(
      paraRegraEscalonamento({ ...base, min_quantity: 10, discount_percentage: 0 })
    ).toBeNull();
    expect(
      paraRegraEscalonamento({ ...base, min_quantity: null, discount_percentage: 5 })
    ).toBeNull();
  });
});

describe('buscarProdutoPorNomeOuSku', () => {
  beforeEach(() => {
    db.porSku = [];
    db.porNome = [];
  });

  it('acha por SKU exato e devolve o custo', async () => {
    db.porSku = [{ id: 'P1', default_cost: '12.50' }];
    expect(await buscarProdutoPorNomeOuSku(' SKU-1 ')).toEqual({
      id: 'P1',
      custoUnitario: 12.5,
    });
  });

  it('cai para o nome (com curingas escapados) quando o SKU não existe', async () => {
    db.porNome = [{ id: 'P2', default_cost: null }];
    expect(await buscarProdutoPorNomeOuSku('Caneca 100%_')).toEqual({
      id: 'P2',
      custoUnitario: null,
    });
    expect(db.ilikeArg).toBe('Caneca 100\\%\\_');
  });

  it('ambiguidade ou ausência devolve null (linha fica sem produto)', async () => {
    db.porNome = [
      { id: 'A', default_cost: 1 },
      { id: 'B', default_cost: 2 },
    ];
    expect(await buscarProdutoPorNomeOuSku('Caneca')).toBeNull();
    db.porNome = [];
    expect(await buscarProdutoPorNomeOuSku('Nada')).toBeNull();
    expect(await buscarProdutoPorNomeOuSku('   ')).toBeNull();
  });
});
