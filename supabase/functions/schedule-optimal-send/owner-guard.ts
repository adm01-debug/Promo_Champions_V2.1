// FP-10 — guarda de propriedade do agendamento de envio.
//
// A checagem original (`select id from sales` com o client do usuário) só provava
// VISIBILIDADE, não propriedade: as policies de `sales` devolvem linha para
// admin/gestor ("Admins and Managers can view all sales"), para o closer
// designado (`closer_id`) e para o SDR que prospectou (`sdr_id`). Qualquer um
// deles agendava envio em venda de outro vendedor, e o registro ainda ficava
// gravado em `scheduled_sends.owner_id` como se fosse do chamador.
//
// Aqui a decisão é explícita e separada do acesso ao banco para poder ser
// testada: dono da venda sempre pode; gestor/admin pode agir em nome de
// terceiro, mas o agendamento é atribuído ao DONO DA VENDA, não a quem agendou.

export type MotivoRecusa = "venda_inexistente" | "sem_permissao";

export interface VendaParaAgendamento {
  /** A venda existe de fato — leitura feita com service client, sem RLS no meio. */
  existe: boolean;
  /**
   * `auth.users.id` do vendedor dono da venda (`sales.salesperson_id` →
   * `salespeople.auth_user_id`). `null` quando a venda não tem vendedor ou o
   * vendedor não tem login vinculado.
   */
  donoAuthId: string | null;
}

export interface DecisaoDeAgendamento {
  permitido: boolean;
  /** `owner_id` a gravar em `scheduled_sends` quando permitido. */
  ownerId: string | null;
  motivo: MotivoRecusa | null;
}

export function decidirDonoDoAgendamento(params: {
  chamadorAuthId: string;
  ehGestor: boolean;
  venda: VendaParaAgendamento;
}): DecisaoDeAgendamento {
  const { chamadorAuthId, ehGestor, venda } = params;

  if (!venda.existe) {
    return { permitido: false, ownerId: null, motivo: "venda_inexistente" };
  }

  if (venda.donoAuthId !== null && venda.donoAuthId === chamadorAuthId) {
    return { permitido: true, ownerId: chamadorAuthId, motivo: null };
  }

  if (ehGestor) {
    // Venda sem dono com login vinculado não tem a quem atribuir: fica com o
    // gestor que agendou, que é quem responde pelo envio.
    return {
      permitido: true,
      ownerId: venda.donoAuthId ?? chamadorAuthId,
      motivo: null,
    };
  }

  return { permitido: false, ownerId: null, motivo: "sem_permissao" };
}
