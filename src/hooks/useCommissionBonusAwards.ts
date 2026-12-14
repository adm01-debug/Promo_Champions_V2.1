import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export type AwardStatus = 'pending' | 'paid' | 'cancelled';

export interface CommissionBonusAward {
  id: string;
  bonus_id: string;
  salesperson_id: string;
  period_month: string; // YYYY-MM-DD (first day of month)
  computed_amount: number;
  /** Percentual original, quando o premio e do tipo `percentage`. */
  bonus_percentage: number | null;
  /** Base de calculo — so existe nos premios calculados no servidor. */
  base_amount: number | null;
  bonus_kind: 'fixed' | 'percentage';
  /** Regra do bônus no momento da concessão (base do percentual). Opcional: awards antigos não têm. */
  bonus_percentage?: number | null;
  /** Base de cálculo usada quando bonus_kind = percentage. Opcional: awards antigos não têm. */
  base_amount?: number | null;
  status: AwardStatus;
  awarded_at: string;
  paid_at: string | null;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface AwardWithRefs extends CommissionBonusAward {
  bonus_name?: string | null;
  salesperson_name?: string | null;
}

function toNullableNumber(value: unknown): number | null {
  const n = Number(value);
  return value === null || value === undefined || Number.isNaN(n) ? null : n;
}

const AWARDS_KEY = ['commission-bonus-awards'] as const;

/** Retorna o primeiro dia do mês corrente em ISO (YYYY-MM-01). */

export function useCommissionBonusAwards(opts?: {
  status?: AwardStatus;
  salespersonId?: string;
}) {
  return useQuery({
    queryKey: [...AWARDS_KEY, opts?.status ?? 'all', opts?.salespersonId ?? 'all'],
    staleTime: 30_000,
    queryFn: async (): Promise<AwardWithRefs[]> => {
      let q = supabase
        .from('commission_bonus_awards')
        .select(
          '*, commission_bonuses(name, bonus_amount), salespeople(name)'
        )
        .order('awarded_at', { ascending: false })
        .limit(500);

      if (opts?.status) q = q.eq('status', opts.status);
      if (opts?.salespersonId) q = q.eq('salesperson_id', opts.salespersonId);

      const { data, error } = await q;
      if (error) throw error;

      return (data ?? []).map((r: Record<string, unknown>) => ({
        // eslint-disable-next-line no-restricted-syntax
        ...(r as unknown as CommissionBonusAward),
        bonus_percentage:
          toNullableNumber(r.bonus_percentage) ??
          toNullableNumber((r.commission_bonuses as { bonus_amount?: unknown } | null)?.bonus_amount),
        bonus_name:
          ((r.commission_bonuses as { name?: string } | null) ?? null)?.name ?? null,
        salesperson_name:
          ((r.salespeople as { name?: string } | null) ?? null)?.name ?? null,
      }));
    },
  });
}

export function useUpdateAwardStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      id: string;
      status: AwardStatus;
      admin_notes?: string | null;
    }) => {
      const patch: {
        status: AwardStatus;
        paid_at: string | null;
        admin_notes?: string | null;
      } = {
        status: input.status,
        paid_at: input.status === 'paid' ? new Date().toISOString() : null,
      };
      if (input.admin_notes !== undefined) patch.admin_notes = input.admin_notes;

      const { data, error } = await supabase
        .from('commission_bonus_awards')
        .update(patch)
        .eq('id', input.id)
        .select()
        .single();
      if (error) throw error;
      return data as CommissionBonusAward;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: AWARDS_KEY });
      toast.success('Status atualizado');
    },
    onError: (e: unknown) => {
      toast.error(e instanceof Error ? e.message : 'Erro ao atualizar');
    },
  });
}

export function useDeleteAward() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('commission_bonus_awards')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: AWARDS_KEY });
      toast.success('Registro removido');
    },
    onError: (e: unknown) => {
      toast.error(e instanceof Error ? e.message : 'Erro ao remover');
    },
  });
}
