import { describe, expect, it } from 'vitest';
import { agruparPorIp, rotuloDoIp } from './bloqueiosWebhook';

describe('agruparPorIp', () => {
  it('conta por IP, ordena pelo mais barulhento e guarda o último horário', () => {
    const r = agruparPorIp([
      {
        id: '1',
        identifier: '1.1.1.1',
        request_count: 300,
        created_at: '2026-12-07T10:00:00Z',
      },
      {
        id: '2',
        identifier: '2.2.2.2',
        request_count: 300,
        created_at: '2026-12-07T11:00:00Z',
      },
      {
        id: '3',
        identifier: '1.1.1.1',
        request_count: 250,
        created_at: '2026-12-07T12:00:00Z',
      },
    ]);
    expect(r.map(x => x.ip)).toEqual(['1.1.1.1', '2.2.2.2']);
    expect(r[0]).toMatchObject({
      bloqueios: 2,
      ultimoEm: '2026-12-07T12:00:00Z',
      limite: 250,
    });
  });
  it('desempata pelo mais recente e aceita lista vazia', () => {
    const r = agruparPorIp([
      { id: '1', identifier: 'a', request_count: 1, created_at: '2026-12-07T10:00:00Z' },
      { id: '2', identifier: 'b', request_count: 1, created_at: '2026-12-07T11:00:00Z' },
    ]);
    expect(r.map(x => x.ip)).toEqual(['b', 'a']);
    expect(agruparPorIp([])).toEqual([]);
  });
});

describe('rotuloDoIp', () => {
  it('troca unknown por texto legível', () => {
    expect(rotuloDoIp('unknown')).toBe('IP não identificado');
    expect(rotuloDoIp('10.0.0.1')).toBe('10.0.0.1');
  });
});
