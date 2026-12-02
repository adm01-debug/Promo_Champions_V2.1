/**
 * Fator "Suporte" da saúde da conta, a partir de `public.support_tickets`.
 *
 * POR QUE ISSO EXISTE
 *
 * Este fator era `{ label: 'Suporte', status: 'good', value: 'Normal' }` — fixo
 * no código, igual para toda conta do sistema. A #847 o REMOVEU, com a
 * justificativa de que não havia fonte de dado de suporte. Essa justificativa
 * estava errada: `support_tickets` existe, com `account_id`, `status`,
 * `priority`, `sentiment` e `resolved_at`, e já é consultada por
 * `customer-success-360/index.ts:56`.
 *
 * Então o fator volta — agora medido. A convenção de "aberto" e "urgente" é a
 * mesma que a 360 já usa (`customer-success-360/index.ts:140-141`), de
 * propósito: duas telas do mesmo módulo não devem contar ticket de formas
 * diferentes.
 *
 * Módulo próprio, e não dentro do index.ts, porque o index chama `Deno.serve`
 * no carregamento: importar o index num teste subiria um servidor.
 */

export interface HealthFactor {
  label: string;
  status: 'good' | 'warning' | 'bad';
  value: string;
}

export interface ContagemDeTickets {
  abertos: number;
  urgentes: number;
}

/** `open` e `pending` contam como aberto — mesma regra da customer-success-360. */
export const TICKET_ABERTO = ['open', 'pending'];

export function fatorDeSuporte({ abertos, urgentes }: ContagemDeTickets): HealthFactor {
  if (urgentes > 0) {
    return {
      label: 'Suporte',
      status: 'bad',
      value: `${abertos} aberto${abertos === 1 ? '' : 's'}, ${urgentes} urgente${urgentes === 1 ? '' : 's'}`,
    };
  }
  if (abertos > 0) {
    return {
      label: 'Suporte',
      status: 'warning',
      value: `${abertos} aberto${abertos === 1 ? '' : 's'}`,
    };
  }
  // Zero ticket aberto é medição, não ausência de dado: a conta não tem
  // problema de suporte em curso.
  return { label: 'Suporte', status: 'good', value: 'Sem ticket aberto' };
}
