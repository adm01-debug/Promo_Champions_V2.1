import { describe, expect, it } from 'vitest';
import { montarAlertas, type EstadoAlertaChurn } from './useClientIntelligenceAlerts';

function estado(over: Partial<EstadoAlertaChurn> = {}): EstadoAlertaChurn {
  return {
    last_level: 'medium',
    last_days_since: 45,
    last_expected_interval_days: 30,
    last_threshold_days: 40,
    last_alerted_at: '2026-11-30T12:00:00.000Z',
    ...over,
  };
}

describe('montarAlertas', () => {
  it('nao devolve alerta nenhum sem medicao', () => {
    // É o ponto do conserto: sem dado medido, a tela mostra estado vazio
    // honesto, não alerta inventado.
    expect(montarAlertas(null)).toEqual([]);
    expect(montarAlertas(estado({ last_days_since: null }))).toEqual([]);
  });

  it('todo numero do alerta vem da linha medida', () => {
    const [alerta] = montarAlertas(estado());

    expect(alerta).toBeDefined();
    expect(alerta?.description).toBe(
      'Última compra há 45 dias. O intervalo médio deste cliente é de 30 dias. O alerta dispara a partir de 40 dias.'
    );
    expect(alerta?.impact).toBe('45 dias sem compra');
    expect(alerta?.category).toBe('Retenção');
    expect(alerta?.priority).toBe('medium');
  });

  it('omite a parte do intervalo ou do limite quando o motor nao mediu', () => {
    const [semMedio] = montarAlertas(estado({ last_expected_interval_days: null }));
    expect(semMedio?.description).toBe(
      'Última compra há 45 dias. O alerta dispara a partir de 40 dias.'
    );

    const [semLimite] = montarAlertas(estado({ last_threshold_days: null }));
    expect(semLimite?.description).toBe(
      'Última compra há 45 dias. O intervalo médio deste cliente é de 30 dias.'
    );

    const [soDias] = montarAlertas(
      estado({ last_expected_interval_days: null, last_threshold_days: null })
    );
    expect(soDias?.description).toBe('Última compra há 45 dias.');
  });

  it('traduz o nivel do motor para a prioridade da tela', () => {
    expect(montarAlertas(estado({ last_level: 'critical' }))[0]?.priority).toBe('high');
    expect(montarAlertas(estado({ last_level: 'high' }))[0]?.priority).toBe('high');
    expect(montarAlertas(estado({ last_level: 'low' }))[0]?.priority).toBe('low');
    // Nível desconhecido não vira 'high' por acidente.
    expect(montarAlertas(estado({ last_level: 'coisa-nova' }))[0]?.priority).toBe(
      'medium'
    );
    expect(montarAlertas(estado({ last_level: null }))[0]?.priority).toBe('medium');
  });

  it('concorda o singular de dia', () => {
    const [um] = montarAlertas(
      estado({
        last_days_since: 1,
        last_expected_interval_days: 1,
        last_threshold_days: 1,
      })
    );
    expect(um?.description).toBe(
      'Última compra há 1 dia. O intervalo médio deste cliente é de 1 dia. O alerta dispara a partir de 1 dia.'
    );
    expect(um?.impact).toBe('1 dia sem compra');
  });

  it('ignora intervalo e limite zerados em vez de imprimir "0 dias"', () => {
    const [a] = montarAlertas(
      estado({ last_expected_interval_days: 0, last_threshold_days: 0 })
    );
    expect(a?.description).toBe('Última compra há 45 dias.');
  });
});
