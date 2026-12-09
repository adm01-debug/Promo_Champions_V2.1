import { beforeEach, describe, expect, it, vi } from 'vitest';
import { allowConsoleWarn } from '@/test/consoleGuard';

const estado = vi.hoisted(() => ({
  inserts: [] as unknown[],
  erro: null as { message: string } | null,
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { email: 'vendedor@promo.com' } }),
}));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (table: string) => ({
      insert: (p: unknown) => {
        estado.inserts.push({ table, p });
        return Promise.resolve({ error: estado.erro });
      },
    }),
  },
}));

import {
  _limparRegistrosDeUsoParaTeste,
  agruparAdocaoPorConta,
  trackProductUsage,
} from './useProductUsage';

describe('agruparAdocaoPorConta', () => {
  it('agrupa por conta e feature, contando eventos, usuários distintos e último uso', () => {
    const r = agruparAdocaoPorConta([
      {
        account_id: 'a1',
        user_email: 'x@a.com',
        feature_key: 'relatorios',
        event_type: 'feature_use',
        occurred_at: '2026-12-01T10:00:00Z',
      },
      {
        account_id: 'a1',
        user_email: 'X@a.com',
        feature_key: 'relatorios',
        event_type: 'feature_use',
        occurred_at: '2026-12-03T10:00:00Z',
      },
      {
        account_id: 'a1',
        user_email: 'y@a.com',
        feature_key: 'pedidos',
        event_type: 'feature_use',
        occurred_at: '2026-12-02T10:00:00Z',
      },
      {
        account_id: 'a2',
        user_email: null,
        feature_key: 'pedidos',
        event_type: 'feature_use',
        occurred_at: '2026-12-02T10:00:00Z',
      },
    ]);
    expect(r.map(c => c.accountId)).toEqual(['a1', 'a2']);
    expect(r[0]!.totalEventos).toBe(3);
    expect(r[0]!.features[0]).toEqual({
      featureKey: 'relatorios',
      eventos: 2,
      usuarios: 1,
      ultimoEm: '2026-12-03T10:00:00Z',
    });
    expect(r[1]!.features[0]!.usuarios).toBe(0);
  });

  it('sem eventos devolve lista vazia', () => {
    expect(agruparAdocaoPorConta([])).toEqual([]);
  });
});

describe('trackProductUsage', () => {
  beforeEach(() => {
    estado.inserts = [];
    estado.erro = null;
    _limparRegistrosDeUsoParaTeste();
  });

  it('grava o evento com tipo padrão feature_use', async () => {
    const ok = await trackProductUsage({
      accountId: 'a1',
      featureKey: 'pedidos',
      userEmail: 'v@p.com',
    });
    expect(ok).toBe(true);
    expect(estado.inserts).toEqual([
      {
        table: 'product_usage_events',
        p: {
          account_id: 'a1',
          feature_key: 'pedidos',
          event_type: 'feature_use',
          user_email: 'v@p.com',
          metadata: {},
        },
      },
    ]);
  });

  it('não repete o mesmo evento na sessão, a menos que umaVez seja false', async () => {
    await trackProductUsage({ accountId: 'a1', featureKey: 'pedidos' });
    expect(await trackProductUsage({ accountId: 'a1', featureKey: 'pedidos' })).toBe(
      false
    );
    expect(estado.inserts).toHaveLength(1);
    await trackProductUsage(
      { accountId: 'a1', featureKey: 'pedidos' },
      { umaVez: false }
    );
    expect(estado.inserts).toHaveLength(2);
  });

  it('recusa da RLS devolve false sem lançar e permite tentar de novo', async () => {
    allowConsoleWarn(/trackProductUsage recusado/);
    estado.erro = { message: 'row-level security' };
    expect(await trackProductUsage({ accountId: 'a1', featureKey: 'pedidos' })).toBe(
      false
    );
    estado.erro = null;
    expect(await trackProductUsage({ accountId: 'a1', featureKey: 'pedidos' })).toBe(
      true
    );
  });
});
