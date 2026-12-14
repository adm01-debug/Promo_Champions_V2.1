import { describe, expect, it, vi } from 'vitest';
import {
  checarPortaoDeIp,
  decidirBloqueioDeIp,
  ipUtilizavel,
  type ClienteDoPortaoIp,
} from './ipGate';

interface Cenario {
  ip?: unknown;
  erroIp?: Error;
  bloqueado?: boolean;
  liberado?: boolean;
  erroRpc?: Error;
}

/** Cliente falso: `invoke`/`rpc` sao espiões, entao o teste tambem confere as chamadas. */
function clienteFalso(c: Cenario = {}) {
  const invoke = vi.fn(async (_nome: 'get-client-ip') => ({
    data: 'ip' in c ? { ip: c.ip } : { ip: '203.0.113.9' },
    error: c.erroIp ?? null,
  }));
  const rpc = vi.fn(
    async (nome: 'is_ip_blocked' | 'is_ip_whitelisted', _args: { check_ip: string }) => ({
      data: nome === 'is_ip_blocked' ? Boolean(c.bloqueado) : Boolean(c.liberado),
      error: c.erroRpc ?? null,
    })
  );
  return { functions: { invoke }, rpc };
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
    expect(cliente.rpc).toHaveBeenCalledWith('is_ip_blocked', {
      check_ip: '198.51.100.7',
    });
    expect(cliente.rpc).toHaveBeenCalledWith('is_ip_whitelisted', {
      check_ip: '198.51.100.7',
    });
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

  it('nao consulta o banco quando o gateway nao informa o IP', async () => {
    const cliente = clienteFalso({ ip: 'unknown' });
    await expect(checarPortaoDeIp(cliente)).resolves.toEqual({
      bloqueado: false,
      ip: null,
      verificado: false,
    });
    expect(cliente.rpc).not.toHaveBeenCalled();
  });

  it('falha aberta quando a edge function responde erro', async () => {
    const cliente = clienteFalso({ erroIp: new Error('gateway fora') });
    await expect(checarPortaoDeIp(cliente)).resolves.toMatchObject({
      bloqueado: false,
      verificado: false,
    });
  });

  it('falha aberta quando a RPC responde erro', async () => {
    const cliente = clienteFalso({ bloqueado: true, erroRpc: new Error('rpc fora') });
    await expect(checarPortaoDeIp(cliente)).resolves.toMatchObject({
      bloqueado: false,
      verificado: false,
    });
  });

  it('falha aberta quando a checagem estoura o tempo limite', async () => {
    const cliente: ClienteDoPortaoIp = {
      functions: { invoke: () => new Promise<never>(() => {}) },
      rpc: vi.fn(async () => ({ data: false, error: null })),
    };
    await expect(checarPortaoDeIp(cliente, 5)).resolves.toMatchObject({
      bloqueado: false,
      verificado: false,
    });
  });
});
