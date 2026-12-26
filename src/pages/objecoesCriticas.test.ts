import { describe, it, expect } from 'vitest';
import {
  concorrenteMaisCitado,
  motivosDePerda,
  usoDaBiblioteca,
  type VendaPerdida,
} from './objecoesCriticas';

const AGORA = new Date('2026-12-02T12:00:00.000Z').getTime();
const DIA = 24 * 60 * 60 * 1000;
const haDias = (n: number) => new Date(AGORA - n * DIA).toISOString();

const perda = (over: Partial<VendaPerdida> = {}): VendaPerdida => ({
  loss_reason: null,
  competitor_name: null,
  data: haDias(5),
  ...over,
});

describe('motivosDePerda', () => {
  it('lista vazia sem perda no periodo', () => {
    expect(motivosDePerda([], AGORA)).toEqual([]);
  });

  it('ignora perda sem motivo registrado', () => {
    expect(motivosDePerda([perda(), perda({ loss_reason: '   ' })], AGORA)).toEqual([]);
  });

  it('ordena por frequencia e calcula a fatia', () => {
    const saida = motivosDePerda(
      [
        perda({ loss_reason: 'Preço' }),
        perda({ loss_reason: 'Preço' }),
        perda({ loss_reason: 'Preço' }),
        perda({ loss_reason: 'Prazo' }),
      ],
      AGORA
    );
    expect(saida).toEqual([
      { motivo: 'Valor', perdas: 3, percentual: 75 },
      { motivo: 'Prazo', perdas: 1, percentual: 25 },
    ]);
  });

  it('conta o motivo antigo no motivo novo do dono, sem perder o texto desconhecido', () => {
    const saida = motivosDePerda(
      [
        perda({ loss_reason: 'Valor' }),
        perda({ loss_reason: 'Preço' }),
        perda({ loss_reason: 'Sem orçamento' }),
        perda({ loss_reason: 'Prazo de entrega' }),
        perda({ loss_reason: 'Sem resposta do cliente' }),
        perda({ loss_reason: 'Desistiu da compra' }),
        perda({ loss_reason: 'Atendimento' }),
        perda({ loss_reason: 'Outro' }),
      ],
      AGORA
    );
    expect(saida).toEqual([
      { motivo: 'Valor', perdas: 3, percentual: 38 },
      { motivo: 'Atendimento', perdas: 1, percentual: 13 },
      { motivo: 'Desistiu da compra', perdas: 1, percentual: 13 },
      { motivo: 'Outro', perdas: 1, percentual: 13 },
      { motivo: 'Prazo', perdas: 1, percentual: 13 },
      { motivo: 'Sem resposta', perdas: 1, percentual: 13 },
    ]);
  });

  it('descarta perda fora da janela', () => {
    const saida = motivosDePerda(
      [
        perda({ loss_reason: 'Preço', data: haDias(90) }),
        perda({ loss_reason: 'Prazo' }),
      ],
      AGORA
    );
    expect(saida).toEqual([{ motivo: 'Prazo', perdas: 1, percentual: 100 }]);
  });

  it('percentual nao depende de perda sem motivo', () => {
    const saida = motivosDePerda(
      [perda({ loss_reason: 'Preço' }), perda({ loss_reason: null })],
      AGORA
    );
    expect(saida[0]?.percentual).toBe(100);
  });
});

describe('concorrenteMaisCitado', () => {
  it('null sem concorrente citado', () => {
    expect(concorrenteMaisCitado([perda()], AGORA)).toBeNull();
  });

  it('elege o mais citado e mede a variacao contra o periodo anterior', () => {
    const saida = concorrenteMaisCitado(
      [
        perda({ competitor_name: 'Alfa' }),
        perda({ competitor_name: 'Alfa' }),
        perda({ competitor_name: 'Alfa', data: haDias(40) }),
        perda({ competitor_name: 'Beta' }),
      ],
      AGORA
    );
    expect(saida).toEqual({ concorrente: 'Alfa', mencoes: 2, variacao: 100 });
  });

  it('variacao null quando nao houve mencao no periodo anterior', () => {
    expect(concorrenteMaisCitado([perda({ competitor_name: 'Alfa' })], AGORA)).toEqual({
      concorrente: 'Alfa',
      mencoes: 1,
      variacao: null,
    });
  });

  it('queda vira variacao negativa', () => {
    const saida = concorrenteMaisCitado(
      [
        perda({ competitor_name: 'Alfa' }),
        perda({ competitor_name: 'Alfa', data: haDias(40) }),
        perda({ competitor_name: 'Alfa', data: haDias(45) }),
      ],
      AGORA
    );
    expect(saida?.variacao).toBe(-50);
  });
});

describe('usoDaBiblioteca', () => {
  it('biblioteca vazia nao inventa nota nem campeao', () => {
    expect(usoDaBiblioteca([])).toEqual({
      itens: 0,
      usos: 0,
      efetividadeMedia: null,
      maisUsado: null,
    });
  });

  it('soma usos, media so dos que tem nota, e elege o mais usado', () => {
    expect(
      usoDaBiblioteca([
        { objection: 'Caro', usage_count: 10, effectiveness_score: 8 },
        { objection: 'Prazo', usage_count: 3, effectiveness_score: null },
        { objection: 'Sem uso', usage_count: 0, effectiveness_score: 6 },
      ])
    ).toEqual({
      itens: 3,
      usos: 13,
      efetividadeMedia: 7,
      maisUsado: { objection: 'Caro', usos: 10 },
    });
  });

  it('item nunca usado nao vira campeao', () => {
    expect(
      usoDaBiblioteca([{ objection: 'Nunca', usage_count: 0, effectiveness_score: 9 }])
        .maisUsado
    ).toBeNull();
  });
});
