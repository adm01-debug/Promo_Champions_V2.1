import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import type { ParametroOrcamento } from '@/lib/quotes/regrasDoOrcamento';

const CHAVE = ['parametro-orcamento'] as const;

/** Validade da proposta e pedido mínimo em vigor. Quem cobra a regra é o banco. */
export function useParametroOrcamento() {
  return useQuery({
    queryKey: [...CHAVE, 'vigente'],
    staleTime: 60_000,
    queryFn: async (): Promise<ParametroOrcamento | null> => {
      const { data, error } = await supabase.rpc('comercial_parametro_orcamento_vigente');
      if (error) throw error;
      const linha = data?.[0];
      if (!linha) return null;
      return {
        validade_dias: linha.validade_dias,
        pedido_minimo: Number(linha.pedido_minimo),
        pedido_minimo_modo:
          linha.pedido_minimo_modo === 'bloquear' ? 'bloquear' : 'avisar',
        alteracao_aprovacao_horas: linha.alteracao_aprovacao_horas,
        alteracao_aprovacao_modo:
          linha.alteracao_aprovacao_modo === 'bloquear' ? 'bloquear' : 'avisar',
      };
    },
  });
}

/** Mudanças do parâmetro, da mais recente para a mais antiga (só gestão comercial). */
export function useHistoricoParametroOrcamento() {
  return useQuery({
    queryKey: [...CHAVE, 'historico'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('comercial_parametro_orcamento')
        .select(
          'id, validade_dias, pedido_minimo, pedido_minimo_modo, alteracao_aprovacao_horas, alteracao_aprovacao_modo, motivo, criado_em'
        )
        .order('id', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useDefinirParametroOrcamento() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (p: ParametroOrcamento & { motivo: string }) => {
      const { error } = await supabase.rpc('comercial_parametro_orcamento_definir', {
        p_validade_dias: p.validade_dias,
        p_pedido_minimo: p.pedido_minimo,
        p_pedido_minimo_modo: p.pedido_minimo_modo,
        p_motivo: p.motivo,
        p_alteracao_aprovacao_horas: p.alteracao_aprovacao_horas,
        p_alteracao_aprovacao_modo: p.alteracao_aprovacao_modo,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CHAVE });
      toast.success('Regras do orçamento atualizadas');
    },
    onError: (e: Error) =>
      toast.error(
        e.message.includes('not_authorized')
          ? 'Só o Coordenador Comercial ou a gestão alteram estas regras'
          : 'Não foi possível salvar as regras do orçamento'
      ),
  });
}
