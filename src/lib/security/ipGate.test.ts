import { describe, expect, it, vi } from 'vitest';
import {
  checarPortaoDeIp,
  decidirBloqueioDeIp,
  ipUtilizavel,
  type ClienteDoPortaoIp,
} from './ipGate';

interface Cenario {
  ip?: unknown;
  bloqueado?: unknown;
  liberado?: unknown;
  erro?: Error;
}

/** Cliente falso: `invoke` e espiao, entao o teste tambem confere a chamada. */
function clienteFalso(c: Cenario = {}) {
  const invoke = vi.fn(async (_nome: 'ip-gate') => ({
    data: {
      ip: 'ip' in c ? c.ip : '203.0.113.9',
      bloqueado: 'bloqueado' in c ? c.bloqueado : false,
      liberadoPorWhitelist: 'liberado' in c ? c.liberado : false,
    },
    error: c.erro ?? null,
  }));
  return { functions: { invoke } };
}

describe('ipUtilizavel', () => {
  it('aceita IPv4 preenchido', () => {
    expect(ipUtilizavel('203.0.113.9')).toBe(true);
    expect(ipUtilizavel('  203.0.113.9  ')).toBe(true);
  });

  it('recusa vazio, desconhecido e nao-string', () => {
    expect(ipUtilizavel('')).toBe(false);
    expect(ipUtilizavel('   ')).toBe(false);
    expect(ipUtilizavel('unknown')).toBe(false);
    expect(ipUtilizavel(null)).toBe(false);
    expect(ipUtilizavel(42)).toBe(false);
  });
});

describe('decidirBloqueioDeIp', () => {
  it('bloqueia apenas quando o IP esta bloqueado e nao esta na whitelist', () => {
    expect(decidirBloqueioDeIp(true, false)).toBe(true);
    expect(decidirBloqueioDeIp(true, true)).toBe(false);
    expect(decidirBloqueioDeIp(false, false)).toBe(false);
    expect(decidirBloqueioDeIp(false, true)).toBe(false);
  });
});

describe('checarPortaoDeIp', () => {
  it('recusa o login de IP bloqueado fora da whitelist e devolve o IP checado', async () => {
    const cliente = clienteFalso({ ip: '198.51.100.7', bloqueado: true });
    await expect(checarPortaoDeIp(cliente)).resolves.toEqual({
      bloqueado: true,
      ip: '198.51.100.7',
      verificado: true,
    });
    expect(cliente.functions.invoke).toHaveBeenCalledWith('ip-gate');
  });

  it('libera IP bloqueado que esta na whitelist', async () => {
    const cliente = clienteFalso({ bloqueado: true, liberado: true });
    await expect(checarPortaoDeIp(cliente)).resolves.toMatchObject({
      bloqueado: false,
      verificado: true,
    });
  });

  it('libera IP fora da lista de bloqueio', async () => {
    const cliente = clienteFalso({ bloqueado: false });
    await expect(checarPortaoDeIp(cliente)).resolves.toMatchObject({
      bloqueado: false,
      verificado: true,
    });
  });

  it('devolve IP apara espacos e mantem o resultado', async () => {
    const cliente = clienteFalso({ ip: '  198.51.100.8  ', bloqueado: true });
    await expect(checarPortaoDeIp(cliente)).resolves.toMatchObject({
      bloqueado: true,
      ip: '198.51.100.8',
    });
  });

  it('falha aberta quando o gateway nao informa o IP', async () => {
    const cliente = clienteFalso({ ip: 'unknown' });
    await expect(checarPortaoDeIp(cliente)).resolves.toEqual({
      bloqueado: false,
      ip: null,
      verificado: false,
    });
  });

  it('falha aberta quando a edge function responde erro', async () => {
    const cliente = clienteFalso({ erro: new Error('gateway fora') });
    await expect(checarPortaoDeIp(cliente)).resolves.toMatchObject({
      bloqueado: false,
      verificado: false,
    });
  });

  it('nao bloqueia quando o corpo vem vazio', async () => {
    const cliente: ClienteDoPortaoIp = {
      functions: { invoke: async () => ({ data: null, error: null }) },
    };
    await expect(checarPortaoDeIp(cliente)).resolves.toEqual({
      bloqueado: false,
      ip: null,
      verificado: false,
    });
  });

  it('falha aberta quando a checagem estoura o tempo limite', async () => {
    const cliente: ClienteDoPortaoIp = {
      functions: { invoke: () => new Promise<never>(() => {}) },
    };
    await expect(checarPortaoDeIp(cliente, 5)).resolves.toMatchObject({
      bloqueado: false,
      verificado: false,
    });
  });
});
