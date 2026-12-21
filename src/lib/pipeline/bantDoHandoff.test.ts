import { describe, expect, it } from 'vitest';
import { BANT_VAZIO, lerBantDoHandoff, temBant } from './bantDoHandoff';

describe('lerBantDoHandoff', () => {
  it('traduz os códigos gravados pelo formulário do SDR', () => {
    expect(
      lerBantDoHandoff({
        budget: 'high',
        authority: 'decision_maker',
        timing: 'urgent',
        pains: 'Atraso na entrega',
        qualification_date: '2026-12-18T10:00:00.000Z',
      })
    ).toEqual({
      budget: 'Alto (> R$ 20k)',
      authority: 'Tomador de Decisão',
      timing: 'Imediato (1 mês)',
      pains: 'Atraso na entrega',
      qualificadoEm: '2026-12-18T10:00:00.000Z',
    });
  });

  it('código desconhecido é exibido como veio, sem sumir', () => {
    expect(lerBantDoHandoff({ budget: 'enterprise' }).budget).toBe('enterprise');
  });

  it('ignora as chaves do fluxo de enriquecimento e campo vazio', () => {
    expect(
      lerBantDoHandoff({ linkedin_url: 'https://x', industry: 'Varejo', budget: '  ' })
    ).toEqual(BANT_VAZIO);
  });

  it('aceita jsonb nulo ou de outro tipo', () => {
    expect(lerBantDoHandoff(null)).toEqual(BANT_VAZIO);
    expect(lerBantDoHandoff('texto')).toEqual(BANT_VAZIO);
  });
});

describe('temBant', () => {
  it('false sem nenhuma dimensão, true com qualquer uma', () => {
    expect(temBant(BANT_VAZIO)).toBe(false);
    expect(temBant(lerBantDoHandoff({ timing: 'short' }))).toBe(true);
  });
});
