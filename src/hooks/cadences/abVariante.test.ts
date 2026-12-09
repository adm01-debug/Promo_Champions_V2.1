import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  testes: [] as Record<string, unknown>[],
  testesErro: null as unknown,
  rpcData: 'b' as unknown,
  rpcErro: null as unknown,
  rpc: vi.fn(),
  inserts: [] as unknown[],
  insertErro: null as unknown,
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (table: string) => {
      const q: Record<string, unknown> = {};
      const chain = () => q;
      Object.assign(q, {
        select: chain,
        eq: chain,
        or: chain,
        limit: () => Promise.resolve({ data: estado.testes, error: estado.testesErro }),
        insert: (p: unknown) => {
          estado.inserts.push({ table, p });
          return Promise.resolve({ error: estado.insertErro });
        },
      });
      return q;
    },
    rpc: (...args: unknown[]) => {
      estado.rpc(...args);
      return Promise.resolve({ data: estado.rpcData, error: estado.rpcErro });
    },
  },
}));

import { registrarAtribuicaoAb, resolverRoteamentoAb } from './abVariante';

const teste = {
  id: 't1',
  name: 'Curto vs longo',
  variant_a_id: 'cad-a',
  variant_b_id: 'cad-b',
};

describe('resolverRoteamentoAb', () => {
  beforeEach(() => {
    estado.testes = [teste];
    estado.testesErro = null;
    estado.rpcData = 'b';
    estado.rpcErro = null;
    estado.rpc.mockClear();
    estado.inserts = [];
    estado.insertErro = null;
  });

  it('sem teste em andamento para a cadência, não roteia', async () => {
    estado.testes = [];
    expect(await resolverRoteamentoAb('cad-a')).toBeNull();
    expect(estado.rpc).not.toHaveBeenCalled();
  });

  it('chama assign_cadence_variant e devolve a cadência da variante sorteada', async () => {
    const r = await resolverRoteamentoAb('cad-a');
    expect(estado.rpc).toHaveBeenCalledWith('assign_cadence_variant', {
      _ab_test_id: 't1',
    });
    expect(r).toEqual({
      testId: 't1',
      testName: 'Curto vs longo',
      variante: 'b',
      cadenceId: 'cad-b',
    });
  });

  it('variante a devolve a cadência A', async () => {
    estado.rpcData = 'a';
    expect((await resolverRoteamentoAb('cad-b'))?.cadenceId).toBe('cad-a');
  });

  it('erro na consulta, no RPC ou resposta inesperada: sem A/B, nunca bloqueia a inscrição', async () => {
    estado.testesErro = { message: 'x' };
    expect(await resolverRoteamentoAb('cad-a')).toBeNull();
    estado.testesErro = null;
    estado.rpcErro = { message: 'permission denied' };
    expect(await resolverRoteamentoAb('cad-a')).toBeNull();
    estado.rpcErro = null;
    estado.rpcData = 'c';
    expect(await resolverRoteamentoAb('cad-a')).toBeNull();
  });
});

describe('registrarAtribuicaoAb', () => {
  beforeEach(() => {
    estado.inserts = [];
    estado.insertErro = null;
  });

  it('grava a atribuição e devolve true', async () => {
    const ok = await registrarAtribuicaoAb(
      { testId: 't1', testName: 'x', variante: 'a', cadenceId: 'cad-a' },
      'pc-1'
    );
    expect(ok).toBe(true);
    expect(estado.inserts).toEqual([
      {
        table: 'cadence_ab_assignments',
        p: { ab_test_id: 't1', prospect_cadence_id: 'pc-1', variant: 'a' },
      },
    ]);
  });

  it('devolve false quando a RLS recusa', async () => {
    estado.insertErro = { message: 'rls' };
    expect(
      await registrarAtribuicaoAb(
        { testId: 't1', testName: 'x', variante: 'a', cadenceId: 'cad-a' },
        'pc-1'
      )
    ).toBe(false);
  });
});
