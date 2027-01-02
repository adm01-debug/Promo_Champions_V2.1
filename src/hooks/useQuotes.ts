import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { insertPayload, type TableUpdate } from '@/lib/supabase/typed-payloads';
import {
  OptimisticLockConflictError,
  isOptimisticLockConflict,
} from '@/lib/supabase/optimisticLock';
import { parseRow, parseRows, toJson } from '@/lib/supabase/parseRows';
import {
  MOTIVO_OBRIGATORIO,
  rejeicaoValida,
} from '@/components/quotes/rejeicaoDeOrcamento';
import { useSolicitarDesconto } from '@/hooks/comercial/useAlcadaDesconto';
import { OPEN_SALE_STATUSES_QUERY } from '@/constants';
import { recusaDoOrcamento } from '@/lib/quotes/regrasDoOrcamento';

export interface Quote {
  id: string;
  sale_id: string | null;
  client_name: string;
  title: string;
  description: string | null;
  total_value: number;
  currency?: string | null;
  exchange_rate?: number | null;
  status: string;
  external_reference: string | null;
  valid_until: string | null;
  data_evento?: string | null;
  sent_at: string | null;
  approved_at: string | null;
  rejected_at: string | null;
  rejection_reason: string | null;
  created_by: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  /** Optimistic locking — presente após migration 20261001193200. */
  version?: number;
  deleted_at?: string | null;
  // New fields from GIFT STORE integration
  quote_number: string | null;
  subtotal: number | null;
  discount_amount: number | null;
  discount_percent: number | null;
  items: QuoteItem[] | string | null; // JSONB stored as array or object
  external_quote_id: string | null;
  /** O cliente aprovou, mas falta confirmar o valor de algum item: o pedido ainda não existe. */
  aprovacao_em_espera?: AprovacaoEmEspera | null;
  /** Cadência de follow-up escolhida antes do envio; vazia = o banco aplica a padrão. */
  cadencia_id?: string | null;
  sync_status: string | null;
  pdf_url: string | null;
  // joined
  salespeople?: { name: string } | null;
  sales?: { client_name: string; product_name: string; status: string } | null;
}

export interface AprovacaoEmEspera {
  desde: string;
  itens: { item?: string; motivo: string; texto?: string }[];
}

export interface QuoteItem {
  product_id: string;
  product_name: string;
  product_sku?: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  color_name?: string;
  personalizations: {
    technique_name: string;
    colors_count: number;
    positions_count: number;
    total_cost: number;
  }[];
}

/** Parse the items JSON string into typed array */
/** Parse the items into typed array */
export function parseQuoteItems(
  items: QuoteItem[] | string | null | unknown
): QuoteItem[] {
  if (!items) return [];
  if (typeof items === 'string') {
    try {
      return JSON.parse(items) as QuoteItem[];
    } catch {
      return [];
    }
  }
  return items as QuoteItem[];
}

type QuoteStatus = 'draft' | 'sent' | 'approved' | 'rejected' | 'expired';

export const QUOTE_STATUSES: { value: QuoteStatus; label: string; color: string }[] = [
  { value: 'draft', label: 'Rascunho', color: 'bg-muted text-muted-foreground' },
  { value: 'sent', label: 'Enviado', color: 'bg-blue-500/20 text-blue-400' },
  { value: 'approved', label: 'Aprovado', color: 'bg-green-500/20 text-green-400' },
  { value: 'rejected', label: 'Rejeitado', color: 'bg-destructive/20 text-destructive' },
  { value: 'expired', label: 'Expirado', color: 'bg-yellow-500/20 text-yellow-400' },
];

export function useQuotes(statusFilter?: string) {
  return useQuery({
    queryKey: ['quotes', statusFilter],
    queryFn: async () => {
      let query = supabase
        .from('quotes')
        .select(
          `*, salespeople:created_by (name), sales:sale_id (client_name, product_name, status)`
        )
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        // Janela explícita: a página renderiza a lista inteira sem paginação;
        // sem limite, o teto de 1000 linhas do PostgREST truncava silencioso.
        .limit(500);

      if (statusFilter && statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }

      const { data, error } = await query;
      if (error) throw error;
      return parseRows<Quote>(data);
    },
  });
}

export function useQuoteSummary() {
  return useQuery({
    queryKey: ['quotes-summary'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('quotes')
        .select('status, total_value, valid_until')
        .is('deleted_at', null);
      if (error) throw error;

      const now = new Date();
      const quotes = data || [];
      const total = quotes.length;
      const draft = quotes.filter(q => q.status === 'draft').length;
      const sent = quotes.filter(q => q.status === 'sent').length;
      const approved = quotes.filter(q => q.status === 'approved').length;
      const rejected = quotes.filter(q => q.status === 'rejected').length;
      const expiringSoon = quotes.filter(q => {
        if (!q.valid_until || (q.status !== 'sent' && q.status !== 'draft')) return false;
        const diff = new Date(q.valid_until).getTime() - now.getTime();
        return diff <= 3 * 24 * 60 * 60 * 1000; // ≤ 3 days (including expired)
      }).length;
      const totalValue = quotes
        .filter(q => q.status === 'approved')
        .reduce((s, q) => s + Number(q.total_value), 0);

      return { total, draft, sent, approved, rejected, expiringSoon, totalValue };
    },
  });
}

interface CreateQuoteInput {
  client_name: string;
  title: string;
  description?: string;
  total_value: number;
  sale_id?: string;
  external_reference?: string;
  valid_until?: string;
  data_evento?: string;
  notes?: string;
  created_by?: string;
  subtotal?: number;
  discount_amount?: number;
  discount_percent?: number;
  items?: QuoteItem[] | string | null;
}

export function useCreateQuote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateQuoteInput) => {
      const payload = insertPayload('quotes', {
        ...input,
        items: input.items === undefined ? undefined : toJson(input.items),
      });
      const { data, error } = await supabase
        .from('quotes')
        .insert([payload])
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['quotes'] });
      qc.invalidateQueries({ queryKey: ['quotes-summary'] });
      toast.success('Orçamento criado com sucesso');
    },
    onError: err => toast.error(recusaDoOrcamento(err) ?? 'Erro ao criar orçamento'),
  });
}

/**
 * DD-158: acima da alcada o pedido nasce sozinho.
 *
 * O gatilho `quotes_trava_desconto_acima_da_alcada` recusa a saida do rascunho
 * acima da alcada do vendedor com `42501` + `desconto_acima_da_alcada`. Antes
 * disto a tela so mostrava "Erro ao atualizar status" e o vendedor nao tinha
 * caminho: a RPC `comercial_desconto_solicitar` existia e nenhuma tela chamava.
 * Agora o pedido ao Coordenador Comercial (prazo de 2h uteis, calculado no
 * banco) e aberto na propria tentativa de envio.
 */
export function ehDescontoAcimaDaAlcada(err: unknown): boolean {
  const e = err as { code?: string; message?: string } | null | undefined;
  return e?.code === '42501' && (e.message ?? '').includes('desconto_acima_da_alcada');
}

async function abrirPedidoDeDescontoAutomatico(
  solicitar: ReturnType<typeof useSolicitarDesconto>,
  quoteId: string
): Promise<void> {
  const { data } = await supabase
    .from('quotes')
    .select('discount_percent')
    .eq('id', quoteId)
    .maybeSingle();
  const percentual = Number(
    (data as { discount_percent?: number } | null)?.discount_percent ?? 0
  );
  if (!(percentual > 0)) {
    toast.error(
      'Desconto acima da alcada. Abra o pedido em Comercial > Alcada de desconto.'
    );
    return;
  }
  solicitar.mutate({
    quoteId,
    percentual,
    justificativa: 'Pedido aberto automaticamente ao enviar orcamento acima da alcada.',
  });
}

export function useUpdateQuoteStatus() {
  const qc = useQueryClient();
  const solicitarDesconto = useSolicitarDesconto();
  return useMutation({
    mutationFn: async ({
      id,
      status,
      rejection_reason,
      version,
    }: {
      id: string;
      status: string;
      rejection_reason?: string;
      /** Versão lida do orçamento (optimistic locking) — quando presente, exige casar. */
      version?: number;
    }) => {
      // Rejeição só com motivo da lista do dono (RB-042) — vale para qualquer tela.
      if (!rejeicaoValida(status, rejection_reason)) throw new Error(MOTIVO_OBRIGATORIO);

      const updates: TableUpdate<'quotes'> = { status };
      if (status === 'sent') updates.sent_at = new Date().toISOString();
      if (status === 'approved') updates.approved_at = new Date().toISOString();
      if (status === 'rejected') {
        updates.rejected_at = new Date().toISOString();
        updates.rejection_reason = rejection_reason?.trim() ?? null;
      }

      let updateQuery = supabase.from('quotes').update(updates).eq('id', id);
      if (typeof version === 'number') {
        updateQuery = updateQuery.eq('version', version);
      }

      const { data: quote, error } = await updateQuery.select('sale_id').maybeSingle();
      if (error) throw error;
      if (!quote) throw new OptimisticLockConflictError();

      // A sincronização com o pipeline é do BANCO, não daqui.
      //
      // O trigger `tr_sync_quote_to_sale` (AFTER INSERT OR UPDATE OF status,
      // total_value ON public.quotes -> public.sync_quote_to_sale_status) roda
      // dentro do mesmo UPDATE acima e já grava `sales.status` e `sales.amount`:
      // draft→lead, sent→proposal, approved→closed, rejected→cancelled,
      // expired→cancelled.
      //
      // Aqui existia um segundo mapeamento, diferente do do banco
      // (approved→won, rejected→lost, expired→closed), seguido de uma chamada a
      // `transition_sale_status`. Duas requisições HTTP separadas, fora de
      // qualquer transação comum, com o front disputando com o trigger — e
      // perdendo sempre:
      //
      //  • approved: o trigger deixa a venda em 'closed' e o front pedia 'won'.
      //    `is_valid_status_transition('sales','closed','won')` é FALSE, então a
      //    RPC levantava exceção e o `throw saleError` virava
      //    toast.error('Erro ao atualizar status'). Aprovar orçamento vinculado
      //    a negócio SEMPRE terminava em erro vermelho na tela — embora a
      //    aprovação já tivesse acontecido no banco.
      //  • rejected e expired: pior de outro jeito. `cancelled→lost` e
      //    `cancelled→closed` SÃO transições válidas, então não dava erro: o
      //    front sobrescrevia em silêncio o status que o trigger acabara de
      //    gravar, divergindo da convenção do banco.
      //  • sent: 'proposal'→'proposal', escrita redundante.
      //
      // O mapeamento do banco é o que vale, e é o único em vigor: medido em
      // 02/12/2026, 86 de 86 orçamentos 'approved' têm a venda em 'closed'
      // (zero em 'won'), 43 de 43 'rejected' em 'cancelled' e 129 de 129
      // 'expired' em 'cancelled'. O mapeamento que estava aqui não aparece em
      // nenhuma linha.
      //
      // NÃO reintroduza a chamada a `transition_sale_status` neste caminho, e
      // não libere closed→won em `status_transitions` para contornar: isso é
      // DDL em produção, muda a máquina de estados para todos os caminhos
      // (pipeline, Bitrix24, crons) e não conserta nada, porque o trigger
      // continuaria gravando 'closed'. Há um teste de guarda em
      // `useQuotes.sincronizacao.guard.test.ts`.
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['quotes'] });
      qc.invalidateQueries({ queryKey: ['quotes-summary'] });
      qc.invalidateQueries({ queryKey: ['pipeline-deals'] });
      qc.invalidateQueries({ queryKey: ['sales'] });
      toast.success('Status atualizado e pipeline sincronizado');
    },
    onError: (err, variables) => {
      if (ehDescontoAcimaDaAlcada(err)) {
        qc.invalidateQueries({ queryKey: ['quotes'] });
        toast.warning('Orcamento acima da sua alcada: aguarde o Coordenador Comercial');
        void abrirPedidoDeDescontoAutomatico(solicitarDesconto, variables.id);
      } else if (isOptimisticLockConflict(err)) {
        qc.invalidateQueries({ queryKey: ['quotes'] });
        toast.warning('Registro alterado por outro usuário — dados atualizados');
      } else if ((err as Error)?.message === MOTIVO_OBRIGATORIO) {
        toast.error('Escolha o motivo da rejeição');
      } else {
        // Etapa 056 (A-87): sem isto, quando o UPDATE falhava a lista continuava
        // mostrando o status antigo — o banco nao mudou, mas a tela tambem nao
        // recarregava, e o usuario achava que havia mudado.
        qc.invalidateQueries({ queryKey: ['quotes'] });
        qc.invalidateQueries({ queryKey: ['quotes-summary'] });
        toast.error(recusaDoOrcamento(err) ?? 'Erro ao atualizar status');
      }
    },
  });
}

export function useDeleteQuote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const { error } = await supabase
        .from('quotes')
        .update({ deleted_at: new Date().toISOString(), deleted_by: user?.id ?? null })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['quotes'] });
      qc.invalidateQueries({ queryKey: ['quotes-summary'] });
      toast.success('Orçamento excluído');
    },
    onError: () => toast.error('Erro ao excluir orçamento'),
  });
}

export function useDealsForQuotes() {
  return useQuery({
    queryKey: ['deals-for-quotes'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sales')
        .select('id, client_name, product_name, status')
        .is('deleted_at', null)
        // Orçamento só nasce de deal aberto; a lista fixa escondia os que
        // estavam em 'pending' ou 'prospecting'.
        .in('status', [...OPEN_SALE_STATUSES_QUERY])
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    },
  });
}

interface ConvertQuoteResult {
  sale_id: string;
  order_id: string | null;
  order_number?: string;
  items_count?: number;
  idempotent: boolean;
  reused_order?: boolean;
  /** Abaixo do mínimo: a solicitação foi aberta e nada foi convertido. */
  aguardando_autorizacao?: boolean;
}

import { ESPERANDO_AUTORIZACAO } from '@/lib/quotes/regrasDoOrcamento';
import {
  CONVERT_QUOTE_ERROR_MESSAGES,
  parseConvertQuoteError,
  type ConvertQuoteErrorCode,
} from './quoteErrorMessages';
export { CONVERT_QUOTE_ERROR_MESSAGES, parseConvertQuoteError };
export type { ConvertQuoteErrorCode };

/**
 * Dispara notify-quote-conversion em background (fire-and-forget).
 * - Grava auditoria via RPC fn_record_conversion_attempt
 * - Envia Slack + webhook genérico se configurados
 * - Propaga X-Request-Id para correlação em logs
 * Falhas são logadas mas não impactam o UX da conversão.
 */
async function dispatchConversionNotification(payload: {
  quote_id: string;
  sale_id?: string | null;
  order_id?: string | null;
  order_number?: string | null;
  previous_status?: string | null;
  new_status?: string | null;
  reused_order?: boolean;
  idempotent?: boolean;
  success: boolean;
  error_code?: string | null;
  error_message?: string | null;
  latency_ms?: number;
  request_id: string;
}) {
  try {
    await supabase.functions.invoke('notify-quote-conversion', {
      body: payload,
      headers: { 'X-Request-Id': payload.request_id },
    });
  } catch (err) {
    console.warn('[notify-quote-conversion] falha ao notificar:', err);
  }
}

/**
 * Converte um orçamento em venda + pedido via RPC transacional.
 * A função no banco cuida de: lock, idempotência, autorização, validação
 * de status/valor/consistência, criação de orders/order_items e auditoria.
 */
export function useConvertQuoteToSale() {
  const qc = useQueryClient();
  return useMutation<ConvertQuoteResult, Error, string>({
    mutationFn: async (quoteId: string) => {
      const requestId =
        (globalThis.crypto as Crypto | undefined)?.randomUUID?.() ??
        `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

      // Snapshot do status anterior (best-effort — não bloqueia se falhar)
      let previousStatus: string | null = null;
      try {
        const { data: prev } = await supabase
          .from('quotes')
          .select('status')
          .eq('id', quoteId)
          .maybeSingle();
        previousStatus = (prev?.status as string | null) ?? null;
      } catch {
        /* ignore */
      }

      const t0 = performance.now();
      const { data, error } = await supabase.rpc('fn_convert_quote_to_sale', {
        _quote_id: quoteId,
      });
      const result = parseRow<ConvertQuoteResult>(data);
      const latencyMs = Math.round(performance.now() - t0);

      if (error || !result) {
        const message = error?.message ?? '[UNKNOWN] Resposta vazia da conversão';
        const code = parseConvertQuoteError(message);
        void dispatchConversionNotification({
          quote_id: quoteId,
          previous_status: previousStatus,
          new_status: previousStatus,
          success: false,
          error_code: code,
          error_message: message,
          latency_ms: latencyMs,
          request_id: requestId,
        });
        throw new Error(message);
      }

      if (result.aguardando_autorizacao) return result;

      void dispatchConversionNotification({
        quote_id: quoteId,
        sale_id: result.sale_id,
        order_id: result.order_id,
        order_number: result.order_number ?? null,
        previous_status: previousStatus,
        new_status: 'converted',
        reused_order: result.reused_order ?? false,
        idempotent: result.idempotent,
        success: true,
        latency_ms: latencyMs,
        request_id: requestId,
      });

      return result;
    },
    onSuccess: result => {
      if (result.aguardando_autorizacao) {
        qc.invalidateQueries({ queryKey: ['comercial-excecao-do-pedido'] });
        toast.info(ESPERANDO_AUTORIZACAO);
        return;
      }
      qc.invalidateQueries({ queryKey: ['quotes'] });
      qc.invalidateQueries({ queryKey: ['quotes-summary'] });
      qc.invalidateQueries({ queryKey: ['sales'] });
      qc.invalidateQueries({ queryKey: ['pipeline-deals'] });
      qc.invalidateQueries({ queryKey: ['orders'] });
      if (result.idempotent) {
        toast.info('Orçamento já havia sido convertido');
      } else {
        toast.success(
          result.order_number
            ? `Convertido em venda • Pedido ${result.order_number}`
            : 'Orçamento convertido em venda'
        );
      }
    },
    onError: (err: Error) => {
      const code = parseConvertQuoteError(err.message);
      toast.error(recusaDoOrcamento(err) ?? CONVERT_QUOTE_ERROR_MESSAGES[code]);
    },
  });
}
