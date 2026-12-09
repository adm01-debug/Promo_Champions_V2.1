import { describe, expect, it } from 'vitest';
import { agruparSeries, rotuloDaMetrica } from './telemetriaHelpers';

describe('agruparSeries', () => {
  it('agrupa por tipo, ordena por data e calcula a variação', () => {
    const series = agruparSeries([
      {
        id: '1',
        metric_type: 'ligacoes',
        metric_value: 10,
        captured_at: '2026-12-02T10:00:00Z',
      },
      {
        id: '2',
        metric_type: 'ligacoes',
        metric_value: 4,
        captured_at: '2026-12-01T10:00:00Z',
      },
      {
        id: '3',
        metric_type: 'emails',
        metric_value: 7,
        captured_at: '2026-12-01T10:00:00Z',
      },
    ]);
    const lig = series.find(s => s.tipo === 'ligacoes')!;
    expect(lig.pontos.map(p => p.valor)).toEqual([4, 10]);
    expect(lig.ultimo).toBe(10);
    expect(lig.variacao).toBe(6);
    expect(series.find(s => s.tipo === 'emails')!.variacao).toBeNull();
    expect(series[0]!.tipo).toBe('ligacoes');
  });
  it('descarta pontos sem valor ou sem data e nomeia o tipo ausente', () => {
    const series = agruparSeries([
      {
        id: '1',
        metric_type: null,
        metric_value: 3,
        captured_at: '2026-12-01T10:00:00Z',
      },
      {
        id: '2',
        metric_type: 'x',
        metric_value: null,
        captured_at: '2026-12-01T10:00:00Z',
      },
      { id: '3', metric_type: 'x', metric_value: 1, captured_at: null },
    ]);
    expect(series).toHaveLength(1);
    expect(series[0]!.tipo).toBe('sem_tipo');
  });
  it('formata o rótulo', () => {
    expect(rotuloDaMetrica('tempo_resposta_min')).toBe('Tempo resposta min');
  });
});
