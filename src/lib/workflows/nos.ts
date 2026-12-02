/**
 * Vocabulário dos nós do builder visual de workflows.
 *
 * Espelho no front de `supabase/functions/workflow-executor/passos.ts` (a edge
 * function que executa). `nos.test.ts` compara os dois para que não saiam de
 * sincronia: a tela não pode oferecer uma ação que o executor não executa.
 *
 * O @xyflow/react exige `node.type` entre os tipos que ele conhece (a tela usa
 * `'default'`), então o tipo de negócio do nó vive em `data.kind`.
 */

import { STAGE_PROBABILITY_FALLBACK } from '@/lib/stageProbabilities';

export type TipoDeNo = 'trigger' | 'condition' | 'action';

export const TIPOS_DE_ACAO = ['create_task', 'log_activity', 'update_stage'] as const;
export type TipoDeAcao = (typeof TIPOS_DE_ACAO)[number];

export const ROTULO_DA_ACAO: Record<TipoDeAcao, string> = {
  create_task: 'Criar tarefa',
  log_activity: 'Registrar atividade',
  update_stage: 'Mover estágio da venda',
};

export const EMOJI_DO_NO: Record<TipoDeNo, string> = {
  trigger: '⚡',
  condition: '🔀',
  action: '⚙️',
};

export const OPERADORES = [
  { valor: 'eq', rotulo: 'é igual a' },
  { valor: 'neq', rotulo: 'é diferente de' },
  { valor: 'contains', rotulo: 'contém' },
  { valor: 'gt', rotulo: 'é maior que' },
  { valor: 'lt', rotulo: 'é menor que' },
] as const;

export const ROTULO_DO_OPERADOR: Record<string, string> = Object.fromEntries(
  OPERADORES.map(o => [o.valor, o.rotulo])
);

/** `activity_type` é enum no banco (src/integrations/supabase/types.ts:26388). */
export const TIPOS_DE_ATIVIDADE = [
  'call',
  'email',
  'meeting',
  'whatsapp',
  'linkedin',
  'note',
  'other',
] as const;

/** Estágios de venda — mesma fonte da probabilidade (src/lib/stageProbabilities.ts). */
export const ESTAGIOS_DE_VENDA = Object.keys(STAGE_PROBABILITY_FALLBACK);

export interface DadosDoNo {
  label?: string;
  kind?: string;
  actionType?: string;
  conditionField?: string;
  conditionOp?: string;
  conditionValue?: string;
  config?: Record<string, unknown>;
}

/**
 * Tipo de negócio do nó. Ordem de confiança: `data.kind` (tela atual),
 * `node.type` quando não é o `'default'` do @xyflow, e o prefixo do id
 * (`action-1764…`) — único sinal nos workflows salvos antes desta versão.
 * Igual a `tipoDoNo` da edge function.
 */
export function tipoDoNo(no: {
  id: string;
  type?: string;
  data?: DadosDoNo;
}): TipoDeNo | null {
  const candidatos = [
    no.data?.kind,
    no.type && no.type !== 'default' ? no.type : undefined,
    no.id?.split('-')[0],
  ];
  for (const c of candidatos) {
    if (c === 'trigger' || c === 'condition' || c === 'action') return c;
  }
  return null;
}

const comoTexto = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

/**
 * Rótulo que aparece no nó dentro do canvas. Diz o que o nó faz — e diz quando
 * ele ainda não faz nada, para o dono não achar que um nó em branco executa.
 */
export function rotuloDoNo(tipo: TipoDeNo, dados: DadosDoNo): string {
  if (tipo === 'trigger') return `${EMOJI_DO_NO.trigger} Trigger: manual`;

  if (tipo === 'condition') {
    const campo = comoTexto(dados.conditionField);
    if (!campo) return `${EMOJI_DO_NO.condition} Condição (sem configurar)`;
    const op = ROTULO_DO_OPERADOR[dados.conditionOp ?? 'eq'] ?? 'é igual a';
    return `${EMOJI_DO_NO.condition} Se ${campo} ${op} "${comoTexto(dados.conditionValue)}"`;
  }

  const acao = dados.actionType as TipoDeAcao | undefined;
  if (!acao || !TIPOS_DE_ACAO.includes(acao)) {
    return `${EMOJI_DO_NO.action} Ação (sem configurar)`;
  }
  const config = dados.config ?? {};
  const complemento =
    acao === 'create_task'
      ? comoTexto(config.title)
      : acao === 'log_activity'
        ? comoTexto(config.activity_type)
        : comoTexto(config.stage);
  return `${EMOJI_DO_NO.action} ${ROTULO_DA_ACAO[acao]}${complemento ? `: ${complemento}` : ''}`;
}

/** Um nó só executa se estiver configurado — isto é o que a tela sinaliza. */
export function noEstaConfigurado(tipo: TipoDeNo, dados: DadosDoNo): boolean {
  if (tipo === 'trigger') return true;
  if (tipo === 'condition') return comoTexto(dados.conditionField).length > 0;
  const acao = dados.actionType as TipoDeAcao | undefined;
  if (!acao || !TIPOS_DE_ACAO.includes(acao)) return false;
  if (acao === 'update_stage') return comoTexto((dados.config ?? {}).stage).length > 0;
  return true;
}
