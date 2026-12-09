import { describe, expect, it } from 'vitest';
import {
  formatarProbabilidadeDaEtapa,
  planejarMovimentoEmMassa,
  rpcInexistente,
  transicaoValida,
} from './moverEmMassa';

const transicoes = [
  { status_origem: 'lead', status_destino: 'qualified' },
  { status_origem: 'qualified', status_destino: 'proposal' },
  { status_origem: 'proposal', status_destino: 'negotiation' },
  { status_origem: 'proposal', status_destino: 'lost' },
];

describe('transicaoValida', () => {
  it('permite mesma etapa, origem nula e origem fora do vocabulário', () => {
    expect(transicaoValida('lead', 'lead', transicoes)).toBe(true);
    expect(transicaoValida(null, 'proposal', transicoes)).toBe(true);
    expect(transicaoValida('legado', 'proposal', transicoes)).toBe(true);
  });

  it('só permite destino cadastrado para origem conhecida', () => {
    expect(transicaoValida('lead', 'qualified', transicoes)).toBe(true);
    expect(transicaoValida('lead', 'negotiation', transicoes)).toBe(false);
  });
});

describe('planejarMovimentoEmMassa', () => {
  it('separa permitidas, bloqueadas e não encontradas sem duplicar ids', () => {
    const plano = planejarMovimentoEmMassa(
      [
        { id: 'a', status: 'proposal' },
        { id: 'b', status: 'lead' },
      ],
      ['a', 'b', 'a', 'c'],
      'negotiation',
      transicoes
    );
    expect(plano.permitidas).toEqual(['a']);
    expect(plano.bloqueadas.map(b => b.sale_id)).toEqual(['b', 'c']);
    expect(plano.bloqueadas[0]!.motivo).toContain('lead → negotiation');
  });
});

describe('rpcInexistente', () => {
  it('reconhece função ausente pelo código ou pela mensagem', () => {
    expect(rpcInexistente({ code: 'PGRST202' })).toBe(true);
    expect(rpcInexistente({ code: '42883' })).toBe(true);
    expect(rpcInexistente({ message: 'Could not find the function public.x' })).toBe(
      true
    );
    expect(rpcInexistente({ code: '42501', message: 'not_authorized' })).toBe(false);
    expect(rpcInexistente(null)).toBe(false);
  });
});

describe('formatarProbabilidadeDaEtapa', () => {
  it('converte fração em porcentagem e trata ausência', () => {
    expect(formatarProbabilidadeDaEtapa(0.75)).toBe('75%');
    expect(formatarProbabilidadeDaEtapa(0)).toBe('0%');
    expect(formatarProbabilidadeDaEtapa(null)).toBeNull();
    expect(formatarProbabilidadeDaEtapa(undefined)).toBeNull();
  });
});
