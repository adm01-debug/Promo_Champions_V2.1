import { describe, expect, it } from 'vitest';
import { derivarIntents, formatarInstante } from './intentHelpers';

describe('derivarIntents — intents a partir do banco, sem instante inventado', () => {
  it('sem fonte nenhuma devolve lista vazia', () => {
    expect(derivarIntents({})).toEqual([]);
    expect(derivarIntents({ objections: [], momentos: [], mencoes: [] })).toEqual([]);
  });

  it('objecao entra sem instante, porque objections_summary nao tem timestamp', () => {
    const [i] = derivarIntents({
      objections: [{ text: 'Está caro', category: 'preço' }],
    });
    expect(i).toMatchObject({
      type: 'objection',
      label: 'Objeção — preço',
      timestamp_sec: null,
      excerpt: 'Está caro',
    });
    expect(i?.confidence).toBeUndefined();
  });

  it('categoria diferente de preço vira followup', () => {
    const [i] = derivarIntents({
      objections: [{ text: 'Preciso falar com o diretor', category: 'autoridade' }],
    });
    expect(i?.type).toBe('followup');
  });

  it('momento critico usa o timestamp_sec real e o quote do banco', () => {
    const [i] = derivarIntents({
      momentos: [
        {
          id: 'm1',
          moment_type: 'buying_signal',
          severity: 'high',
          timestamp_sec: 245,
          quote: 'Quando conseguimos começar?',
          context: null,
        },
      ],
    });
    expect(i).toMatchObject({
      type: 'buying_signal',
      label: 'Sinal de compra',
      timestamp_sec: 245,
      excerpt: 'Quando conseguimos começar?',
    });
  });

  it('momento sem quote cai para o context, e sem os dois e descartado', () => {
    const base = {
      id: 'm',
      moment_type: 'risk',
      severity: 'low',
      timestamp_sec: 10,
      quote: null,
    };
    expect(
      derivarIntents({ momentos: [{ ...base, context: 'cliente hesitou' }] })
    ).toHaveLength(1);
    expect(derivarIntents({ momentos: [{ ...base, context: '   ' }] })).toEqual([]);
  });

  it('mencao a concorrente usa o nome e o trecho reais', () => {
    const [i] = derivarIntents({
      mencoes: [
        {
          id: 'c1',
          competitor_name: 'Concorrente X',
          timestamp_sec: 88,
          context_snippet: 'hoje usamos o Concorrente X',
        },
      ],
    });
    expect(i).toMatchObject({
      type: 'comparison',
      label: 'Menção a Concorrente X',
      timestamp_sec: 88,
      excerpt: 'hoje usamos o Concorrente X',
    });
  });

  it('nao existe mais o intent fabricado de concorrente', () => {
    const intents = derivarIntents({
      objections: [{ text: 'qualquer', category: 'outro' }],
      momentos: [],
      mencoes: [],
    });
    expect(
      intents.some(i => i.excerpt.includes('mencionou o concorrente principal'))
    ).toBe(false);
    expect(intents.some(i => i.timestamp_sec === 300)).toBe(false);
  });

  it('ordena por instante e joga o que nao tem instante para o fim', () => {
    const intents = derivarIntents({
      objections: [{ text: 'sem hora', category: 'outro' }],
      momentos: [
        {
          id: 'a',
          moment_type: 'risk',
          severity: 'low',
          timestamp_sec: 300,
          quote: 'tarde',
        },
        {
          id: 'b',
          moment_type: 'risk',
          severity: 'low',
          timestamp_sec: 30,
          quote: 'cedo',
        },
      ].map(m => ({ ...m, context: null })),
    });
    expect(intents.map(i => i.timestamp_sec)).toEqual([30, 300, null]);
  });
});

describe('formatarInstante', () => {
  it('formata mm:ss', () => {
    expect(formatarInstante(0)).toBe('0:00');
    expect(formatarInstante(65)).toBe('1:05');
    expect(formatarInstante(245)).toBe('4:05');
  });

  it('devolve travessao quando nao ha instante', () => {
    expect(formatarInstante(null)).toBe('—');
    expect(formatarInstante(-1)).toBe('—');
    expect(formatarInstante(Number.NaN)).toBe('—');
  });
});
