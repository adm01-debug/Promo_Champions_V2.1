import { describe, it, expect } from 'vitest';
import {
  comparativoDeEstagios,
  gargalo,
  mediaDoPipeline,
  type EstagioMedido,
} from './cicloDeVendas';

const e = (stage: string, avgDays: number, deals = 10): EstagioMedido => ({
  stage,
  avgDays,
  deals,
});

describe('mediaDoPipeline', () => {
  it('devolve null sem estagio medido', () => {
    expect(mediaDoPipeline([])).toBeNull();
    expect(mediaDoPipeline([e('Proposal', 0)])).toBeNull();
  });

  it('ignora estagio com zero dia e arredonda a uma casa', () => {
    expect(mediaDoPipeline([e('A', 2), e('B', 5), e('C', 0)])).toBe(3.5);
  });
});

describe('comparativoDeEstagios', () => {
  it('classifica acima, abaixo e na media com faixa de ruido de 15%', () => {
    const saida = comparativoDeEstagios([e('Lento', 20), e('Medio', 10), e('Rapido', 3)]);
    // media = 11
    expect(saida.map(s => [s.stage, s.desvio, s.situacao])).toEqual([
      ['Lento', 82, 'acima'],
      ['Medio', -9, 'na_media'],
      ['Rapido', -73, 'abaixo'],
    ]);
  });

  it('lista vazia quando nao ha nada medido', () => {
    expect(comparativoDeEstagios([])).toEqual([]);
  });
});

describe('gargalo', () => {
  it('null com menos de dois estagios (a media seria o proprio estagio)', () => {
    expect(gargalo([])).toBeNull();
    expect(gargalo([e('Proposal', 30)])).toBeNull();
  });

  it('null quando o mais lento esta dentro do ruido', () => {
    expect(gargalo([e('A', 10), e('B', 11)])).toBeNull();
  });

  it('aponta o estagio mais lento, nao um nome fixo', () => {
    expect(
      gargalo([e('Proposta', 25, 7), e('Negociacao', 5), e('Qualificacao', 4)])
    ).toEqual({ stage: 'Proposta', avgDays: 25, deals: 7, acimaDaMedia: 121 });
  });

  it('o gargalo pode ser qualquer estagio, inclusive o primeiro do funil', () => {
    expect(gargalo([e('Lead', 40), e('Proposta', 4), e('Negociacao', 5)])?.stage).toBe(
      'Lead'
    );
  });
});
