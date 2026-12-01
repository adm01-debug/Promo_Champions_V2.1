import { describe, expect, it } from 'vitest';
import { combinar, montarInsight } from './useClientVsIndustry';

describe('combinar — cliente x setor a partir da mesma RPC', () => {
  it('cruza as metricas pelo nome e calcula o insight com a diferenca real', () => {
    const linhas = combinar(
      [
        { metric_name: 'Volume', industry_avg: 50, unit: 'un' },
        { metric_name: 'Conversão', industry_avg: 50, unit: '%' },
      ],
      [
        { metric_name: 'Volume', industry_avg: 30, unit: 'un' },
        { metric_name: 'Conversão', industry_avg: '33.33', unit: '%' },
      ]
    );

    expect(linhas).toHaveLength(2);
    expect(linhas[0]).toMatchObject({
      metric: 'Volume',
      client: 50,
      sector: 30,
      unit: 'un',
    });
    expect(linhas[0]?.insight).toBe('Volume 66.7% acima da media do setor.');
    expect(linhas[1]?.sector).toBeCloseTo(33.33, 2);
  });

  it('descarta metrica que existe num lado e nao no outro', () => {
    const linhas = combinar(
      [
        { metric_name: 'Volume', industry_avg: 10, unit: 'un' },
        { metric_name: 'Satisfação', industry_avg: 8, unit: 'NPS 0-10' },
      ],
      [{ metric_name: 'Volume', industry_avg: 10, unit: 'un' }]
    );
    expect(linhas.map(l => l.metric)).toEqual(['Volume']);
  });

  it('descarta linha com valor nulo ou nao numerico em vez de virar NaN na tela', () => {
    const linhas = combinar(
      [
        { metric_name: 'Volume', industry_avg: null, unit: 'un' },
        { metric_name: 'Conversão', industry_avg: 'abc', unit: '%' },
      ],
      [
        { metric_name: 'Volume', industry_avg: 10, unit: 'un' },
        { metric_name: 'Conversão', industry_avg: 10, unit: '%' },
      ]
    );
    expect(linhas).toEqual([]);
  });

  it('sem dado nenhum devolve lista vazia — nao ha fallback fabricado', () => {
    expect(combinar([], [])).toEqual([]);
  });
});

describe('montarInsight', () => {
  it('diferenca menor que 5% e tratada como em linha com o setor', () => {
    expect(montarInsight('Volume', 102, 100)).toBe(
      'Volume em linha com o setor (2.0% de diferenca).'
    );
  });

  it('acima e abaixo saem com o sinal certo', () => {
    expect(montarInsight('Conversão', 15, 10)).toBe(
      'Conversão 50.0% acima da media do setor.'
    );
    expect(montarInsight('Conversão', 5, 10)).toBe(
      'Conversão 50.0% abaixo da media do setor.'
    );
  });

  it('setor zerado nao divide por zero', () => {
    expect(montarInsight('Frequência', 3, 0)).toBe(
      'Sem base setorial comparavel para frequência nesta janela.'
    );
  });
});
