import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

/**
 * `supabase.rpc` devolve `Json` e as RPCs de alcada respondem objeto. Falha de forma
 * explicita em vez de `as unknown as T`, que o lint do repo barra.
 */
function lerRespostaRpc<T extends object>(data: unknown): T {
  if (data === null || typeof data !== 'object') {
    throw new Error('Resposta inesperada do servidor');
  }
  return data as T;
}

/**
 * Alcada de desconto (TAREFA do coordenador 14/12/2026).
 *
 * Quem manda e o banco: `comercial_alcada_*` e `comercial_desconto_*`. O front so
 * le e chama as RPCs — a regra (padrao 10%, excecao por vendedor, trava do
 * orcamento, prazo de 2h uteis, registro append-only) nao e reimplementada aqui.
 */

export interface AlcadaVigente {
  percentual: number;
  origem: 'padrao' | 'geral' | 'vendedor' | string;
  alcada_id: string | null;
  vigencia_inicio: string | null;
  vigencia_fim: string | null;
}

export interface AlcadaLinha {
  id: string;
  salesperson_id: string | null;
  percentual: number;
  vigencia_inicio: string;
  vigencia_fim: string | null;
  motivo: string | null;
  criado_por: string | null;
  criado_em: string;
}

/** Linha em vigor ou agendada. `vigente` segue a regra do banco (CURRENT_DATE, UTC). */
export interface AlcadaAtiva extends AlcadaLinha {
  vigente: boolean;
}

export interface AlcadaHistoricoLinha {
  id: string;
  alcada_id: string;
  acao: 'criada' | 'alterada' | 'encerrada' | 'exclusao_recusada' | string;
  vendedor: string;
  percentual: number | null;
  percentual_anterior: number | null;
  vigencia_inicio: string | null;
  vigencia_fim: string | null;
  motivo: string | null;
  ator: string | null;
  registrado_em: string;
}

export interface FilaDescontoLinha {
  request_id: string;
  quote_id: string | null;
  orcamento: string | null;
  cliente: string | null;
  vendedor: string | null;
  status: string;
  percentual_pedido: number | null;
  percentual_concedido: number | null;
  alcada_percentual: number | null;
  alcada_origem: string | null;
  valor_original: number | null;
  valor_pedido: number | null;
  custo_total: number | null;
  margem_valor: number | null;
  margem_percentual: number | null;
  abaixo_de_2x_custo: boolean | null;
  justificativa: string | null;
  solicitado_em: string;
  expira_em: string | null;
  horas_restantes: number | null;
  decidido_em: string | null;
}

export interface AvaliacaoDesconto {
  quote_id: string;
  alcada_percentual: number;
  alcada_origem: string;
  percentual: number;
  valor_original: number;
  valor_desconto: number;
  valor_liquido: number;
  dentro_da_alcada: boolean;
  precisa_aprovacao: boolean;
  excede_em: number;
  custo_disponivel: boolean;
  custo_total?: number | null;
  margem_valor?: number | null;
  margem_percentual?: number | null;
  abaixo_de_2x_custo?: boolean;
}

export function useAlcadasVigentes() {
  return useQuery({
    queryKey: ['alcada-desconto', 'vigentes'],
    queryFn: async (): Promise<AlcadaAtiva[]> => {
      // Mesma data que comercial_alcada_vigente compara no banco.
      const hoje = new Date().toISOString().slice(0, 10);
      const { data, error } = await supabase
        .from('comercial_alcada_desconto')
        .select(
          'id, salesperson_id, percentual, vigencia_inicio, vigencia_fim, motivo, criado_por, criado_em'
        )
        // Alcada temporaria (com data "Ate") continua em vigor ate vencer.
        .or(`vigencia_fim.is.null,vigencia_fim.gte.${hoje}`)
        .order('vigencia_inicio', { ascending: false });
      if (error) throw error;
      return ((data ?? []) as AlcadaLinha[]).map(linha => ({
        ...linha,
        vigente: linha.vigencia_inicio <= hoje,
      }));
    },
  });
}

export function useHistoricoAlcada(limite = 50) {
  return useQuery({
    queryKey: ['alcada-desconto', 'historico', limite],
    queryFn: async (): Promise<AlcadaHistoricoLinha[]> => {
      const { data, error } = await supabase.rpc('comercial_alcada_historico', {
        p_limite: limite,
      });
      if (error) throw error;
      return (data ?? []) as AlcadaHistoricoLinha[];
    },
  });
}

export function useDefinirAlcada() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      percentual: number;
      salespersonId?: string | null;
      motivo?: string | null;
      vigenciaInicio?: string | null;
      vigenciaFim?: string | null;
    }) => {
      const { data, error } = await supabase.rpc('comercial_alcada_definir', {
        p_percentual: input.percentual,
        p_salesperson_id: input.salespersonId ?? undefined,
        p_vigencia_inicio: input.vigenciaInicio ?? undefined,
        p_vigencia_fim: input.vigenciaFim ?? undefined,
        p_motivo: input.motivo ?? undefined,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alcada-desconto'] });
      toast.success('Alcada atualizada — a anterior fica registrada no historico');
    },
    onError: error => {
      const mensagem = error instanceof Error ? error.message : String(error);
      toast.error(
        mensagem.includes('alcada_vigencia_sobreposta')
          ? 'Ja existe uma alcada valida nesse periodo'
          : `Nao foi possivel salvar a alcada: ${mensagem}`
      );
    },
  });
}

export function useEncerrarAlcada() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: string; vigenciaFim: string; motivo?: string }) => {
      // O UPDATE direto nesta tabela afeta 0 linhas e NAO devolve erro: a RLS
      // so tem policy de SELECT, entao nenhuma linha e elegivel para UPDATE. O
      // toast de sucesso mentia e a alcada continuava vigente. A RPC
      // comercial_alcada_encerrar cobra pode_aprovar_comercial(), carimba a
      // vigencia e deixa o gatilho gravar 'encerrada' no historico.
      // `as never`: types.ts so conhece a RPC depois do types-sync.
      const { data, error } = await supabase.rpc(
        'comercial_alcada_encerrar' as never,
        {
          p_id: input.id,
          p_vigencia_fim: input.vigenciaFim,
          p_motivo: input.motivo ?? null,
        } as never
      );
      if (error) throw error;
      // Sem linha de volta nao houve encerramento — o toast nao pode dizer que houve.
      if (!data) throw new Error('alcada_nao_encerrada');
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alcada-desconto'] });
      toast.success('Alcada encerrada — nada foi excluido');
    },
    onError: error => {
      toast.error(
        `Nao foi possivel encerrar: ${error instanceof Error ? error.message : String(error)}`
      );
    },
  });
}

export function useFilaDesconto(status: string = 'pending') {
  return useQuery({
    queryKey: ['alcada-desconto', 'fila', status],
    queryFn: async (): Promise<FilaDescontoLinha[]> => {
      const { data, error } = await supabase.rpc('comercial_desconto_fila', {
        p_status: status,
      });
      if (error) throw error;
      return (data ?? []) as FilaDescontoLinha[];
    },
  });
}

export function useSolicitarDesconto() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      quoteId: string;
      percentual: number;
      justificativa?: string | null;
      custoTotal?: number | null;
      valorOriginal?: number | null;
    }) => {
      const { data, error } = await supabase.rpc('comercial_desconto_solicitar', {
        p_quote_id: input.quoteId,
        p_percentual: input.percentual,
        p_justificativa: input.justificativa ?? undefined,
        p_custo_total: input.custoTotal ?? undefined,
        p_valor_original: input.valorOriginal ?? undefined,
      });
      if (error) throw error;
      return lerRespostaRpc<
        {
          status: string;
          request_id?: string;
        } & AvaliacaoDesconto
      >(data);
    },
    onSuccess: data => {
      queryClient.invalidateQueries({ queryKey: ['alcada-desconto'] });
      toast.success(
        data.status === 'pendente'
          ? 'Pedido enviado ao Coordenador Comercial (prazo de 2h uteis)'
          : 'Desconto dentro da alcada — nao precisa de aprovacao'
      );
    },
    onError: error => {
      toast.error(
        `Nao foi possivel pedir aprovacao: ${error instanceof Error ? error.message : String(error)}`
      );
    },
  });
}

export function useDecidirDesconto() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      requestId: string;
      decisao: 'approved' | 'rejected';
      comentario?: string | null;
      margemExibida?: number | null;
      percentualConcedido?: number | null;
    }) => {
      const { data, error } = await supabase.rpc('comercial_desconto_decidir', {
        p_request_id: input.requestId,
        p_decisao: input.decisao,
        p_comentario: input.comentario ?? undefined,
        p_margem_exibida: input.margemExibida ?? undefined,
        p_percentual_concedido: input.percentualConcedido ?? undefined,
      });
      if (error) throw error;
      return lerRespostaRpc<{
        request_id: string;
        status: string;
        quote_id: string | null;
        percentual_concedido: number | null;
        abaixo_de_2x_custo: boolean | null;
      }>(data);
    },
    onSuccess: data => {
      queryClient.invalidateQueries({ queryKey: ['alcada-desconto'] });
      queryClient.invalidateQueries({ queryKey: ['quotes'] });
      toast.success(
        data.status === 'approved'
          ? `Desconto de ${data.percentual_concedido ?? 0}% liberado no orcamento`
          : data.status === 'rejected'
            ? 'Pedido recusado — o orcamento continua travado'
            : `Pedido encerrado como ${data.status}`
      );
    },
    onError: error => {
      toast.error(
        `Decisao nao registrada: ${error instanceof Error ? error.message : String(error)}`
      );
    },
  });
}

/** Avaliacao sem custo: e o que o vendedor pode ver (sem margem). */
export function useAvaliarDescontoVendedor() {
  return useMutation({
    mutationFn: async (input: { quoteId: string; percentual: number }) => {
      const { data, error } = await supabase.rpc('comercial_desconto_avaliar_vendedor', {
        p_quote_id: input.quoteId,
        p_percentual: input.percentual,
      });
      if (error) throw error;
      return lerRespostaRpc<AvaliacaoDesconto>(data);
    },
  });
}
