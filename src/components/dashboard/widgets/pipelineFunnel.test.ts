import { describe, expect, it } from 'vitest';

import { etapasDoFunil, mensagemDeErro, type VendaDoFunil } from './pipelineFunnel';

const venda = (status: string | null, amount: number | null = 1000): VendaDoFunil => ({
  status,
  amount,
});

describe('etapasDoFunil', () => {
  it('devolve as etapas na ordem do funil, nao por volume', () => {
    const etapas = etapasDoFunil([
      venda('negotiation'),
      venda('lead'),
      venda('lead'),
      venda('lead'),
      venda('proposal'),
      venda('proposal'),
      venda('qualified'),
    ]);
    expect(etapas.map(e => e.etapa)).toEqual([
      'lead',
      'qualified',
      'proposal',
      'negotiation',
    ]);
  });

  it('soma quantidade e valor por etapa', () => {
    const etapas = etapasDoFunil([
      venda('proposal', 2500),
      venda('proposal', 1500),
      venda('lead', 300),
    ]);
    expect(etapas).toEqual([
      { etapa: 'lead', count: 1, value: 300 },
      { etapa: 'proposal', count: 2, value: 4000 },
    ]);
  });

  it('status nulo entra como pending em vez de virar etapa vazia', () => {
    expect(etapasDoFunil([venda(null, 500)])).toEqual([
      { etapa: 'pending', count: 1, value: 500 },
    ]);
  });

  it('amount nulo ou invalido conta como zero sem virar NaN', () => {
    const etapas = etapasDoFunil([venda('lead', null), venda('lead', Number.NaN)]);
    expect(etapas[0]?.value).toBe(0);
    expect(etapas[0]?.count).toBe(2);
  });

  it('etapa desconhecida vai para o fim em vez de desaparecer', () => {
    const etapas = etapasDoFunil([venda('status_novo'), venda('lead')]);
    expect(etapas.map(e => e.etapa)).toEqual(['lead', 'status_novo']);
  });

  it('lista vazia devolve lista vazia', () => {
    expect(etapasDoFunil([])).toEqual([]);
  });

  // Trava a volta do defeito: a ordenacao anterior era por contagem, entao
  // 'negotiation' com 3 negocios subia acima de 'lead' com 1.
  it('nao coloca negotiation antes de lead so porque tem mais negocios', () => {
    const etapas = etapasDoFunil([
      venda('negotiation'),
      venda('negotiation'),
      venda('negotiation'),
      venda('lead'),
    ]);
    expect(etapas[0]?.etapa).toBe('lead');
  });
});

describe('mensagemDeErro', () => {
  it('usa a mensagem do erro quando existe', () => {
    expect(mensagemDeErro({ message: 'permission denied for table sales' })).toBe(
      'permission denied for table sales'
    );
  });

  it('cai no texto padrao com erro sem mensagem', () => {
    expect(mensagemDeErro({})).toBe('Erro ao carregar o funil de pipeline.');
    expect(mensagemDeErro(null)).toBe('Erro ao carregar o funil de pipeline.');
    expect(mensagemDeErro({ message: '   ' })).toBe(
      'Erro ao carregar o funil de pipeline.'
    );
  });
});
