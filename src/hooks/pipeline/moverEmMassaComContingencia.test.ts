import { beforeEach, describe, expect, it, vi } from 'vitest';
import { chamadasDe, limparFake, operacao, responder } from '@/test/g3SupabaseFake';

vi.mock('@/integrations/supabase/client', async () => {
  const { fakeSupabase } = await import('@/test/g3SupabaseFake');
  return { supabase: fakeSupabase };
});

import { moverEmMassaComContingencia } from './moverEmMassaComContingencia';

const transicoes = [
  { status_origem: 'lead', status_destino: 'qualified' },
  { status_origem: 'qualified', status_destino: 'proposal' },
  { status_origem: 'proposal', status_destino: 'negotiation' },
];

describe('moverEmMassaComContingencia', () => {
  beforeEach(() => limparFake());

  it('usa o caminho canônico quando a RPC existe e devolve o que ficou de fora', async () => {
    responder('rpc:bulk_transition_sale_status', {
      data: [{ p_updated: 2, p_skipped: [{ sale_id: 'c', motivo: 'not_authorized' }] }],
    });

    const r = await moverEmMassaComContingencia(['a', 'b', 'c'], 'proposal');

    expect(r).toEqual({
      p_updated: 2,
      p_skipped: [{ sale_id: 'c', motivo: 'not_authorized' }],
    });
    expect(chamadasDe('rpc:bulk_update_deal_stages')).toHaveLength(0);
  });

  it('propaga erro real da RPC canônica (ex.: permissão) sem cair na contingência', async () => {
    responder('rpc:bulk_transition_sale_status', {
      error: { code: '42501', message: 'permission denied' },
    });

    await expect(moverEmMassaComContingencia(['a'], 'proposal')).rejects.toMatchObject({
      message: 'permission denied',
    });
    expect(chamadasDe('rpc:bulk_update_deal_stages')).toHaveLength(0);
  });

  it('RPC canônica ausente: filtra transições inválidas e só envia as válidas a bulk_update_deal_stages', async () => {
    responder('rpc:bulk_transition_sale_status', {
      error: { code: 'PGRST202', message: 'Could not find the function' },
    });
    responder('from:sales', {
      data: [
        { id: 'a', status: 'qualified' },
        { id: 'b', status: 'lead' },
      ],
    });
    responder('from:status_transitions', { data: transicoes });
    responder('rpc:bulk_update_deal_stages', { data: 1 });

    const r = await moverEmMassaComContingencia(['a', 'b'], 'proposal');

    expect(
      operacao(chamadasDe('rpc:bulk_update_deal_stages')[0], 'rpc')?.args[0]
    ).toEqual({
      p_deal_ids: ['a'],
      p_new_stage: 'proposal',
    });
    expect(r.p_updated).toBe(1);
    expect(r.p_skipped).toEqual([
      { sale_id: 'b', motivo: 'Transição de status inválida: lead → proposal' },
    ]);
  });

  it('contingência sem nenhuma venda permitida não chama a RPC de update', async () => {
    responder('rpc:bulk_transition_sale_status', {
      error: { code: '42883', message: 'function does not exist' },
    });
    responder('from:sales', { data: [{ id: 'b', status: 'lead' }] });
    responder('from:status_transitions', { data: transicoes });

    const r = await moverEmMassaComContingencia(['b'], 'negotiation');

    expect(r.p_updated).toBe(0);
    expect(r.p_skipped).toHaveLength(1);
    expect(chamadasDe('rpc:bulk_update_deal_stages')).toHaveLength(0);
  });

  it('erro na leitura de status_transitions interrompe a contingência', async () => {
    responder('rpc:bulk_transition_sale_status', {
      error: { code: 'PGRST202', message: 'x' },
    });
    responder('from:sales', { data: [{ id: 'a', status: 'lead' }] });
    responder('from:status_transitions', { error: { message: 'rls' } });

    await expect(moverEmMassaComContingencia(['a'], 'qualified')).rejects.toMatchObject({
      message: 'rls',
    });
  });
});
