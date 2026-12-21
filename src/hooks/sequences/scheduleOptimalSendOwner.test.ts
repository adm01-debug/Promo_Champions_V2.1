/**
 * FP-10 — contrato da guarda de propriedade do agendamento de envio
 * (supabase/functions/schedule-optimal-send/owner-guard.ts).
 *
 * Antes do conserto a edge function só conferia se o chamador ENXERGAVA a venda
 * (`select id from sales` com o client do usuário). Como as policies de `sales`
 * liberam leitura para admin/gestor, para o closer designado e para o SDR que
 * prospectou, um vendedor que não é dono da venda agendava envio em nome dela —
 * e o registro ficava gravado com o `owner_id` de quem agendou.
 */
import { describe, expect, it } from 'vitest';

import { decidirDonoDoAgendamento } from '../../../supabase/functions/schedule-optimal-send/owner-guard';

const DONO = '11111111-1111-4111-8111-111111111111';
const OUTRO = '22222222-2222-4222-8222-222222222222';
const GESTOR = '33333333-3333-4333-8333-333333333333';

describe('decidirDonoDoAgendamento', () => {
  it('dono da venda agenda e o registro fica no nome dele', () => {
    expect(
      decidirDonoDoAgendamento({
        chamadorAuthId: DONO,
        ehGestor: false,
        venda: { existe: true, donoAuthId: DONO },
      })
    ).toEqual({ permitido: true, ownerId: DONO, motivo: null });
  });

  it('quem só enxerga a venda (closer/SDR designado) não agenda por ela', () => {
    expect(
      decidirDonoDoAgendamento({
        chamadorAuthId: OUTRO,
        ehGestor: false,
        venda: { existe: true, donoAuthId: DONO },
      })
    ).toEqual({ permitido: false, ownerId: null, motivo: 'sem_permissao' });
  });

  it('gestor agenda em venda de terceiro, mas atribuída ao dono da venda', () => {
    expect(
      decidirDonoDoAgendamento({
        chamadorAuthId: GESTOR,
        ehGestor: true,
        venda: { existe: true, donoAuthId: DONO },
      })
    ).toEqual({ permitido: true, ownerId: DONO, motivo: null });
  });

  it('venda sem dono com login vinculado fica com o gestor que agendou', () => {
    expect(
      decidirDonoDoAgendamento({
        chamadorAuthId: GESTOR,
        ehGestor: true,
        venda: { existe: true, donoAuthId: null },
      })
    ).toEqual({ permitido: true, ownerId: GESTOR, motivo: null });
  });

  it('venda sem dono não vira porta de entrada para quem não é gestor', () => {
    expect(
      decidirDonoDoAgendamento({
        chamadorAuthId: OUTRO,
        ehGestor: false,
        venda: { existe: true, donoAuthId: null },
      })
    ).toEqual({ permitido: false, ownerId: null, motivo: 'sem_permissao' });
  });

  it('venda inexistente é recusada mesmo para gestor', () => {
    expect(
      decidirDonoDoAgendamento({
        chamadorAuthId: GESTOR,
        ehGestor: true,
        venda: { existe: false, donoAuthId: null },
      })
    ).toEqual({ permitido: false, ownerId: null, motivo: 'venda_inexistente' });
  });
});
