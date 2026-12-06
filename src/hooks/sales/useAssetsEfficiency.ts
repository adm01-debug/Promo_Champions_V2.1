import { useMemo } from 'react';
import { useQueries } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface MaterialParaEficiencia {
  id: string;
  title: string;
  category: string;
}

export interface EficienciaDeMaterial {
  assetId: string;
  titulo: string;
  categoria: string;
  visualizacoes: number;
  negociosInfluenciados: number;
  taxaDeGanhoPct: number;
  receitaInfluenciada: number;
}

export interface ResumoDeEficiencia {
  materiais: EficienciaDeMaterial[];
  negociosInfluenciados: number;
  receitaInfluenciada: number;
  materiaisComUso: number;
}

/** Quantos materiais entram na conta — uma chamada de RPC por material. */
export const LIMITE_DE_MATERIAIS = 20;

function numero(valor: unknown): number {
  const n = typeof valor === 'string' ? Number(valor) : valor;
  return typeof n === 'number' && Number.isFinite(n) ? n : 0;
}

export function mensagemDeErro(error: unknown): string {
  const bruto = (error as { message?: unknown })?.message;
  const texto = typeof bruto === 'string' ? bruto : '';
  if (/permission denied|row-level security/i.test(texto)) {
    return 'Você não tem permissão para ver a eficiência dos materiais.';
  }
  return 'Não foi possível calcular a eficiência dos materiais.';
}

export function resumir(linhas: (EficienciaDeMaterial | null)[]): ResumoDeEficiencia {
  const materiais = linhas
    .filter((linha): linha is EficienciaDeMaterial => linha !== null)
    .sort((a, b) => b.receitaInfluenciada - a.receitaInfluenciada);

  return {
    materiais,
    negociosInfluenciados: materiais.reduce(
      (soma, m) => soma + m.negociosInfluenciados,
      0
    ),
    receitaInfluenciada: materiais.reduce((soma, m) => soma + m.receitaInfluenciada, 0),
    materiaisComUso: materiais.filter(m => m.visualizacoes > 0).length,
  };
}

/**
 * Eficiência real de cada material, pela RPC calculate_asset_efficiency
 * (SECURITY INVOKER: respeita a RLS de sales e de asset_usage_logs).
 * Uma chamada por material, limitada a LIMITE_DE_MATERIAIS.
 */
export function useAssetsEfficiency(materiais: MaterialParaEficiencia[]) {
  const alvos = useMemo(() => materiais.slice(0, LIMITE_DE_MATERIAIS), [materiais]);

  const consultas = useQueries({
    queries: alvos.map(material => ({
      queryKey: ['asset-efficiency', material.id],
      staleTime: 5 * 60 * 1000,
      queryFn: async (): Promise<EficienciaDeMaterial> => {
        const { data, error } = await supabase.rpc('calculate_asset_efficiency', {
          _asset_id: material.id,
        });
        if (error) throw error;
        const linha = Array.isArray(data) ? data[0] : null;
        return {
          assetId: material.id,
          titulo: material.title,
          categoria: material.category,
          visualizacoes: numero(linha?.total_views),
          negociosInfluenciados: numero(linha?.deals_influenced),
          taxaDeGanhoPct: numero(linha?.win_rate_influenced),
          receitaInfluenciada: numero(linha?.total_revenue_influenced),
        };
      },
    })),
  });

  const isLoading = consultas.some(c => c.isLoading);
  const error = consultas.find(c => c.error)?.error ?? null;
  const dados = consultas.map(c => c.data ?? null);

  return {
    isLoading,
    error,
    resumo: resumir(dados),
    totalDeMateriais: materiais.length,
    materiaisConsultados: alvos.length,
  };
}
