import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AVISO_SO_LEITURA,
  definirDemonstracao,
  donoDaDemonstracao,
  fetchComDemonstracao,
} from './demonstracao';

const BASE = 'https://exemplo.supabase.co';
const rede = vi.fn((_u: RequestInfo | URL, _o?: RequestInit) =>
  Promise.resolve(new Response('[]'))
);
const cabecalho = (n = 0) =>
  new Headers(rede.mock.calls[n]?.[1]?.headers).get('x-demonstracao');

describe('fetchComDemonstracao', () => {
  beforeEach(() => {
    rede.mockClear();
    vi.stubGlobal('fetch', rede);
    definirDemonstracao(null);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('desligada, nada muda', async () => {
    const opcoes = { method: 'POST', headers: { apikey: 'k' } };
    await fetchComDemonstracao(`${BASE}/rest/v1/sales`, opcoes);
    expect(rede).toHaveBeenCalledWith(`${BASE}/rest/v1/sales`, opcoes);
  });

  it('ligada, leitura e relatório pedem a demonstração sem perder os cabeçalhos', async () => {
    definirDemonstracao('u1');
    await fetchComDemonstracao(`${BASE}/rest/v1/sales?select=id`, {
      headers: { apikey: 'k' },
    });
    await fetchComDemonstracao(`${BASE}/rest/v1/rpc/win_rate_breakdown`, {
      method: 'POST',
    });
    expect([cabecalho(0), cabecalho(1)]).toEqual(['1', '1']);
    expect(new Headers(rede.mock.calls[0]?.[1]?.headers).get('apikey')).toBe('k');
  });

  it.each(['POST', 'PATCH', 'DELETE'])(
    'ligada, %s em tabela não sai da tela',
    async method => {
      definirDemonstracao('u1');
      const r = await fetchComDemonstracao(`${BASE}/rest/v1/sales_goals`, { method });
      expect(rede).not.toHaveBeenCalled();
      expect(r.status).toBe(403);
      expect(await r.json()).toMatchObject({ message: AVISO_SO_LEITURA });
    }
  );

  it('ligada, sessão e funções publicadas seguem sem o pedido de demonstração', async () => {
    definirDemonstracao('u1');
    await fetchComDemonstracao(`${BASE}/rest/v1/active_sessions`, { method: 'POST' });
    await fetchComDemonstracao(`${BASE}/functions/v1/revops-hub`, { method: 'POST' });
    await fetchComDemonstracao(`${BASE}/auth/v1/token`, { method: 'POST' });
    expect(rede).toHaveBeenCalledTimes(3);
    expect([cabecalho(0), cabecalho(1), cabecalho(2)]).toEqual([null, null, null]);
  });

  it('a chave é da aba e guarda quem ligou', () => {
    definirDemonstracao('u1');
    expect(donoDaDemonstracao()).toBe('u1');
    definirDemonstracao(null);
    expect(donoDaDemonstracao()).toBeNull();
  });
});
