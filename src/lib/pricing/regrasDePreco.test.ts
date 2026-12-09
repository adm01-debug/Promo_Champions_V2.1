import { describe, expect, it } from 'vitest';
import {
  avaliarDescontoDoOrcamento,
  calcularMargemPct,
  escolherEscalonamento,
  escolherProtecao,
  precoPisoPorMargem,
  type RegraEscalonamento,
  type RegraProtecaoMargem,
} from './regrasDePreco';

const degrau = (
  id: string,
  quantidadeMinima: number,
  descontoPct: number,
  produtoId: string | null = null
): RegraEscalonamento => ({
  id,
  nome: id,
  produtoId,
  quantidadeMinima,
  descontoPct,
});

const protecao = (
  id: string,
  margemMinimaPct: number,
  autoAplicar = false,
  produtoId: string | null = null
): RegraProtecaoMargem => ({ id, produtoId, margemMinimaPct, autoAplicar });

describe('escolherEscalonamento', () => {
  const regras = [
    degrau('g100', 100, 5),
    degrau('g500', 500, 10),
    degrau('p300', 300, 8, 'P1'),
  ];

  it('sem quantidade suficiente, nenhuma regra', () => {
    expect(escolherEscalonamento(regras, 'P2', 99)).toBeNull();
  });

  it('pega o maior degrau global atingido', () => {
    expect(escolherEscalonamento(regras, 'P2', 600)?.id).toBe('g500');
    expect(escolherEscalonamento(regras, null, 100)?.id).toBe('g100');
  });

  it('regra do produto ganha da global quando elegível', () => {
    expect(escolherEscalonamento(regras, 'P1', 300)?.id).toBe('p300');
    // abaixo do degrau do produto, cai na global
    expect(escolherEscalonamento(regras, 'P1', 150)?.id).toBe('g100');
  });

  it('ignora regra sem desconto ou sem quantidade mínima válida', () => {
    expect(
      escolherEscalonamento([degrau('z', 10, 0), degrau('y', 0, 5)], null, 50)
    ).toBeNull();
  });
});

describe('escolherProtecao', () => {
  it('específica do produto vence a global; entre específicas, a mais exigente', () => {
    const regras = [
      protecao('g', 10),
      protecao('a', 20, false, 'P1'),
      protecao('b', 25, true, 'P1'),
    ];
    expect(escolherProtecao(regras, 'P1')?.id).toBe('b');
    expect(escolherProtecao(regras, 'P9')?.id).toBe('g');
    expect(escolherProtecao([], 'P1')).toBeNull();
  });
});

describe('margem e piso', () => {
  it('calcula margem sobre o preço', () => {
    expect(calcularMargemPct(100, 80)).toBe(20);
    expect(calcularMargemPct(0, 10)).toBeNull();
  });

  it('piso = custo / (1 - margem)', () => {
    expect(precoPisoPorMargem(80, 20)).toBe(100);
    expect(precoPisoPorMargem(80, 100)).toBeNull();
  });
});

describe('avaliarDescontoDoOrcamento', () => {
  const linhas = [
    { produtoId: 'P1', quantidade: 200, precoUnitario: 10, custoUnitario: 6 },
  ];

  it('aplica o escalonamento por quantidade', () => {
    const r = avaliarDescontoDoOrcamento({
      linhas,
      regrasEscalonamento: [degrau('g100', 100, 5)],
      regrasProtecao: [],
      descontoManual: 0,
    });
    expect(r.subtotal).toBe(2000);
    expect(r.descontoEscalonadoTotal).toBe(100);
    expect(r.total).toBe(1900);
    expect(r.linhas[0]!.descontoEscalonadoPct).toBe(5);
    expect(r.alertas).toHaveLength(0);
  });

  it('soma desconto manual ao escalonado, rateado entre linhas', () => {
    const r = avaliarDescontoDoOrcamento({
      linhas: [
        { produtoId: null, quantidade: 10, precoUnitario: 100 },
        { produtoId: null, quantidade: 10, precoUnitario: 300 },
      ],
      regrasEscalonamento: [],
      regrasProtecao: [],
      descontoManual: 400,
    });
    expect(r.linhas[0]!.descontoManual).toBe(100);
    expect(r.linhas[1]!.descontoManual).toBe(300);
    expect(r.total).toBe(3600);
  });

  it('sem auto_apply só alerta quando a margem fica abaixo do mínimo', () => {
    const r = avaliarDescontoDoOrcamento({
      linhas,
      regrasEscalonamento: [],
      regrasProtecao: [protecao('m', 40)],
      descontoManual: 600, // 2000 - 600 = 1400; custo 1200 → margem 14,29%
    });
    expect(r.descontoManualAplicado).toBe(600);
    expect(r.alertas).toEqual([
      expect.objectContaining({
        tipo: 'abaixo_da_margem',
        corrigidoAutomaticamente: false,
        margemMinimaPct: 40,
      }),
    ]);
  });

  it('com auto_apply corta o desconto no teto da margem mínima', () => {
    const r = avaliarDescontoDoOrcamento({
      linhas,
      regrasEscalonamento: [],
      regrasProtecao: [protecao('m', 40, true)],
      descontoManual: 600,
    });
    // piso = 6 / 0,6 = 10 por unidade → 2000 total; a linha já está no limite? custo 6 → piso 10 = preço → teto 0
    expect(r.descontoManualAplicado).toBe(0);
    expect(r.descontoCortado).toBe(true);
    expect(r.alertas[0]!.corrigidoAutomaticamente).toBe(true);
  });

  it('auto_apply deixa passar o desconto que cabe na margem', () => {
    const r = avaliarDescontoDoOrcamento({
      linhas,
      regrasEscalonamento: [],
      regrasProtecao: [protecao('m', 20, true)],
      descontoManual: 300,
    });
    // piso = 6 / 0,8 = 7,5 → teto = 2000 - 1500 = 500
    expect(r.descontoManualAplicado).toBe(300);
    expect(r.descontoCortado).toBe(false);
    expect(r.linhas[0]!.margemPct).toBe(29.41);
    expect(r.alertas).toHaveLength(0);
  });

  it('auto_apply limita escalonamento + manual juntos ao teto', () => {
    const r = avaliarDescontoDoOrcamento({
      linhas,
      regrasEscalonamento: [degrau('g', 100, 10)], // 200
      regrasProtecao: [protecao('m', 20, true)], // teto 500
      descontoManual: 900,
    });
    expect(r.descontoEscalonadoTotal).toBe(200);
    expect(r.descontoManualAplicado).toBe(300);
    expect(r.descontoTotal).toBe(500);
    expect(r.total).toBe(1500);
    expect(r.descontoCortado).toBe(true);
  });

  it('sem custo conhecido, a regra de margem vira alerta "sem_custo"', () => {
    const r = avaliarDescontoDoOrcamento({
      linhas: [{ produtoId: 'P1', quantidade: 10, precoUnitario: 50 }],
      regrasEscalonamento: [],
      regrasProtecao: [protecao('m', 20, true)],
      descontoManual: 50,
    });
    expect(r.alertas).toEqual([expect.objectContaining({ tipo: 'sem_custo' })]);
    expect(r.descontoManualAplicado).toBe(50);
  });

  it('desconto manual nunca passa do valor da proposta e entradas inválidas viram zero', () => {
    const r = avaliarDescontoDoOrcamento({
      linhas: [{ produtoId: null, quantidade: 1, precoUnitario: 100 }],
      regrasEscalonamento: [],
      regrasProtecao: [],
      descontoManual: 500,
    });
    expect(r.descontoManualAplicado).toBe(100);
    expect(r.total).toBe(0);

    const vazio = avaliarDescontoDoOrcamento({
      linhas: [],
      regrasEscalonamento: [],
      regrasProtecao: [],
      descontoManual: Number.NaN,
    });
    expect(vazio.total).toBe(0);
    expect(vazio.descontoTotal).toBe(0);
  });
});
