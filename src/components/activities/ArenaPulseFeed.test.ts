import { describe, expect, it } from 'vitest';

import { derivarEventosDoPulso } from './ArenaPulseFeed';
import type { ActivityGoalProgress } from '@/hooks/activities/useActivityGoals';

type VendedorParcial = {
  salesperson_id?: string;
  salesperson_name?: string;
  hasGoals?: boolean;
  current?: Partial<ActivityGoalProgress['current']>;
  progress?: Partial<ActivityGoalProgress['progress']>;
};

function vendedor(over: VendedorParcial = {}): ActivityGoalProgress {
  return {
    salesperson_id: over.salesperson_id ?? 'v1',
    salesperson_name: over.salesperson_name ?? 'Ana',
    avatar_url: null,
    role: 'sdr',
    goals: { calls: 30, emails: 10, meetings: 2, linkedin: 5, whatsapp: 5 },
    current: {
      calls: 0,
      emails: 0,
      meetings: 0,
      linkedin: 0,
      whatsapp: 0,
      ...over.current,
    },
    progress: {
      calls: 0,
      emails: 0,
      meetings: 0,
      linkedin: 0,
      whatsapp: 0,
      overall: 0,
      ...over.progress,
    },
    hasGoals: over.hasGoals ?? true,
  };
}

describe('derivarEventosDoPulso', () => {
  it('marca vitória quando o progresso fecha 100%', () => {
    const eventos = derivarEventosDoPulso([vendedor({ progress: { overall: 100 } })]);
    expect(eventos.map(e => e.type)).toContain('victory');
  });

  it('marca marco em 80% e não marca vitória', () => {
    const eventos = derivarEventosDoPulso([vendedor({ progress: { overall: 85 } })]);
    expect(eventos.map(e => e.type)).toContain('milestone');
    expect(eventos.map(e => e.type)).not.toContain('victory');
  });

  it('usa o número real de conexões na mensagem da sequência', () => {
    const eventos = derivarEventosDoPulso([vendedor({ current: { calls: 27 } })]);
    const streak = eventos.find(e => e.type === 'streak');
    expect(streak?.message).toBe('Hot Streak: 27 Conexões!');
  });

  it('só sugere aquecer motores para quem tem meta definida', () => {
    const comMeta = derivarEventosDoPulso([vendedor({ hasGoals: true })]);
    const semMeta = derivarEventosDoPulso([vendedor({ hasGoals: false })]);
    expect(comMeta.map(e => e.type)).toContain('stealth');
    expect(semMeta.map(e => e.type)).not.toContain('stealth');
  });

  it('não inventa horário nem evento social', () => {
    const eventos = derivarEventosDoPulso([
      vendedor({ salesperson_id: 'a', progress: { overall: 100 } }),
      vendedor({ salesperson_id: 'b', progress: { overall: 90 } }),
      vendedor({ salesperson_id: 'c', progress: { overall: 60 } }),
    ]);
    expect(eventos.length).toBeGreaterThan(0);
    for (const evento of eventos) {
      expect(Object.keys(evento)).not.toContain('time');
      expect(evento.type).not.toBe('social');
      expect(JSON.stringify(evento)).not.toMatch(/reações da equipe/);
    }
  });

  it('ordena vitória antes de marco e limita a oito destaques', () => {
    const muitos = Array.from({ length: 12 }, (_, i) =>
      vendedor({
        salesperson_id: `v${i}`,
        progress: { overall: i === 11 ? 100 : 85 },
      })
    );
    const eventos = derivarEventosDoPulso(muitos);
    expect(eventos).toHaveLength(8);
    expect(eventos[0]?.type).toBe('victory');
  });

  it('devolve lista vazia sem vendedores', () => {
    expect(derivarEventosDoPulso([])).toEqual([]);
  });
});
