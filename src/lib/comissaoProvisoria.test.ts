import { describe, it, expect } from 'vitest';
import { rotuloProvisao } from './comissaoProvisoria';

describe('rotuloProvisao', () => {
  it('marca como provisória enquanto nao virou firme', () => {
    const r = rotuloProvisao({
      status: 'pending',
      fica_firme_em: '2026-12-30T12:00:00Z',
      firme_em: null,
    });
    expect(r.provisoria).toBe(true);
    expect(r.firme).toBe(false);
    expect(r.label).toContain('Provis');
    expect(r.label).toContain('30/12/2026');
  });

  it('marca como firme quando o servidor carimbou firme_em', () => {
    const r = rotuloProvisao({
      status: 'approved',
      fica_firme_em: '2026-12-30T12:00:00Z',
      firme_em: '2026-12-30T08:10:00Z',
    });
    expect(r.firme).toBe(true);
    expect(r.provisoria).toBe(false);
    expect(r.label).toBe('Firme');
  });

  it('nao rotula provisao em comissao paga ou cancelada', () => {
    const paga = rotuloProvisao({
      status: 'paid',
      fica_firme_em: '2026-12-30T12:00:00Z',
      firme_em: null,
    });
    expect(paga.provisoria).toBe(false);
    const cancelada = rotuloProvisao({
      status: 'cancelled',
      fica_firme_em: '2026-12-30T12:00:00Z',
      firme_em: null,
    });
    expect(cancelada.provisoria).toBe(false);
    expect(cancelada.firme).toBe(false);
  });

  it('comissao antiga sem as datas novas continua neutra', () => {
    const r = rotuloProvisao({ status: 'approved', fica_firme_em: null, firme_em: null });
    expect(r.provisoria).toBe(false);
    expect(r.firme).toBe(false);
    expect(r.label).toBe('Pendente');
  });
});
