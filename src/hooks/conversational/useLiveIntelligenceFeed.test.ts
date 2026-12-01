import { describe, expect, it } from 'vitest';
import { montarFeed } from './useLiveIntelligenceFeed';

const AGORA = '2026-12-01T20:00:00.000Z';
const ANTES = '2026-11-30T20:00:00.000Z';

function insight(over: Partial<Parameters<typeof montarFeed>[0][number]> = {}) {
  return {
    id: 'i1',
    recording_id: 'r1',
    created_at: AGORA,
    objections: null,
    coaching_tips: null,
    key_moments: null,
    sentiment_label: null,
    sentiment_score: null,
    ...over,
  };
}

describe('montarFeed — feed de inteligencia a partir do banco', () => {
  it('nao inventa nada: sem linha no banco, feed vazio', () => {
    expect(montarFeed([], [])).toEqual([]);
    expect(montarFeed([insight()], [])).toEqual([]);
  });

  it('transforma objecao, dica de coaching e momento-chave em cartoes', () => {
    const feed = montarFeed(
      [
        insight({
          objections: ['Preço acima do orçamento'],
          coaching_tips: ['Explore parcelamento'],
          key_moments: [{ timestamp_sec: 125, label: 'Cliente pediu proposta' }],
        }),
      ],
      []
    );

    expect(feed.map(f => f.type)).toEqual(['objection', 'battlecard', 'sentiment']);
    expect(feed[0]?.description).toBe('Preço acima do orçamento');
    expect(feed[2]?.title).toBe('Momento-chave em 2:05');
  });

  it('aceita objecao como objeto {text} e descarta item vazio', () => {
    const feed = montarFeed(
      [insight({ objections: [{ text: 'Sem autoridade' }, { text: '  ' }, 42, null] })],
      []
    );
    expect(feed).toHaveLength(1);
    expect(feed[0]?.description).toBe('Sem autoridade');
  });

  it('mencao a concorrente entra como prioridade alta e vem primeiro', () => {
    const feed = montarFeed(
      [insight({ key_moments: [{ timestamp_sec: 10, label: 'Abertura' }] })],
      [
        {
          id: 'm1',
          recording_id: 'r1',
          created_at: ANTES,
          competitor_name: 'Concorrente X',
          context_snippet: 'disse que usa o Concorrente X hoje',
        },
      ]
    );

    expect(feed[0]).toMatchObject({
      type: 'competitor',
      priority: 'high',
      title: 'Concorrente citado: Concorrente X',
      description: 'disse que usa o Concorrente X hoje',
    });
  });

  it('sentimento abaixo do limite vira alerta de prioridade alta', () => {
    const [cartao] = montarFeed(
      [insight({ sentiment_label: 'negativo', sentiment_score: -0.62 })],
      []
    );
    expect(cartao).toMatchObject({ type: 'sentiment', priority: 'high' });
    expect(cartao?.description).toContain('-0.62');
    expect(cartao?.description).toContain('limite de alerta');
  });

  it('sentimento saudavel fica em prioridade baixa', () => {
    const [cartao] = montarFeed(
      [insight({ sentiment_label: 'positivo', sentiment_score: 0.4 })],
      []
    );
    expect(cartao?.priority).toBe('low');
    expect(cartao?.description).not.toContain('limite de alerta');
  });

  it('ordena por prioridade e, dentro dela, do mais recente para o mais antigo', () => {
    const feed = montarFeed(
      [
        insight({ id: 'velho', created_at: ANTES, objections: ['Objecao velha'] }),
        insight({ id: 'novo', created_at: AGORA, objections: ['Objecao nova'] }),
        insight({ id: 'crit', sentiment_label: 'negativo', sentiment_score: -0.9 }),
      ],
      []
    );

    expect(feed[0]?.priority).toBe('high');
    const objecoes = feed.filter(f => f.type === 'objection');
    expect(objecoes.map(o => o.description)).toEqual(['Objecao nova', 'Objecao velha']);
  });

  it('limita o feed a 12 cartoes', () => {
    const muitas = Array.from({ length: 30 }, (_, i) => `Objecao ${i}`);
    expect(montarFeed([insight({ objections: muitas })], [])).toHaveLength(12);
  });

  it('usa o texto padrao quando a mencao nao tem trecho de contexto', () => {
    const [cartao] = montarFeed(
      [],
      [
        {
          id: 'm2',
          recording_id: 'r1',
          created_at: AGORA,
          competitor_name: 'Y',
          context_snippet: null,
        },
      ]
    );
    expect(cartao?.description).toContain('Abra o battlecard');
  });
});
