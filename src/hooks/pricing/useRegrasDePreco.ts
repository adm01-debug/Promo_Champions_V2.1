import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import {
  TIPO_REGRA_ESCALONAMENTO,
  type RegraEscalonamento,
  type RegraProtecaoMargem,
} from '@/lib/pricing/regrasDePreco';
import type { TableRow } from '@/lib/supabase/typed-payloads';

/** Linha de pricing_rules com o produto vinculado (join por FK). */
export type PricingRuleRow = TableRow<'pricing_rules'> & {
  products: { name: string; sku: string | null } | null;
};
/** Linha de price_protection_rules com o produto vinculado (join por FK). */
export type PriceProtectionRuleRow = TableRow<'price_protection_rules'> & {
  products: { name: string; sku: string | null } | null;
};

export interface ProdutoOpcao {
  id: string;
  name: string;
  sku: string | null;
  default_cost: number | null;
}

export const REGRAS_PRECO_KEYS = {
  escalonamento: ['pricing-rules', 'admin'] as const,
  protecao: ['price-protection-rules', 'admin'] as const,
  produtos: ['pricing-rules', 'produtos'] as const,
  orcamento: ['pricing-rules', 'orcamento'] as const,
};

/** Converte a linha do banco na regra do módulo puro; ignora tipo desconhecido e linha inválida. */
export function paraRegraEscalonamento(
  row: TableRow<'pricing_rules'>
): RegraEscalonamento | null {
  if (row.rule_type !== TIPO_REGRA_ESCALONAMENTO) return null;
  const quantidadeMinima = Number(row.min_quantity);
  const descontoPct = Number(row.discount_percentage);
  if (!Number.isFinite(quantidadeMinima) || quantidadeMinima <= 0) return null;
  if (!Number.isFinite(descontoPct) || descontoPct <= 0) return null;
  return {
    id: row.id,
    nome: row.name,
    produtoId: row.product_id,
    quantidadeMinima,
    descontoPct,
  };
}

export function paraRegraProtecao(
  row: TableRow<'price_protection_rules'>
): RegraProtecaoMargem | null {
  const margemMinimaPct = Number(row.min_margin_pct);
  if (row.min_margin_pct == null || !Number.isFinite(margemMinimaPct)) return null;
  return {
    id: row.id,
    produtoId: row.product_id,
    margemMinimaPct,
    autoAplicar: row.auto_apply === true,
  };
}

export function useProdutosParaRegras() {
  return useQuery({
    queryKey: REGRAS_PRECO_KEYS.produtos,
    queryFn: async (): Promise<ProdutoOpcao[]> => {
      const { data, error } = await supabase
        .from('products')
        .select('id, name, sku, default_cost')
        .is('deleted_at', null)
        .order('name')
        .limit(2000);
      if (error) throw error;
      return (data ?? []).map(p => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        default_cost: p.default_cost == null ? null : Number(p.default_cost),
      }));
    },
    staleTime: 5 * 60_000,
  });
}

export function useRegrasEscalonamento() {
  return useQuery({
    queryKey: REGRAS_PRECO_KEYS.escalonamento,
    queryFn: async (): Promise<PricingRuleRow[]> => {
      const { data, error } = await supabase
        .from('pricing_rules')
        .select('*, products(name, sku)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as PricingRuleRow[];
    },
  });
}

export function useRegrasProtecao() {
  return useQuery({
    queryKey: REGRAS_PRECO_KEYS.protecao,
    queryFn: async (): Promise<PriceProtectionRuleRow[]> => {
      const { data, error } = await supabase
        .from('price_protection_rules')
        .select('*, products(name, sku)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as PriceProtectionRuleRow[];
    },
  });
}

export interface RegraEscalonamentoInput {
  id?: string;
  name: string;
  product_id: string | null;
  min_quantity: number;
  discount_percentage: number;
  active: boolean;
}

export interface RegraProtecaoInput {
  id?: string;
  product_id: string | null;
  min_margin_pct: number;
  auto_apply: boolean;
  is_active: boolean;
}

function mensagemDeErro(error: unknown): string {
  const msg =
    error instanceof Error ? error.message : (error as { message?: string })?.message;
  return msg ? `: ${msg}` : '';
}

function useInvalidarRegras() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ['pricing-rules'] });
    qc.invalidateQueries({ queryKey: ['price-protection-rules'] });
  };
}

export function useSalvarRegraEscalonamento() {
  const invalidar = useInvalidarRegras();
  return useMutation({
    mutationFn: async ({ id, ...campos }: RegraEscalonamentoInput) => {
      const payload = { ...campos, rule_type: TIPO_REGRA_ESCALONAMENTO };
      const { error } = id
        ? await supabase.from('pricing_rules').update(payload).eq('id', id)
        : await supabase.from('pricing_rules').insert(payload);
      if (error) throw error;
    },
    onSuccess: (_d, v) => {
      invalidar();
      toast.success(
        v.id ? 'Regra de escalonamento atualizada' : 'Regra de escalonamento criada'
      );
    },
    onError: e => toast.error(`Não foi possível salvar a regra${mensagemDeErro(e)}`),
  });
}

export function useExcluirRegraEscalonamento() {
  const invalidar = useInvalidarRegras();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('pricing_rules').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidar();
      toast.success('Regra excluída');
    },
    onError: e => toast.error(`Não foi possível excluir a regra${mensagemDeErro(e)}`),
  });
}

export function useSalvarRegraProtecao() {
  const invalidar = useInvalidarRegras();
  return useMutation({
    mutationFn: async ({ id, ...campos }: RegraProtecaoInput) => {
      const { error } = id
        ? await supabase.from('price_protection_rules').update(campos).eq('id', id)
        : await supabase.from('price_protection_rules').insert(campos);
      if (error) throw error;
    },
    onSuccess: (_d, v) => {
      invalidar();
      toast.success(v.id ? 'Proteção de margem atualizada' : 'Proteção de margem criada');
    },
    onError: e => toast.error(`Não foi possível salvar a proteção${mensagemDeErro(e)}`),
  });
}

export function useExcluirRegraProtecao() {
  const invalidar = useInvalidarRegras();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('price_protection_rules')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidar();
      toast.success('Proteção excluída');
    },
    onError: e => toast.error(`Não foi possível excluir a proteção${mensagemDeErro(e)}`),
  });
}
