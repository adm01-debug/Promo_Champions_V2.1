import { describe, expect, it } from 'vitest';
import {
  confiancaEmPorcentagem,
  lerInsight,
  rotuloDoTipoDeInsight,
} from './insightsDeIA';

describe('lerInsight', () => {
  it('texto puro', () => {
    expect(lerInsight('Cliente pediu desconto')).toEqual({
      titulo: null,
      texto: 'Cliente pediu desconto',
      detalhes: [],
    });
  });

  it('objeto com resumo e demais campos como detalhes', () => {
    const r = lerInsight({
      title: 'Risco',
      summary: 'Sem resposta',
      dias: 12,
      tags: ['a', 'b'],
    });
    expect(r.titulo).toBe('Risco');
    expect(r.texto).toBe('Sem resposta');
    expect(r.detalhes).toEqual([
      { chave: 'dias', valor: '12' },
      { chave: 'tags', valor: 'a, b' },
    ]);
  });

  it('formatos inesperados não quebram', () => {
    expect(lerInsight(null).texto).toBe('—');
    expect(lerInsight([1, 2]).texto).toBe('1, 2');
    expect(lerInsight({ x: { y: 1 } }).detalhes).toEqual([
      { chave: 'x', valor: '{"y":1}' },
    ]);
  });
});

describe('confiancaEmPorcentagem', () => {
  it('aceita 0-1 e 0-100', () => {
    expect(confiancaEmPorcentagem(0.82)).toBe(82);
    expect(confiancaEmPorcentagem(75)).toBe(75);
    expect(confiancaEmPorcentagem(null)).toBeNull();
    expect(confiancaEmPorcentagem(250)).toBe(100);
  });
});

describe('rotuloDoTipoDeInsight', () => {
  it('humaniza o identificador', () => {
    expect(rotuloDoTipoDeInsight('next_best_action')).toBe('Next best action');
  });
});
