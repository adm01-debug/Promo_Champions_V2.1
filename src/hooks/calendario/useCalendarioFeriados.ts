/**
 * Camada de dados do calendário de feriados (`calendario_feriado`).
 *
 * A tabela alimenta `eh_dia_util`, `dias_uteis_somar/subtrair/entre`,
 * `prazo_politica_avaliar` e `pedido_prazo_registrar` — ou seja, todo prazo em dias
 * úteis e a pontualidade do pedido. Até esta entrega nenhuma tela lia ou escrevia nela.
 *
 * Leitura é aberta a autenticados (policy `calendario_feriado_select`); escrita é de
 * admin/gestor (policy `calendario_feriado_write`). A importação em lote vai pela RPC
 * `calendario_feriado_importar`, que faz upsert por (data, uf).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { feriadosNacionaisDoAno } from '@/lib/calendario/feriadosNacionais';
import type { TableRow } from '@/lib/supabase/typed-payloads';

export type FeriadoRow = TableRow<'calendario_feriado'>;

/** Origem gravada quando o feriado nasce da importação nacional da tela. */
export const ORIGEM_NACIONAL = 'calendario_base';
/** Origem gravada quando o gestor cadastra um feriado à mão (recesso, data regional). */
export const ORIGEM_MANUAL = 'gestao_comercial';

export const FERIADOS_KEYS = {
  todos: ['calendario-feriado'] as const,
  porAno: (ano: number) => ['calendario-feriado', ano] as const,
};

function mensagemDeErro(error: unknown): string {
  const msg =
    error instanceof Error ? error.message : (error as { message?: string })?.message;
  return msg ? `: ${msg}` : '';
}

function useInvalidarFeriados() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: FERIADOS_KEYS.todos });
  };
}

/** Feriados de um ano civil, do mais antigo para o mais recente. */
export function useFeriadosDoAno(ano: number) {
  return useQuery({
    queryKey: FERIADOS_KEYS.porAno(ano),
    queryFn: async (): Promise<FeriadoRow[]> => {
      const { data, error } = await supabase
        .from('calendario_feriado')
        .select('*')
        .gte('data', `${ano}-01-01`)
        .lte('data', `${ano}-12-31`)
        .order('data', { ascending: true })
        .limit(500);
      if (error) throw error;
      return (data ?? []) as FeriadoRow[];
    },
  });
}

/**
 * Quantos feriados existem por ano, para a tela avisar de qual ano em diante o
 * calendário está vazio (prazo em dias úteis passa a contar feriado como dia útil).
 */
export function useCoberturaDoCalendario() {
  return useQuery({
    queryKey: [...FERIADOS_KEYS.todos, 'cobertura'],
    queryFn: async (): Promise<Record<number, number>> => {
      const { data, error } = await supabase
        .from('calendario_feriado')
        .select('data')
        .order('data', { ascending: true })
        .limit(5000);
      if (error) throw error;
      const porAno: Record<number, number> = {};
      for (const linha of data ?? []) {
        const ano = Number(String(linha.data).slice(0, 4));
        if (!Number.isFinite(ano)) continue;
        porAno[ano] = (porAno[ano] ?? 0) + 1;
      }
      return porAno;
    },
    staleTime: 5 * 60_000,
  });
}

export interface FeriadoInput {
  id?: string;
  data: string;
  nome: string;
  /** `null` = feriado nacional; sigla de 2 letras = feriado só daquela UF. */
  uf: string | null;
}

export function useSalvarFeriado() {
  const invalidar = useInvalidarFeriados();
  return useMutation({
    mutationFn: async ({ id, ...campos }: FeriadoInput) => {
      const payload = {
        data: campos.data,
        nome: campos.nome.trim(),
        uf: campos.uf ? campos.uf.toUpperCase() : null,
        origem: ORIGEM_MANUAL,
      };
      const { error } = id
        ? await supabase.from('calendario_feriado').update(payload).eq('id', id)
        : await supabase.from('calendario_feriado').insert(payload);
      if (error) throw error;
    },
    onSuccess: (_d, v) => {
      invalidar();
      toast.success(v.id ? 'Feriado atualizado' : 'Feriado cadastrado');
    },
    onError: e => toast.error(`Não foi possível salvar o feriado${mensagemDeErro(e)}`),
  });
}

export function useExcluirFeriado() {
  const invalidar = useInvalidarFeriados();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('calendario_feriado').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidar();
      toast.success('Feriado removido');
    },
    onError: e => toast.error(`Não foi possível remover o feriado${mensagemDeErro(e)}`),
  });
}

/**
 * Importa os 13 feriados nacionais do ano pela RPC (upsert por data+UF, então
 * reimportar um ano já preenchido não duplica).
 */
export function useImportarFeriadosNacionais() {
  const invalidar = useInvalidarFeriados();
  return useMutation({
    mutationFn: async (ano: number): Promise<number> => {
      const feriados = feriadosNacionaisDoAno(ano).map(f => ({
        data: f.data,
        nome: f.nome,
        uf: null,
      }));
      const { data, error } = await supabase.rpc('calendario_feriado_importar', {
        _feriados: feriados,
        _origem: ORIGEM_NACIONAL,
      });
      if (error) throw error;
      return Number(data ?? 0);
    },
    onSuccess: total => {
      invalidar();
      toast.success(`${total} feriados nacionais importados`);
    },
    onError: e =>
      toast.error(`Não foi possível importar os feriados${mensagemDeErro(e)}`),
  });
}
