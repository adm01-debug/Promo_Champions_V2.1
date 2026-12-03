import { describe, it, expect } from 'vitest';
import {
  chaveDoCliente,
  mediaDeScore,
  resumoMensal,
  taxaDeRecompra,
  type VendaDoResumo,
} from './resumoFinanceiro';

const venda = (v: Partial<VendaDoResumo>): VendaDoResumo => ({
  client_id: null,
  client_name: null,
  amount: 0,
  data: '2026-11-15T12:00:00.000Z',
  ai_prediction_score: null,
  ...v,
});

describe('chaveDoCliente', () => {
  it('prefere o id', () => {
    expect(chaveDoCliente(venda({ client_id: 'abc', client_name: 'Fulano' }))).toBe(
      'abc'
    );
  });

  it('cai para o nome normalizado quando nao ha id', () => {
    expect(chaveDoCliente(venda({ client_name: '  Fulano LTDA ' }))).toBe(
      'nome:fulano ltda'
    );
  });

  it('devolve null sem id e sem nome', () => {
    expect(chaveDoCliente(venda({ client_name: '   ' }))).toBeNull();
  });
});

describe('mediaDeScore', () => {
  it('devolve null quando nenhuma venda tem score', () => {
    expect(mediaDeScore([venda({}), venda({})])).toBeNull();
  });

  it('ignora venda sem score e arredonda a uma casa', () => {
    const saida = mediaDeScore([
      venda({ ai_prediction_score: 80 }),
      venda({ ai_prediction_score: 85 }),
      venda({ ai_prediction_score: null }),
    ]);
    expect(saida).toBe(82.5);
  });
});

describe('taxaDeRecompra', () => {
  it('conta recorrentes por cliente', () => {
    const saida = taxaDeRecompra([
      venda({ client_id: 'a' }),
      venda({ client_id: 'a' }),
      venda({ client_id: 'b' }),
    ]);
    expect(saida).toEqual({ compradores: 2, recorrentes: 1, percentual: 50 });
  });

  it('percentual null sem comprador identificavel', () => {
    expect(taxaDeRecompra([venda({})])).toEqual({
      compradores: 0,
      recorrentes: 0,
      percentual: null,
    });
  });
});

describe('resumoMensal', () => {
  const agora = new Date('2026-12-02T10:00:00.000Z').getTime();

  it('agrupa por mes com acumulado, do mais antigo para o mais novo', () => {
    const saida = resumoMensal(
      [
        venda({ amount: 1000, data: '2026-11-10T00:00:00.000Z' }),
        venda({ amount: 500, data: '2026-11-20T00:00:00.000Z' }),
        venda({ amount: 2000, data: '2026-12-01T00:00:00.000Z' }),
      ],
      6,
      agora
    );
    expect(saida).toEqual([
      { month: 'Nov/26', gastado: 1500, ltv: 1500 },
      { month: 'Dez/26', gastado: 2000, ltv: 3500 },
    ]);
  });

  it('descarta venda fora da janela e data invalida', () => {
    const saida = resumoMensal(
      [
        venda({ amount: 900, data: '2025-01-05T00:00:00.000Z' }),
        venda({ amount: 900, data: 'nao-e-data' }),
        venda({ amount: 300, data: '2026-12-01T00:00:00.000Z' }),
      ],
      6,
      agora
    );
    expect(saida).toEqual([{ month: 'Dez/26', gastado: 300, ltv: 300 }]);
  });

  it('mes sem venda nao aparece como zero', () => {
    const saida = resumoMensal(
      [
        venda({ amount: 100, data: '2026-08-15T00:00:00.000Z' }),
        venda({ amount: 100, data: '2026-12-01T00:00:00.000Z' }),
      ],
      6,
      agora
    );
    expect(saida.map(m => m.month)).toEqual(['Ago/26', 'Dez/26']);
  });
});
