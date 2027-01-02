import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { parseRow, parseRows, toJson } from '@/lib/supabase/parseRows';
import { toast } from 'sonner';
import { mensagemDaRecusa } from '@/hooks/orders/useEnvioParcial';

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

/**
 * Linha da trilha append-only de uma exceção comercial. É escrita pelo trigger
 * `trg_comercial_excecao_historico` (`registrar_historico_excecao()`) a cada UPDATE ou
 * DELETE em `comercial_excecao`, e `trg_comercial_excecao_historico_append_only` recusa
 * editar ou apagar a linha depois. `autor` é resolvido a partir de `por`
 * (`salespeople.auth_user_id`) porque o cliente não enxerga `auth.users`.
 */
export interface HistoricoExcecao {
  id: string;
  excecao_id: string;
  acao: 'decidida' | 'alterada' | 'excluida';
  antes: Record<string, unknown> | null;
  depois: Record<string, unknown> | null;
  por: string | null;
  em: string;
  autor: string | null;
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

      const versoes = parseRows<PoliticaVersao>(versoesRes.data ?? []);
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
        .update({ regras: toJson(regras) })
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

export interface PontualidadeResumo {
  periodo_dias: number;
  pedidos: number;
  no_prazo: number;
  atrasados: number;
  em_aberto: number;
  a_confirmar: number;
  pct_no_prazo: number | null;
  atraso_medio_uteis: number | null;
  fornecedores: {
    fornecedor: string;
    pedidos: number;
    no_prazo: number;
    atraso_medio: number | null;
  }[];
  excecoes: Record<string, number>;
}

export function usePainelPontualidade(dias = 180) {
  return useQuery({
    queryKey: ['prazo-pontualidade', dias],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('prazo_pontualidade_painel', {
        _dias: dias,
      });
      if (error) throw error;
      const resumo = parseRow<PontualidadeResumo>(data);
      if (!resumo) throw new Error('Painel de pontualidade sem resposta');
      return resumo;
    },
  });
}

export interface PeriodoPico {
  id: string;
  nome: string;
  inicio: string;
  fim: string;
  folga_dias: number;
  ativo: boolean;
}

export function usePeriodosPico() {
  return useQuery({
    queryKey: ['comercial-periodo-pico'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('comercial_periodo_pico')
        .select('id, nome, inicio, fim, folga_dias, ativo')
        .order('inicio', { ascending: false });
      if (error) throw error;
      return (data ?? []) as PeriodoPico[];
    },
  });
}

export function useSalvarPeriodoPico() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (p: Omit<PeriodoPico, 'id'> & { id?: string }) => {
      const { error } = await supabase
        .from('comercial_periodo_pico')
        .upsert({ ...p, id: p.id ?? undefined }, { onConflict: 'id' });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['comercial-periodo-pico'] }),
  });
}

export interface ExcecaoComercial {
  id: string;
  tipo: 'frete' | 'prazo' | 'desconto' | 'pedido_minimo';
  referencia_id: string | null;
  /** Só em `pedido_minimo`: valor do orçamento quando a exceção foi pedida. */
  valor_referencia?: number | null;
  /** Só na fila de pedido mínimo, que vem de `pedido_minimo_fila`. */
  numero?: string | null;
  cliente?: string | null;
  pode_decidir?: boolean;
  motivo: string;
  decisao: 'pendente' | 'aprovada' | 'recusada' | null;
  decidido_em: string | null;
  observacao: string | null;
  created_at: string;
}

const COLUNAS_DA_EXCECAO =
  'id, tipo, referencia_id, motivo, decisao, decidido_em, observacao, created_at';

/**
 * A Coordenação do Financeiro não lê orçamento nem cliente pela RLS: número, cliente e
 * valor vêm da função do banco, que também diz se esta pessoa pode decidir cada linha.
 */
async function buscarFilaDoPedidoMinimo(): Promise<ExcecaoComercial[]> {
  const { data, error } = await supabase.rpc('pedido_minimo_fila' as never);
  if (error) throw error;
  type Linha = Omit<ExcecaoComercial, 'tipo' | 'referencia_id' | 'valor_referencia'> & {
    quote_id: string | null;
    valor: number | null;
  };
  return parseRows<Linha>(data ?? []).map(({ quote_id, valor, ...linha }) => ({
    ...linha,
    tipo: 'pedido_minimo',
    referencia_id: quote_id,
    valor_referencia: valor,
  }));
}

export function useExcecoes(tipo: 'frete' | 'prazo' | 'pedido_minimo') {
  return useQuery({
    queryKey: ['comercial-excecoes', tipo],
    queryFn: async () => {
      if (tipo === 'pedido_minimo') return buscarFilaDoPedidoMinimo();
      const { data, error } = await supabase
        .from('comercial_excecao')
        .select(COLUNAS_DA_EXCECAO)
        .eq('tipo', tipo)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return parseRows<ExcecaoComercial>(data ?? []);
    },
  });
}

export function useDecidirExcecao() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      decisao,
      observacao,
    }: {
      id: string;
      decisao: 'aprovada' | 'recusada';
      observacao?: string;
    }) => {
      const { error } = await supabase
        .from('comercial_excecao')
        .update({
          decisao,
          decidido_em: new Date().toISOString(),
          observacao: observacao ?? null,
        })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['comercial-excecoes'] });
      qc.invalidateQueries({ queryKey: ['prazo-pontualidade'] });
    },
    onError: e =>
      toast.error(mensagemDaRecusa(e, 'Não foi possível registrar a decisão.')),
  });
}

/**
 * Trilha de uma exceção comercial, do mais recente para o mais antigo.
 *
 * A policy `comercial_excecao_historico_select` já libera a leitura para quem gere a
 * política comercial e para o próprio solicitante da exceção; até esta entrega nenhuma
 * tela consumia a tabela, então decisão e alteração ficavam registradas e invisíveis.
 */
export function useHistoricoDaExcecao(excecaoId: string | null) {
  return useQuery({
    queryKey: ['comercial-excecao-historico', excecaoId],
    enabled: Boolean(excecaoId),
    queryFn: async (): Promise<HistoricoExcecao[]> => {
      const { data, error } = await supabase
        .from('comercial_excecao_historico')
        .select('id, excecao_id, acao, antes, depois, por, em')
        .eq('excecao_id', excecaoId as string)
        .order('em', { ascending: false })
        .limit(100);
      if (error) throw error;

      const linhas = parseRows<Omit<HistoricoExcecao, 'autor'>>(data ?? []);
      const autores = [
        ...new Set(linhas.map(l => l.por).filter((v): v is string => Boolean(v))),
      ];
      const nomePorAuthId = new Map<string, string>();
      if (autores.length > 0) {
        const { data: pessoas, error: erroPessoas } = await supabase
          .from('salespeople')
          .select('auth_user_id, name')
          .in('auth_user_id', autores);
        // Nome é enfeite: sem ele a trilha ainda vale, então o erro não derruba a query.
        if (!erroPessoas) {
          for (const pessoa of pessoas ?? []) {
            if (pessoa.auth_user_id) nomePorAuthId.set(pessoa.auth_user_id, pessoa.name);
          }
        }
      }

      return linhas.map(l => ({
        ...l,
        autor: l.por ? (nomePorAuthId.get(l.por) ?? null) : null,
      }));
    },
  });
}
