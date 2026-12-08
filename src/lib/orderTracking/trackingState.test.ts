import { describe, it, expect } from 'vitest';
import { deriveTrackingStages, trackProgress } from './trackingState';
import { OPERATIONAL_STAGES, POST_SALE_STAGES, FINANCIAL_STAGES } from './stages';

const evento = (status: string, created_at: string) => ({ status, created_at });

describe('deriveTrackingStages', () => {
  it('sem eventos, nenhum marco é dado como concluído nem como atual', () => {
    const facts = deriveTrackingStages({ status: 'pending', events: [] });

    expect(facts.expedicao).toEqual({ state: 'pending', at: null });
    expect(facts.entregue.state).toBe('pending');
    expect(Object.values(facts).some(f => f.state === 'current')).toBe(false);
  });

  it('marcos de produção e financeiro são externos, nunca inventados', () => {
    const facts = deriveTrackingStages({ status: 'delivered', events: [] });

    for (const stage of [...OPERATIONAL_STAGES.slice(0, 5), ...FINANCIAL_STAGES]) {
      expect(facts[stage.key]).toEqual({ state: 'unmonitored', at: null });
    }
  });

  it('usa a primeira data registrada do status para expedição e entrega', () => {
    const facts = deriveTrackingStages({
      status: 'delivered',
      events: [
        evento('pending', '2026-04-01T10:00:00Z'),
        evento('shipped', '2026-04-05T08:00:00Z'),
        evento('shipped', '2026-04-06T08:00:00Z'),
        evento('delivered', '2026-04-09T15:00:00Z'),
      ],
    });

    expect(facts.expedicao).toEqual({ state: 'done', at: '2026-04-05T08:00:00Z' });
    expect(facts.logistica_final).toEqual({ state: 'done', at: '2026-04-05T08:00:00Z' });
    expect(facts.entregue).toEqual({ state: 'done', at: '2026-04-09T15:00:00Z' });
  });

  it('aponta o próximo marco da trilha operacional como atual', () => {
    const facts = deriveTrackingStages({
      status: 'shipped',
      events: [evento('shipped', '2026-04-05T08:00:00Z')],
    });

    expect(facts.entregue.state).toBe('current');
    expect(facts.expedicao.state).toBe('done');
  });

  it('pedido cancelado bloqueia os marcos não alcançados e preserva os concluídos', () => {
    const facts = deriveTrackingStages({
      status: 'cancelled',
      events: [evento('cancelled', '2026-04-02T09:00:00Z')],
    });

    expect(facts.expedicao.state).toBe('blocked');
    expect(facts.entregue.state).toBe('blocked');
    expect(Object.values(facts).some(f => f.state === 'current')).toBe(false);
  });

  it('NPS enviado conclui pós-venda e deixa a coleta como próximo marco', () => {
    const facts = deriveTrackingStages({
      status: 'delivered',
      events: [],
      nps: { sent_at: '2026-04-16T10:00:00Z', responded_at: null, score: null },
    });

    expect(facts.pos_venda).toEqual({ state: 'done', at: '2026-04-16T10:00:00Z' });
    expect(facts.nps.state).toBe('current');
  });

  it('NPS respondido conclui a coleta', () => {
    const facts = deriveTrackingStages({
      status: 'delivered',
      events: [],
      nps: {
        sent_at: '2026-04-16T10:00:00Z',
        responded_at: '2026-04-18T11:00:00Z',
        score: 9,
      },
    });

    expect(facts.pos_venda.state).toBe('done');
    expect(facts.nps).toEqual({ state: 'done', at: '2026-04-18T11:00:00Z' });
    expect(facts.suporte.state).toBe('unmonitored');
  });

  it('sem NPS, a trilha de pós-venda não é dada como iniciada', () => {
    const facts = deriveTrackingStages({ status: 'delivered', events: [], nps: null });

    expect(facts.pos_venda.state).toBe('pending');
    expect(facts.nps.state).toBe('pending');
  });
});

describe('trackProgress', () => {
  it('conta apenas marcos monitorados', () => {
    const facts = deriveTrackingStages({
      status: 'shipped',
      events: [evento('shipped', '2026-04-05T08:00:00Z')],
    });

    expect(trackProgress(OPERATIONAL_STAGES, facts)).toEqual({ done: 2, monitored: 3 });
    expect(trackProgress(FINANCIAL_STAGES, facts)).toEqual({ done: 0, monitored: 0 });
    expect(trackProgress(POST_SALE_STAGES, facts)).toEqual({ done: 0, monitored: 2 });
  });
});
