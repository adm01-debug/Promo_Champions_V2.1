import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { parseRow, toJson } from '@/lib/supabase/parseRows';

/**
 * Devolução ou troca do cliente (E491). A regra toda vive nas funções
 * `devolucao_*`; aqui só se chama e se mostra.
 *
 * `as never` nas chamadas porque as funções são novas e `types.ts` só as
 * conhece depois do types-sync rodar no merge (mesmo motivo de
 * `useWebhookOutbox`).
 */
export const FRENTES = ['logistica', 'nota', 'reposicao'] as const;
export type Frente = (typeof FRENTES)[number];

export const ROTULO_FRENTE: Record<Frente, string> = {
  logistica: 'Logística',
  nota: 'Nota fiscal',
  reposicao: 'Reposição',
};

export type SituacaoFrente = 'pendente' | 'em_andamento' | 'concluida' | 'cancelada';
export type TipoCaso = 'devolucao' | 'troca';

export const ROTULO_SITUACAO: Record<SituacaoFrente, string> = {
  pendente: 'Pendente',
  em_andamento: 'Em andamento',
  concluida: 'Concluída',
  cancelada: 'Cancelada',
};

export const ROTULO_DESFECHO: Record<string, string> = {
  resolvida: 'Resolvida',
  recusada: 'Recusada',
  cancelada: 'Cancelada',
};

export interface ItemDoCaso {
  item_id: string;
  produto: string;
  quantidade: number;
}

export interface FrenteDoCaso {
  frente: Frente;
  situacao: SituacaoFrente;
  observacao: string | null;
  versao: number;
}

export interface HistoricoDoCaso {
  frente: Frente | null;
  de: string | null;
  para: string;
  quando: string;
  observacao: string | null;
}

export interface CasoDevolucao {
  id: string;
  order_id: string | null;
  numero: string;
  cliente: string | null;
  tipo: TipoCaso;
  situacao: string;
  desfecho: string | null;
  aberto_em: string;
  encerrado_em: string | null;
  motivo: string;
  vendedor: string | null;
  itens: ItemDoCaso[];
  frentes: FrenteDoCaso[];
  historico?: HistoricoDoCaso[];
  posso_mudar?: boolean;
}

/** O que `devolucao_abrir` devolve (o id do caso vem como `caso_id`). */
export interface CasoAberto {
  caso_id: string;
  numero: string;
  tipo: TipoCaso;
  situacao: string;
  desfecho: string | null;
  aberto_em: string;
  encerrado_em: string | null;
  motivo: string;
  vendedor: string | null;
  ja_existia: boolean;
  itens: ItemDoCaso[];
  frentes: FrenteDoCaso[];
  historico: HistoricoDoCaso[];
}

/** Codigos do contrato `devolucao.solicitada`, que os outros sistemas leem. */
export const MOTIVOS = {
  defeito_fabricacao: 'Defeito de fabricação',
  erro_gravacao: 'Erro na gravação',
  item_errado: 'Item errado',
  quantidade_errada: 'Quantidade errada',
  avaria_transporte: 'Avaria no transporte',
  atraso: 'Atraso na entrega',
  desistencia: 'Desistência do cliente',
  outro: 'Outro',
} as const;
export type MotivoCodigo = keyof typeof MOTIVOS;

export interface ItemParaAbrir {
  item_id: string;
  quantidade: number;
}

const CHAVE = ['devolucao'] as const;

/** As recusas do banco vem como "[CODIGO] texto": o texto e para o usuario. */
export function textoDaRecusa(e: unknown): string {
  const msg = (e as { message?: string } | null)?.message ?? '';
  if (msg.includes('not_authenticated')) return 'Entre na sua conta para continuar.';
  if (msg.includes('not_authorized')) return 'Você não tem permissão para isso.';
  const recusa = /^\[([A-Z_]+)\]\s*(.+)$/s.exec(msg);
  if (!recusa) {
    return 'Não foi possível concluir. Atualize a página e tente de novo.';
  }
  const [, codigo = '', texto = ''] = recusa;
  const conhecidas: Record<string, string> = {
    DESATUALIZADO:
      'Alguém atualizou este caso antes. Recarregue para ver a situação atual.',
    CASO_ENCERRADO: 'Este caso já foi encerrado.',
    CASO_ABERTO: 'Este pedido já tem um caso deste tipo em aberto.',
    TIPO_INVALIDO: 'Escolha devolução ou troca.',
    ITENS_OBRIGATORIOS: 'Informe a quantidade de pelo menos um item.',
    MOTIVO_OBRIGATORIO: 'Explique o motivo com pelo menos 5 letras.',
    MOTIVO_CODIGO_OBRIGATORIO: 'Escolha o tipo do motivo.',
    QUANTIDADE_JA_EM_CASO:
      'Parte desta quantidade já está em outro caso ou já foi devolvida.',
    ITEM_INVALIDO: 'Confira os itens e as quantidades do pedido.',
    CHAVE_EM_USO: 'Atualize a página e registre de novo.',
    PEDIDO_CANCELADO: 'Pedido cancelado não aceita devolução nem troca.',
    PEDIDO_NAO_ENCONTRADO: 'Pedido não encontrado ou não é seu.',
    CASO_NAO_ENCONTRADO: 'Caso não encontrado.',
    FRENTE_NAO_ENCONTRADA: 'Esta frente não existe neste caso.',
  };
  return conhecidas[codigo] ?? texto;
}

/** Casos que a pessoa pode ver; com pedido, so os daquele pedido. */
export function useCasosDevolucao(orderId?: string) {
  return useQuery({
    queryKey: [...CHAVE, 'lista', orderId ?? 'todos'],
    queryFn: async (): Promise<CasoDevolucao[]> => {
      const { data, error } = await supabase
        .rpc(
          'devolucao_listar' as never,
          (orderId ? { p_order_id: orderId } : {}) as never
        )
        .returns<CasoDevolucao[]>();
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** Caso completo com as tres frentes e o historico. */
export function useCasoDevolucao(casoId: string | undefined) {
  return useQuery({
    queryKey: [...CHAVE, 'detalhe', casoId ?? ''],
    enabled: !!casoId,
    queryFn: async (): Promise<CasoDevolucao | null> => {
      const { data, error } = await supabase
        .rpc('devolucao_detalhar' as never, { p_caso_id: casoId } as never)
        .returns<CasoDevolucao[]>();
      if (error) throw error;
      const linhas: CasoDevolucao[] = data ?? [];
      const linha = linhas[0];
      return linha ? { ...linha, id: linha.id || (casoId as string) } : null;
    },
  });
}

/** Pedidos que a pessoa pode ver, para escolher na abertura. */
export function usePedidosParaDevolucao() {
  return useQuery({
    queryKey: [...CHAVE, 'pedidos'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select('id, order_number, status, created_at, total')
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as {
        id: string;
        order_number: string;
        status: string;
        created_at: string;
        total: number | null;
      }[];
    },
  });
}

/** Itens do pedido escolhido, com o máximo que pode ser devolvido em cada um. */
export function useItensDoPedido(orderId: string | undefined) {
  return useQuery({
    queryKey: [...CHAVE, 'itens', orderId ?? ''],
    enabled: !!orderId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('order_items')
        .select('id, product_name, quantity')
        .eq('order_id', orderId as string)
        .eq('eh_frete', false)
        .order('product_name');
      if (error) throw error;
      return (data ?? []) as { id: string; product_name: string; quantity: number }[];
    },
  });
}

function invalida(qc: ReturnType<typeof useQueryClient>) {
  void qc.invalidateQueries({ queryKey: CHAVE });
  void qc.invalidateQueries({ queryKey: ['order'] });
}

export interface AberturaDeCaso {
  orderId: string;
  tipo: TipoCaso;
  itens: ItemParaAbrir[];
  motivo: string;
  motivoCodigo: MotivoCodigo;
  coletar: boolean;
  chaveEnvio: string;
}

export function useAbrirDevolucao() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: AberturaDeCaso): Promise<CasoAberto> => {
      const { data, error } = await supabase
        .rpc(
          'devolucao_abrir' as never,
          {
            p_order_id: v.orderId,
            p_tipo: v.tipo,
            p_itens: toJson(v.itens),
            p_motivo: v.motivo,
            p_chave_envio: v.chaveEnvio,
            p_motivo_codigo: v.motivoCodigo,
            p_coletar: v.coletar,
          } as never
        )
        .returns<CasoAberto[]>();
      if (error) throw error;
      const caso = data?.[0];
      if (!caso) throw new Error('O caso não foi registrado.');
      return caso;
    },
    onSuccess: caso =>
      toast.success(
        caso.ja_existia ? 'Este caso já estava registrado' : 'Caso registrado'
      ),
    onError: e => toast.error(textoDaRecusa(e)),
    onSettled: () => invalida(qc),
  });
}

export interface MudancaNaFrente {
  casoId: string;
  frente: Frente;
  para: SituacaoFrente;
  versao: number;
  observacao?: string | null;
}

export function useMudarSituacaoDaFrente() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: MudancaNaFrente) => {
      const { data, error } = await supabase
        .rpc(
          'devolucao_mudar_situacao' as never,
          {
            p_caso_id: v.casoId,
            p_frente: v.frente,
            p_para: v.para,
            p_versao: v.versao,
            p_observacao: v.observacao ?? null,
          } as never
        )
        .returns<Record<string, Json>>();
      if (error) throw error;
      return parseRow<{
        caso_id: string;
        frente: Frente;
        situacao: SituacaoFrente;
        situacao_caso: string;
        desfecho: string | null;
        versao: number;
      }>(data);
    },
    onSuccess: r => {
      if (r?.desfecho === 'cancelada' || r?.situacao_caso === 'cancelada') {
        toast.success('Frente cancelada: o caso foi encerrado');
      } else if (r?.desfecho === 'resolvida' || r?.situacao_caso === 'concluida') {
        toast.success('Todas as providências concluídas: caso resolvido');
      } else {
        toast.success('Situação atualizada');
      }
    },
    onError: e => toast.error(textoDaRecusa(e)),
    onSettled: () => invalida(qc),
  });
}

/** Próximo passo natural de cada frente; vazio quando ela é terminal. */
export function proximaAcao(situacao: SituacaoFrente): SituacaoFrente[] {
  if (situacao === 'pendente') return ['em_andamento'];
  if (situacao === 'em_andamento') return ['concluida'];
  return [];
}

export function rotuloDaAcao(situacao: SituacaoFrente): string {
  if (situacao === 'em_andamento') return 'Iniciar';
  if (situacao === 'concluida') return 'Concluir';
  return 'Cancelar frente';
}
