import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { toast } from 'sonner';

export type PoliticaTipo = 'frete' | 'prazo';

export interface PoliticaCondicao {
  campo: string;
  op: string;
  valor?: string;
  de?: string;
  ate?: string;
  valores?: string[];
}

export interface PoliticaRegra {
  ordem: number;
  nome: string;
  condicoes: PoliticaCondicao[];
  saidas: Record<string, string | number | boolean | null>;
}

export interface PoliticaVersao {
  id: string;
  politica_id: string;
  tipo: PoliticaTipo;
  numero: number;
  situacao: 'rascunho' | 'publicada' | 'arquivada';
  vigencia_inicio: string | null;
  vigencia_fim: string | null;
  regras: PoliticaRegra[];
  publicada_em: string | null;
  created_at: string;
}

export interface Politica {
  id: string;
  tipo: PoliticaTipo;
  nome: string;
  situacao: string;
  versoes: PoliticaVersao[];
}

export interface AvaliacaoComercial {
  id: string;
  tipo: PoliticaTipo;
  referencia_id: string | null;
  regra_indice: number | null;
  resultado: Record<string, unknown>;
  created_at: string;
}

export const OPERADORES = [
  { valor: 'igual', rotulo: 'igual a' },
  { valor: 'diferente', rotulo: 'diferente de' },
  { valor: 'maior', rotulo: 'maior que' },
  { valor: 'maior_igual', rotulo: 'maior ou igual a' },
  { valor: 'menor', rotulo: 'menor que' },
  { valor: 'menor_igual', rotulo: 'menor ou igual a' },
  { valor: 'entre', rotulo: 'entre' },
  { valor: 'na_lista', rotulo: 'está na lista' },
] as const;

export function usePoliticas(tipo: PoliticaTipo) {
  return useQuery({
    queryKey: ['comercial-politicas', tipo],
    queryFn: async (): Promise<Politica[]> => {
      const [politicasRes, versoesRes] = await Promise.all([
        supabase
          .from('comercial_politica')
          .select('id, tipo, nome, situacao')
          .eq('tipo', tipo)
          .order('nome'),
        supabase
          .from('comercial_politica_versao')
          .select(
            'id, politica_id, tipo, numero, situacao, vigencia_inicio, vigencia_fim, regras, publicada_em, created_at'
          )
          .eq('tipo', tipo)
          .order('numero', { ascending: false }),
      ]);
      if (politicasRes.error) throw politicasRes.error;
      if (versoesRes.error) throw versoesRes.error;

      const versoes = (versoesRes.data ?? []) as unknown as PoliticaVersao[];
      return (politicasRes.data ?? []).map(p => ({
        ...p,
        versoes: versoes.filter(v => v.politica_id === p.id),
      })) as Politica[];
    },
    staleTime: 60_000,
  });
}

export function useSalvarRegras() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      versaoId,
      regras,
    }: {
      versaoId: string;
      regras: PoliticaRegra[];
    }) => {
      const { error } = await supabase
        .from('comercial_politica_versao')
        .update({ regras: regras as unknown as Json })
        .eq('id', versaoId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['comercial-politicas'] });
      toast.success('Regras salvas no rascunho');
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useNovaVersao() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (politicaId: string) => {
      const { data, error } = await supabase.rpc('comercial_politica_nova_versao', {
        _politica_id: politicaId,
      });
      if (error) throw error;
      return data as string;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['comercial-politicas'] });
      toast.success('Nova versão criada — a publicada continua valendo');
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function usePublicarVersao() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (versaoId: string) => {
      const { error } = await supabase.rpc('comercial_politica_publicar', {
        _versao_id: versaoId,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['comercial-politicas'] });
      toast.success('Versão publicada');
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useAvaliacoesRecentes(tipo: PoliticaTipo, limite = 20) {
  return useQuery({
    queryKey: ['comercial-avaliacoes', tipo, limite],
    queryFn: async (): Promise<AvaliacaoComercial[]> => {
      const { data, error } = await supabase
        .from('comercial_politica_avaliacao')
        .select('id, tipo, referencia_id, regra_indice, resultado, created_at')
        .eq('tipo', tipo)
        .order('created_at', { ascending: false })
        .limit(limite);
      if (error) throw error;
      return (data ?? []) as AvaliacaoComercial[];
    },
    staleTime: 60_000,
  });
}

export function useSimularFrete() {
  return useMutation({
    mutationFn: async (fatos: Json) => {
      const { data, error } = await supabase.rpc('frete_politica_simular', {
        _fatos: fatos,
      });
      if (error) throw error;
      return data as Record<string, unknown>;
    },
  });
}

export function useSimularPrazo() {
  return useMutation({
    mutationFn: async (fatos: Json) => {
      const { data, error } = await supabase.rpc('prazo_politica_simular', {
        _fatos: fatos,
      });
      if (error) throw error;
      return data as Record<string, unknown>;
    },
  });
}
