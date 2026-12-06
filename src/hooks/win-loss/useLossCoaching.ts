import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { chunkedIn } from '@/lib/supabase/chunkedIn';
import { toast } from 'sonner';

export interface LostAnalysis {
  id: string;
  sale_id: string;
  analyzed_at: string;
  primary_reason: string | null;
  competitor: string | null;
  lost_stage: string | null;
  amount: number;
  client_name: string;
  product_name: string;
  salesperson_id: string | null;
  salesperson_name: string;
}

/**
 * Perdas registradas em `win_loss_analyses` já com vendedor resolvido via
 * `sales.salesperson_id` — é esse id que a edge function precisa para gravar a
 * sessão de coaching.
 */
export function useLostAnalyses(limit = 30) {
  return useQuery({
    queryKey: ['loss-coaching', 'lost-analyses', limit],
    queryFn: async (): Promise<LostAnalysis[]> => {
      const { data: rows, error } = await supabase
        .from('win_loss_analyses')
        .select(
          'id, sale_id, analyzed_at, primary_reason, competitor, lost_stage, amount'
        )
        .eq('outcome', 'lost')
        .order('analyzed_at', { ascending: false })
        .limit(limit);
      if (error) throw error;

      const analyses = rows ?? [];
      if (analyses.length === 0) return [];

      const saleIds = Array.from(new Set(analyses.map(r => r.sale_id).filter(Boolean)));
      const sales = await chunkedIn<{
        id: string;
        client_name: string | null;
        product_name: string | null;
        salesperson_id: string | null;
      }>(
        saleIds as string[],
        chunk =>
          supabase
            .from('sales')
            .select('id, client_name, product_name, salesperson_id')
            .in('id', chunk as string[]),
        { label: 'useLossCoaching.sales' }
      );

      const saleById = new Map((sales ?? []).map(s => [s.id, s]));
      const ownerIds = Array.from(
        new Set(
          (sales ?? []).map(s => s.salesperson_id).filter((id): id is string => !!id)
        )
      );

      const nameById = new Map<string, string>();
      if (ownerIds.length > 0) {
        const sellers = await chunkedIn<{ id: string | null; name: string | null }>(
          ownerIds,
          chunk =>
            supabase
              .from('salespeople_public')
              .select('id, name')
              .in('id', chunk as string[]),
          { label: 'useLossCoaching.salespeople' }
        );
        sellers.forEach(s => {
          if (s.id) nameById.set(s.id, s.name ?? 'Sem nome');
        });
      }

      return analyses.map(r => {
        const sale = saleById.get(r.sale_id);
        const ownerId = sale?.salesperson_id ?? null;
        return {
          id: r.id,
          sale_id: r.sale_id,
          analyzed_at: r.analyzed_at,
          primary_reason: r.primary_reason,
          competitor: r.competitor,
          lost_stage: r.lost_stage,
          amount: Number(r.amount ?? 0),
          client_name: sale?.client_name ?? 'Cliente removido',
          product_name: sale?.product_name ?? '—',
          salesperson_id: ownerId,
          salesperson_name: ownerId
            ? (nameById.get(ownerId) ?? 'Vendedor removido')
            : 'Sem vendedor',
        };
      });
    },
  });
}

export interface LossCoachingResult {
  lessons: string[];
  count: number;
  saved: boolean;
  session_id: string | null;
  save_error: string | null;
  skipped?: boolean;
}

/** Mensagem do envelope `{ok:false,error:{code,message}}` da edge function. */
async function envelopeMessage(error: unknown): Promise<string> {
  const ctx = (error as { context?: Response }).context;
  if (ctx && typeof ctx.json === 'function') {
    try {
      const body = (await ctx.json()) as { error?: { message?: string } };
      if (body?.error?.message) return body.error.message;
    } catch {
      /* corpo não-JSON: cai no fallback */
    }
  }
  return error instanceof Error ? error.message : 'Falha ao gerar as lições';
}

/**
 * Dispara `generate-loss-coaching` (exige admin ou gestor) e devolve as lições.
 * A function grava uma sessão de coaching quando o vendedor é conhecido.
 */
export function useGenerateLossCoaching() {
  const qc = useQueryClient();
  return useMutation<
    LossCoachingResult,
    Error,
    { analysisId: string; salespersonId: string | null }
  >({
    mutationFn: async ({ analysisId, salespersonId }) => {
      const { data, error } = await supabase.functions.invoke('generate-loss-coaching', {
        body: { analysis_id: analysisId, salesperson_id: salespersonId },
      });
      if (error) throw new Error(await envelopeMessage(error));
      const payload = data as {
        ok?: boolean;
        data?: LossCoachingResult;
        error?: { message?: string };
      } | null;
      if (payload?.ok === false) {
        throw new Error(payload.error?.message ?? 'Falha ao gerar as lições');
      }
      const result = payload?.data;
      if (!result) throw new Error('Resposta inesperada da função de coaching');
      return result;
    },
    onSuccess: result => {
      if (result.skipped) {
        toast.error('Essa análise não é uma perda — nada a gerar.');
        return;
      }
      if (result.count === 0) {
        toast.error('A IA não retornou lições. Tente novamente.');
        return;
      }
      if (result.saved) {
        toast.success(`${result.count} lições geradas e sessão de coaching criada`);
        qc.invalidateQueries({ queryKey: ['coaching-sessions'] });
      } else if (result.save_error) {
        toast.warning(`Lições geradas, mas a sessão não foi salva: ${result.save_error}`);
      } else {
        toast.success(`${result.count} lições geradas (sem vendedor para agendar)`);
      }
    },
    onError: e => toast.error(e.message),
  });
}
