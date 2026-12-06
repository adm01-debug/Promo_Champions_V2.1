import { describe, expect, it } from 'vitest';

import {
  etapasDeEngajamento,
  mensagemDeErro,
  percentualExibivel,
} from './emailEngagementFunnel';

describe('etapasDeEngajamento', () => {
  it('usa as taxas reais nas tres etapas, na ordem do funil', () => {
    expect(
      etapasDeEngajamento({
        totalSent: 200,
        successRate: 98,
        openRate: 41.5,
        clickRate: 7.25,
      })
    ).toEqual([
      { etapa: 'Entregues', pct: 98 },
      { etapa: 'Abertos', pct: 41.5 },
      { etapa: 'Clicados', pct: 7.25 },
    ]);
  });

  it('nao devolve os valores de maquete 100 / 24.5 / 3.2 quando o dado e outro', () => {
    const etapas = etapasDeEngajamento({
      totalSent: 10,
      successRate: 90,
      openRate: 50,
      clickRate: 10,
    });
    expect(etapas.map(e => e.pct)).not.toEqual([100, 24.5, 3.2]);
  });

  it('zera tudo quando nenhum e-mail foi enviado', () => {
    expect(
      etapasDeEngajamento({
        totalSent: 0,
        successRate: 0,
        openRate: 0,
        clickRate: 0,
      }).map(e => e.pct)
    ).toEqual([0, 0, 0]);
  });
});

describe('percentualExibivel', () => {
  it('limita acima de 100', () => {
    expect(percentualExibivel(140)).toBe(100);
  });

  it('limita abaixo de zero', () => {
    expect(percentualExibivel(-3)).toBe(0);
  });

  it('trata valor invalido como zero', () => {
    expect(percentualExibivel(Number.NaN)).toBe(0);
    expect(percentualExibivel(Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe('mensagemDeErro', () => {
  it('usa a mensagem do erro quando existe', () => {
    expect(mensagemDeErro({ message: 'permission denied' })).toBe('permission denied');
  });

  it('cai no texto padrao quando nao ha mensagem', () => {
    expect(mensagemDeErro(null)).toBe(
      'Erro ao carregar o funil de engajamento de e-mail.'
    );
  });
});
