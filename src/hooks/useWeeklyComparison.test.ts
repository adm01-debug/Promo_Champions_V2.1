import { describe, expect, it } from 'vitest';

import {
  dataDeReferencia,
  metricasDaSemana,
  primeiroErroDeConsulta,
  vendasNaJanela,
  type VendaDaSemana,
} from './useWeeklyComparison';

describe('primeiroErroDeConsulta', () => {
  it('devolve null quando nenhuma consulta falhou', () => {
    expect(primeiroErroDeConsulta([{ error: null }, { error: null }])).toBeNull();
  });

  it('devolve o primeiro erro encontrado', () => {
    const erro = { code: '42501', message: 'permission denied' };
    expect(
      primeiroErroDeConsulta([{ error: null }, { error: erro }, { error: {} }])
    ).toBe(erro);
  });

  it('devolve null com a lista vazia', () => {
    expect(primeiroErroDeConsulta([])).toBeNull();
  });
});

describe('dataDeReferencia', () => {
  it('usa closed_at quando a venda tem data de fechamento', () => {
    expect(
      dataDeReferencia({
        created_at: '2026-01-10T00:00:00Z',
        closed_at: '2026-12-02T00:00:00Z',
      })
    ).toBe('2026-12-02T00:00:00Z');
  });

  it('cai em created_at quando a venda ainda nao fechou', () => {
    expect(
      dataDeReferencia({ created_at: '2026-12-03T00:00:00Z', closed_at: null })
    ).toBe('2026-12-03T00:00:00Z');
  });
});

const venda = (p: Partial<VendaDaSemana> & { id: string }): VendaDaSemana => ({
  amount: 1000,
  status: 'completed',
  created_at: '2026-12-02T12:00:00Z',
  closed_at: null,
  ...p,
});

const INICIO = new Date('2026-11-30T00:00:00Z');
const FIM = new Date('2026-12-06T23:59:59Z');

describe('vendasNaJanela', () => {
  it('inclui a venda antiga fechada dentro da janela', () => {
    const antiga = venda({
      id: 'a',
      created_at: '2026-01-15T00:00:00Z',
      closed_at: '2026-12-03T10:00:00Z',
    });
    expect(vendasNaJanela([antiga], INICIO, FIM).map(v => v.id)).toEqual(['a']);
  });

  it('exclui a venda criada na janela mas fechada depois dela', () => {
    const vazou = venda({
      id: 'b',
      created_at: '2026-12-02T00:00:00Z',
      closed_at: '2026-12-20T00:00:00Z',
    });
    expect(vendasNaJanela([vazou], INICIO, FIM)).toEqual([]);
  });

  it('inclui a venda aberta criada na janela', () => {
    const aberta = venda({ id: 'c', status: 'negotiation', closed_at: null });
    expect(vendasNaJanela([aberta], INICIO, FIM).map(v => v.id)).toEqual(['c']);
  });

  it('ignora data invalida em vez de deixar a venda passar', () => {
    const quebrada = venda({ id: 'd', created_at: 'nao-e-data', closed_at: null });
    expect(vendasNaJanela([quebrada], INICIO, FIM)).toEqual([]);
  });
});

describe('metricasDaSemana', () => {
  it('conta a receita pela data de fechamento, nao pela de cadastro', () => {
    const vendas = [
      // fechada nesta semana, cadastrada em janeiro: ENTRA na receita
      venda({
        id: 'a',
        amount: 5000,
        created_at: '2026-01-15T00:00:00Z',
        closed_at: '2026-12-03T10:00:00Z',
      }),
      // cadastrada nesta semana e ainda aberta: nao soma receita, mas e base de conversao
      venda({ id: 'b', amount: 9000, status: 'negotiation', closed_at: null }),
    ];
    const m = metricasDaSemana(vendas, [], [], INICIO, FIM);
    expect(m.revenue).toBe(5000);
    expect(m.salesCount).toBe(1);
    expect(m.conversionRate).toBe(50);
    expect(m.avgTicket).toBe(5000);
  });

  it('nao conta a venda ganha cujo fechamento caiu fora da janela', () => {
    const vendas = [
      venda({
        id: 'a',
        amount: 5000,
        created_at: '2026-12-01T00:00:00Z',
        closed_at: '2026-12-15T00:00:00Z',
      }),
    ];
    const m = metricasDaSemana(vendas, [], [], INICIO, FIM);
    expect(m.revenue).toBe(0);
    expect(m.salesCount).toBe(0);
    expect(m.conversionRate).toBe(0);
  });

  it('trata amount nulo como zero sem virar NaN', () => {
    const m = metricasDaSemana(
      [venda({ id: 'a', amount: null, closed_at: '2026-12-02T00:00:00Z' })],
      [],
      [],
      INICIO,
      FIM
    );
    expect(m.revenue).toBe(0);
    expect(m.salesCount).toBe(1);
    expect(m.avgTicket).toBe(0);
  });

  it('semana sem venda nenhuma devolve zeros sem dividir por zero', () => {
    const m = metricasDaSemana([], [{ id: 'x' }], [{ id: 'y' }], INICIO, FIM);
    expect(m).toEqual({
      revenue: 0,
      salesCount: 0,
      conversionRate: 0,
      avgTicket: 0,
      activitiesCount: 1,
      newClients: 1,
    });
  });
});
