import { describe, expect, it } from 'vitest';
import {
  contarSinaisDaInspecao,
  montarInspecao,
  passosDeTexto,
  validarInspecao,
  variacaoDaInspecao,
  type Inspecao,
} from './inspecaoDePipeline';

const insp = (over: Partial<Inspecao>): Inspecao => ({
  id: 'i',
  sale_id: 's',
  inspector_id: 'u',
  status_at_inspection: 'proposal',
  amount_at_inspection: 1000,
  forecast_category_at_inspection: 'commit',
  notes: null,
  risk_signals: [],
  next_steps_agreed: [],
  created_at: '2026-12-01',
  ...over,
});

describe('passosDeTexto', () => {
  it('remove marcadores e linhas vazias', () => {
    expect(
      passosDeTexto('- Enviar proposta\n\n2) Ligar quinta\n* Validar preço')
    ).toEqual(['Enviar proposta', 'Ligar quinta', 'Validar preço']);
  });
});

describe('validarInspecao', () => {
  it('exige nota ou passo', () => {
    expect(validarInspecao({ notes: ' ', next_steps: '' })).toHaveLength(1);
    expect(validarInspecao({ notes: 'ok', next_steps: '' })).toEqual([]);
    expect(validarInspecao({ notes: '', next_steps: '- ligar' })).toEqual([]);
  });
});

describe('montarInspecao', () => {
  it('grava o snapshot da venda e os sinais abertos', () => {
    const p = montarInspecao(
      's1',
      'u1',
      { status: 'negotiation', amount: 5000, forecast_category: 'best_case' },
      { notes: ' revisar ', next_steps: '- ligar' },
      [{ id: 'r1', signal_type: 'stagnation', severity: 'high', description: 'parado' }]
    );
    expect(p).toMatchObject({
      sale_id: 's1',
      inspector_id: 'u1',
      status_at_inspection: 'negotiation',
      amount_at_inspection: 5000,
      forecast_category_at_inspection: 'best_case',
      notes: 'revisar',
      next_steps_agreed: ['ligar'],
    });
    expect(contarSinaisDaInspecao(p.risk_signals)).toBe(1);
  });

  it('descarta categoria de forecast fora do enum', () => {
    const p = montarInspecao(
      's',
      'u',
      { status: 'x', amount: null, forecast_category: 'lixo' },
      { notes: 'a', next_steps: '' },
      []
    );
    expect(p.forecast_category_at_inspection).toBeNull();
  });
});

describe('variacaoDaInspecao', () => {
  it('sem anterior não há variação', () => {
    expect(variacaoDaInspecao(insp({}), undefined)).toBeNull();
  });

  it('detecta mudança de status e delta de valor', () => {
    const v = variacaoDaInspecao(
      insp({ status_at_inspection: 'negotiation', amount_at_inspection: 1500 }),
      insp({})
    );
    expect(v).toEqual({ statusMudou: true, deltaValor: 500 });
  });
});
