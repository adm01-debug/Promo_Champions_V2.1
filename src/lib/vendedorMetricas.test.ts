import { describe, expect, it } from 'vitest';
import { calcularMetricasPainelVendedor } from './vendedorMetricas';

const venda = (
  over: Partial<
    Parameters<typeof calcularMetricasPainelVendedor>[0]['currentSales'][number]
  > = {}
) => ({
  amount: 1000,
  status: 'completed',
  category: 'Brindes',
  created_at: '2026-12-10T12:00:00.000Z',
  ...over,
});

const entrada = (
  over: Partial<Parameters<typeof calcularMetricasPainelVendedor>[0]> = {}
) => ({
  goal: 0,
  commissionRate: 0,
  currentSales: [],
  previousSales: [],
  allSales: [],
  ...over,
});

describe('calcularMetricasPainelVendedor', () => {
  it('usa a taxa recebida por parametro, nao a do cadastro do vendedor', () => {
    // Etapa 042 (A-122): quem chama resolve a precedencia (banco antes do
    // commission_rate digitado a mao). O modulo so aplica o que recebe, entao
    // nao ha como a tela estimar o dobro da regra vigente.
    const { commission } = calcularMetricasPainelVendedor(
      entrada({ commissionRate: 5, currentSales: [venda({ amount: 2000 })] })
    );
    expect(commission).toBe(100);
  });

  it('taxa zero nao gera comissao', () => {
    const { commission } = calcularMetricasPainelVendedor(
      entrada({ commissionRate: 0, currentSales: [venda({ amount: 9999 })] })
    );
    expect(commission).toBe(0);
  });

  it('so soma venda ganha no faturamento', () => {
    const { totalRevenue } = calcularMetricasPainelVendedor(
      entrada({
        currentSales: [
          venda({ amount: 300, status: 'completed' }),
          venda({ amount: 700, status: 'pending' }),
          venda({ amount: 500, status: 'cancelled' }),
        ],
      })
    );
    expect(totalRevenue).toBe(300);
  });

  it('pipeline soma apenas pending e negotiation', () => {
    const { pipelineValue } = calcularMetricasPainelVendedor(
      entrada({
        currentSales: [
          venda({ amount: 100, status: 'pending' }),
          venda({ amount: 200, status: 'negotiation' }),
          venda({ amount: 400, status: 'completed' }),
        ],
      })
    );
    expect(pipelineValue).toBe(300);
  });

  it('amount em texto (numeric do Postgres) entra na conta', () => {
    const { totalRevenue } = calcularMetricasPainelVendedor(
      entrada({ currentSales: [venda({ amount: '1500.50' })] })
    );
    expect(totalRevenue).toBe(1500.5);
  });

  it('sem mes anterior a variacao e zero, nao divisao por zero', () => {
    const { revenueChange } = calcularMetricasPainelVendedor(
      entrada({ currentSales: [venda({ amount: 1000 })], previousSales: [] })
    );
    expect(revenueChange).toBe(0);
  });

  it('calcula a variacao contra o mes anterior', () => {
    const { revenueChange } = calcularMetricasPainelVendedor(
      entrada({
        currentSales: [venda({ amount: 1500 })],
        previousSales: [venda({ amount: 1000 })],
      })
    );
    expect(revenueChange).toBe(50);
  });

  it('meta zero nao vira progresso infinito', () => {
    const { goalProgress } = calcularMetricasPainelVendedor(
      entrada({ goal: 0, currentSales: [venda({ amount: 5000 })] })
    );
    expect(goalProgress).toBe(0);
  });

  it('progresso da meta em porcentagem', () => {
    const { goalProgress } = calcularMetricasPainelVendedor(
      entrada({ goal: 10000, currentSales: [venda({ amount: 2500 })] })
    );
    expect(goalProgress).toBe(25);
  });

  it('meta ja batida nao pede venda diaria negativa', () => {
    const { dailyRequired } = calcularMetricasPainelVendedor(
      entrada({ goal: 1000, currentSales: [venda({ amount: 5000 })] })
    );
    expect(dailyRequired).toBe(0);
  });

  it('agrupa o grafico por dia e por categoria', () => {
    const { chartData, categoryData } = calcularMetricasPainelVendedor(
      entrada({
        currentSales: [
          venda({
            amount: 100,
            category: 'Brindes',
            created_at: '2026-12-10T09:00:00.000Z',
          }),
          venda({
            amount: 200,
            category: 'Brindes',
            created_at: '2026-12-10T18:00:00.000Z',
          }),
          venda({
            amount: 300,
            category: 'Textil',
            created_at: '2026-12-11T09:00:00.000Z',
          }),
        ],
      })
    );
    expect(chartData).toEqual([
      { day: '10/12', value: 300 },
      { day: '11/12', value: 300 },
    ]);
    expect(categoryData).toEqual([
      { name: 'Brindes', value: 300 },
      { name: 'Textil', value: 300 },
    ]);
  });

  it('negocios recentes ficam em cinco', () => {
    const { recentDeals } = calcularMetricasPainelVendedor(
      entrada({ allSales: Array.from({ length: 9 }, () => venda()) })
    );
    expect(recentDeals).toHaveLength(5);
  });

  it('tarefa parada e a pendente com tres dias ou mais', () => {
    const agora = new Date();
    const ontem = new Date(agora.getTime() - 86_400_000).toISOString();
    const velha = new Date(agora.getTime() - 5 * 86_400_000).toISOString();
    const { staleTasks } = calcularMetricasPainelVendedor(
      entrada({
        currentSales: [
          venda({ amount: 10, status: 'pending', created_at: ontem }),
          venda({ amount: 20, status: 'pending', created_at: velha }),
        ],
      })
    );
    expect(staleTasks).toHaveLength(1);
    expect(Number(staleTasks[0]?.amount)).toBe(20);
  });
});
