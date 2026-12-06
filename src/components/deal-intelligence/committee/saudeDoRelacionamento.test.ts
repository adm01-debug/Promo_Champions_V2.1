import { describe, expect, it } from 'vitest';

import {
  diasDesdeInteracao,
  resumoDoComite,
  textoDaUltimaInteracao,
  type StakeholderParaSaude,
} from './saudeDoRelacionamento';

const AGORA = new Date('2026-12-06T12:00:00Z');

function pessoa(p: Partial<StakeholderParaSaude> = {}): StakeholderParaSaude {
  return {
    dmu_role: 'influencer',
    sentiment: 'neutral',
    influence_level: 'medium',
    last_interaction_at: null,
    ...p,
  };
}

describe('diasDesdeInteracao', () => {
  it('conta os dias cheios desde a ultima interacao', () => {
    expect(
      diasDesdeInteracao({ last_interaction_at: '2026-12-01T12:00:00Z' }, AGORA)
    ).toBe(5);
  });

  it('devolve null sem registro de interacao, em vez de supor 12 dias', () => {
    expect(diasDesdeInteracao({ last_interaction_at: null }, AGORA)).toBeNull();
    expect(diasDesdeInteracao({ last_interaction_at: 'nao-e-data' }, AGORA)).toBeNull();
  });

  it('devolve null com data no futuro, em vez de dias negativos', () => {
    expect(
      diasDesdeInteracao({ last_interaction_at: '2026-12-20T00:00:00Z' }, AGORA)
    ).toBeNull();
  });
});

describe('textoDaUltimaInteracao', () => {
  it('diz quantos dias faz, com o primeiro nome', () => {
    expect(
      textoDaUltimaInteracao(
        { name: 'Marina Alves', last_interaction_at: '2026-12-01T12:00:00Z' },
        AGORA
      )
    ).toBe('Última interação com Marina há 5 dias.');
  });

  it('nao devolve o texto de maquete dos 12 dias por email', () => {
    const texto = textoDaUltimaInteracao(
      { name: 'Marina Alves', last_interaction_at: null },
      AGORA
    );
    expect(texto).toBe('Nenhuma interação registrada com Marina.');
    expect(texto).not.toContain('12 dias');
    expect(texto).not.toContain('email');
  });

  it('usa singular e "hoje" quando cabe', () => {
    expect(
      textoDaUltimaInteracao(
        { name: 'Ana', last_interaction_at: '2026-12-05T12:00:00Z' },
        AGORA
      )
    ).toBe('Última interação com Ana há 1 dia.');
    expect(
      textoDaUltimaInteracao(
        { name: 'Ana', last_interaction_at: '2026-12-06T08:00:00Z' },
        AGORA
      )
    ).toBe('Última interação com Ana registrada hoje.');
  });
});

describe('resumoDoComite', () => {
  it('conta champions, detratores e influencia alta', () => {
    const resumo = resumoDoComite([
      pessoa({ dmu_role: 'champion', sentiment: 'positive', influence_level: 'high' }),
      pessoa({ dmu_role: 'blocker', sentiment: 'neutral' }),
      pessoa({ sentiment: 'negative' }),
      pessoa({ influence_level: 'high' }),
    ]);
    expect(resumo).toEqual({
      total: 4,
      champions: 1,
      detratores: 2,
      influenciaAlta: 2,
    });
  });

  it('comite sem champion e sem detrator devolve zero, nao o rotulo fixo', () => {
    expect(resumoDoComite([pessoa(), pessoa()])).toEqual({
      total: 2,
      champions: 0,
      detratores: 0,
      influenciaAlta: 0,
    });
  });

  it('comite vazio devolve zeros', () => {
    expect(resumoDoComite([])).toEqual({
      total: 0,
      champions: 0,
      detratores: 0,
      influenciaAlta: 0,
    });
  });
});
