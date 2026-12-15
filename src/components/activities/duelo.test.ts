import { describe, expect, it } from 'vitest';

import { situacaoDoDuelo, viradaDoDuelo } from './duelo';
import type { ActivityGoalProgress } from '@/hooks/activities/useActivityGoals';

function duelista(
  nome: string,
  goals: ActivityGoalProgress['goals'],
  current: ActivityGoalProgress['current']
): ActivityGoalProgress {
  const metas = (Object.keys(goals) as (keyof typeof goals)[]).filter(k => goals[k] > 0);
  const pct = (k: keyof typeof goals) =>
    goals[k] > 0 ? Math.min((current[k] / goals[k]) * 100, 100) : 0;
  const overall = metas.length
    ? metas.reduce((soma, k) => soma + pct(k), 0) / metas.length
    : 0;
  return {
    salesperson_id: nome,
    salesperson_name: nome,
    avatar_url: null,
    role: 'vendedor',
    goals,
    current,
    progress: {
      calls: pct('calls'),
      emails: pct('emails'),
      meetings: pct('meetings'),
      linkedin: pct('linkedin'),
      whatsapp: pct('whatsapp'),
      overall,
    },
    hasGoals: metas.length > 0,
  };
}

const SEM_META = { calls: 0, emails: 0, meetings: 0, linkedin: 0, whatsapp: 0 };

describe('viradaDoDuelo', () => {
  it('converte a diferença de percentual em unidades reais da atividade', () => {
    // Meta única de 10 ligações: cada ligação vale 10 pontos de overall.
    const lider = duelista(
      'Lider',
      { ...SEM_META, calls: 10 },
      { ...SEM_META, calls: 8 }
    );
    const desafiante = duelista(
      'Desafiante',
      { ...SEM_META, calls: 10 },
      { ...SEM_META, calls: 5 }
    );
    expect(lider.progress.overall - desafiante.progress.overall).toBe(30);
    expect(viradaDoDuelo(lider, desafiante)).toEqual({
      atividade: 'calls',
      rotulo: 'ligações',
      quantidade: 3,
    });
  });

  it('divide os pontos pelo número de metas ativas', () => {
    // Duas metas de 10: cada unidade vale (100/10)/2 = 5 pontos.
    const goals = { ...SEM_META, calls: 10, emails: 10 };
    const lider = duelista('Lider', goals, { ...SEM_META, calls: 10, emails: 10 });
    const desafiante = duelista('Desafiante', goals, {
      ...SEM_META,
      calls: 6,
      emails: 10,
    });
    expect(lider.progress.overall - desafiante.progress.overall).toBe(20);
    expect(viradaDoDuelo(lider, desafiante)?.quantidade).toBe(4);
  });

  it('escolhe a atividade pendente que exige menos esforço', () => {
    const goals = { ...SEM_META, calls: 20, meetings: 4 };
    const lider = duelista('Lider', goals, { ...SEM_META, calls: 20, meetings: 2 });
    const desafiante = duelista('Desafiante', goals, {
      ...SEM_META,
      calls: 10,
      meetings: 2,
    });
    // Diferença de 25 pontos: 10 ligações (2,5 pontos cada) ou 2 reuniões (12,5 cada).
    expect(lider.progress.overall - desafiante.progress.overall).toBe(25);
    expect(viradaDoDuelo(lider, desafiante)).toEqual({
      atividade: 'meetings',
      rotulo: 'reuniões',
      quantidade: 2,
    });
  });

  it('devolve null quando nenhuma meta pendente fecha a diferença sozinha', () => {
    const goals = { ...SEM_META, calls: 10, emails: 10 };
    const lider = duelista('Lider', goals, { ...SEM_META, calls: 10, emails: 10 });
    const desafiante = duelista('Desafiante', goals, {
      ...SEM_META,
      calls: 0,
      emails: 0,
    });
    // Diferença 100 pontos; cada meta zerada vale no máximo 50.
    expect(viradaDoDuelo(lider, desafiante)).toBeNull();
  });

  it('devolve null quando o desafiante já empatou ou passou', () => {
    const goals = { ...SEM_META, calls: 10 };
    const lider = duelista('Lider', goals, { ...SEM_META, calls: 5 });
    const desafiante = duelista('Desafiante', goals, { ...SEM_META, calls: 7 });
    expect(viradaDoDuelo(lider, desafiante)).toBeNull();
  });

  it('devolve null quando o desafiante não tem meta ativa', () => {
    const lider = duelista(
      'Lider',
      { ...SEM_META, calls: 10 },
      { ...SEM_META, calls: 9 }
    );
    const desafiante = duelista('Desafiante', { ...SEM_META }, { ...SEM_META });
    expect(viradaDoDuelo(lider, desafiante)).toBeNull();
  });

  it('não inventa fator 1.5 nem janela de 2h', () => {
    const goals = { ...SEM_META, calls: 10 };
    const lider = duelista('Lider', goals, { ...SEM_META, calls: 10 });
    const desafiante = duelista('Desafiante', goals, { ...SEM_META, calls: 8 });
    const antigo = Math.round(
      (lider.progress.overall - desafiante.progress.overall) * 1.5
    );
    expect(antigo).toBe(30);
    expect(viradaDoDuelo(lider, desafiante)?.quantidade).toBe(2);
  });
});

describe('situacaoDoDuelo', () => {
  it('reconhece o empate no percentual geral', () => {
    const goals = { ...SEM_META, calls: 10 };
    const lider = duelista('Lider', goals, { ...SEM_META, calls: 5 });
    const desafiante = duelista('Desafiante', goals, { ...SEM_META, calls: 5 });
    expect(situacaoDoDuelo(lider, desafiante)).toBe('empatado');
  });

  it('reconhece quem está atrás e quem passou', () => {
    const goals = { ...SEM_META, calls: 10 };
    const lider = duelista('Lider', goals, { ...SEM_META, calls: 5 });
    const atras = duelista('Atras', goals, { ...SEM_META, calls: 2 });
    const passou = duelista('Passou', goals, { ...SEM_META, calls: 7 });
    expect(situacaoDoDuelo(lider, atras)).toBe('atras');
    expect(situacaoDoDuelo(lider, passou)).toBe('a_frente');
  });
});
