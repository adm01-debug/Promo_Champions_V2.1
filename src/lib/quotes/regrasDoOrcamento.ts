import { addDays, format, parseISO } from 'date-fns';
import { formatBRL } from '@/lib/money';

/** O que vale agora em `comercial_parametro_orcamento` (última linha gravada). */
export interface ParametroOrcamento {
  /** Dias corridos: padrão e máximo da validade da proposta. */
  validade_dias: number;
  pedido_minimo: number;
  pedido_minimo_modo: 'avisar' | 'bloquear';
  /** Horas úteis para cada área decidir a alteração de um pedido formalizado. */
  alteracao_aprovacao_horas: number;
  /** Fora do prazo: só cobra quem falta, ou a área não aprova mais. */
  alteracao_aprovacao_modo: 'avisar' | 'bloquear';
}

/** O que a tela diz enquanto o pedido abaixo do mínimo não tem decisão. */
export const ESPERANDO_AUTORIZACAO =
  'Esperando autorização do Coordenador Comercial ou da Coordenação do Financeiro';

/**
 * O que fazer ao enviar ou converter: seguir, pedir a autorização ou esperar a decisão.
 * `excecoes` vêm da mais recente para a mais antiga. O banco confere de novo.
 */
export function situacaoDoPedidoMinimo(
  abaixo: boolean,
  p: ParametroOrcamento | null | undefined,
  excecoes: readonly { decisao: string }[]
): 'segue' | 'pedir' | 'esperando' {
  if (!abaixo || p?.pedido_minimo_modo !== 'bloquear') return 'segue';
  if (excecoes.some(x => x.decisao === 'pendente')) return 'esperando';
  return excecoes.some(x => x.decisao === 'aprovada') ? 'segue' : 'pedir';
}

/** Última data aceita para a proposta, em 'AAAA-MM-DD'. O banco confere de novo. */
export function validadeMaxima(dias: number, hoje: Date = new Date()): string {
  return format(addDays(hoje, dias), 'yyyy-MM-dd');
}

/**
 * `quotes.valid_until` é DATE. `new Date('2026-12-31')` vira meia-noite em UTC e,
 * no Brasil, aparecia como 30/12 na tela e no PDF que vai para o cliente.
 */
export const dataDaValidade = (validUntil: string): Date => parseISO(validUntil);

/**
 * Aviso de pedido mínimo, ou null quando o valor já atende. Outra moeda só é
 * comparada quando se sabe a taxa do orçamento, a mesma conta do banco.
 */
export function avisoDePedidoMinimo(
  total: number,
  moeda: string,
  p: ParametroOrcamento | null | undefined,
  taxa?: number | null
): string | null {
  if (!p || total <= 0 || (moeda !== 'BRL' && taxa == null)) return null;
  const emReais = moeda === 'BRL' ? total : total * Math.max(Number(taxa), 0);
  if (emReais >= p.pedido_minimo) return null;
  const minimo = formatBRL(p.pedido_minimo, { decimals: 2 });
  return p.pedido_minimo_modo === 'bloquear'
    ? `Abaixo do pedido mínimo de ${minimo}: dá para salvar, mas o envio e o pedido só seguem com exceção aprovada pelo Coordenador Comercial ou pela Coordenação do Financeiro.`
    : `Abaixo do pedido mínimo de ${minimo}.`;
}

/** Recusas do banco que já vêm com o texto pronto para quem usa. */
const RECUSA = /\[(?:VALIDADE_ACIMA_DO_MAXIMO|ABAIXO_DO_PEDIDO_MINIMO)\]\s*(.+)/;

export function recusaDoOrcamento(err: unknown): string | null {
  const msg = (err as { message?: string } | null | undefined)?.message ?? '';
  return RECUSA.exec(msg)?.[1]?.trim() ?? null;
}
