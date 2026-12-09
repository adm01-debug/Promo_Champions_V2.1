import { describe, expect, it } from 'vitest';
import {
  resumoDasApostas,
  situacaoDaAposta,
  xpDaLiquidacao,
  type ApostaDeDesempenho,
} from './apostasHelpers';

const agora = new Date('2026-12-09T12:00:00Z');
const aposta = (p: Partial<ApostaDeDesempenho>): ApostaDeDesempenho => ({
  id: 'a',
  salesperson_id: 's',
  bet_type: 'deals',
  target_value: 10,
  current_value: 0,
  xp_wagered: 100,
  xp_multiplier: 2,
  status: 'active',
  description: null,
  ends_at: '2026-12-20T00:00:00Z',
  resolved_at: null,
  salespeople: { name: 'Ana' },
  ...p,
});

describe('situacaoDaAposta', () => {
  it('classifica como a função de banco', () => {
    expect(situacaoDaAposta(aposta({}), agora)).toBe('em_andamento');
    expect(situacaoDaAposta(aposta({ current_value: 10 }), agora)).toBe('ganha_pendente');
    expect(situacaoDaAposta(aposta({ ends_at: '2026-12-01T00:00:00Z' }), agora)).toBe(
      'vencida_pendente'
    );
    expect(situacaoDaAposta(aposta({ status: 'won' }), agora)).toBe('resolvida');
  });
  it('meta batida vence prazo vencido', () => {
    expect(
      situacaoDaAposta(
        aposta({ current_value: 12, ends_at: '2026-12-01T00:00:00Z' }),
        agora
      )
    ).toBe('ganha_pendente');
  });
});

describe('xpDaLiquidacao e resumo', () => {
  it('credita aposta*multiplicador na ganha e debita a aposta na perdida', () => {
    expect(xpDaLiquidacao(aposta({ current_value: 10 }))).toBe(200);
    expect(xpDaLiquidacao(aposta({ ends_at: '2020-01-01T00:00:00Z' }))).toBe(-100);
    expect(xpDaLiquidacao(aposta({ status: 'lost' }))).toBe(0);
  });
  it('conta pendentes', () => {
    const r = resumoDasApostas(
      [
        aposta({}),
        aposta({ current_value: 11 }),
        aposta({ ends_at: '2026-12-01T00:00:00Z' }),
        aposta({ status: 'lost' }),
      ],
      agora
    );
    expect(r).toEqual({
      emAndamento: 1,
      ganhasPendentes: 1,
      vencidasPendentes: 1,
      resolvidas: 1,
      pendentes: 2,
    });
  });
});
