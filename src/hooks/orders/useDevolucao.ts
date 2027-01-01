import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

/**
 * Devolucao ou troca do cliente (E491). A regra toda vive nas funcoes
 * `devolucao_*`; aqui so se chama e se mostra.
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
  caso_id: string;
  numero: string;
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
}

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
  return (
    /^\[[A-Z_]+\]\s*(.+)$/s.exec(msg)?.[1] ??
    'Não foi possível concluir. Atualize a página e tente de novo.'
  );
}

/** Casos que a pessoa pode ver; com pedido, so os daquele pedido. */
export function useCasosDevolucao(orderId?: string) {
  return useQuery({
    queryKey: [...CHAVE, 'lista', orderId ?? 'todos'],
    queryFn: async (): Promise<CasoDevolucao[]> => {
      const { data, error } = await supabase.rpc(
        'devolucao_listar',
        orderId ? { p_order_id: orderId } : {}
      );
      if (error) throw error;
      return (data ?? []) as CasoDevolucao[];
    },
  });
}

/** Caso completo com as tres frentes e o historico. */
export function useCasoDevolucao(casoId: string | undefined) {
  return useQuery({
    queryKey: [...CHAVE, 'detalhe', casoId ?? ''],
    enabled: !!casoId,
    queryFn: async (): Promise<CasoDevolucao | null> => {
      const { data, error } = await supabase.rpc('devolucao_detalhar', { p_caso_id: casoId });
      if (error) throw error;
      const linhas = (data ?? []) as CasoDevolucao[];
      return linhas[0] ?? null;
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

/** Itens do pedido escolhido, com o maximo que pode ser devolvido em cada um. */
export function useItensDoPedido(orderId: string | undefined) {
  return useQuery({
    queryKey: [...CHAVE, 'itens', orderId ?? ''],
    enabled: !!orderId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('order_items')
        .select('id, product_name, quantity')
        .eq('order_id', orderId)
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
  chaveEnvio: string;
}

export function useAbrirDevolucao() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: AberturaDeCaso): Promise<CasoDevolucao> => {
      const { data, error } = await supabase.rpc('devolucao_abrir', {
        p_order_id: v.orderId,
        p_tipo: v.tipo,
        p_itens: v.itens,
        p_motivo: v.motivo,
        p_chave_envio: v.chaveEnvio,
      });
      if (error) throw error;
      return ((data ?? []) as CasoDevolucao[])[0];
    },
    onSuccess: () => toast.success('Caso registrado'),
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
      const { data, error } = await supabase.rpc('devolucao_mudar_situacao', {
        p_caso_id: v.casoId,
        p_frente: v.frente,
        p_para: v.para,
        p_versao: v.versao,
        ...(v.observacao ? { p_observacao: v.observacao } : {}),
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => toast.success('Situação atualizada'),
    onError: e => toast.error(textoDaRecusa(e)),
    onSettled: () => invalida(qc),
  });
}

/** Proxima acao natural de cada frente, para o botao principal. */
export function proximaAcao(situacao: SituacaoFrente): SituacaoFrente[] {
  if (situacao === 'pendente') return ['em_andamento', 'cancelada'];
  if (situacao === 'em_andamento') return ['concluida', 'cancelada'];
  return [];
}

export function rotuloDaAcao(situacao: SituacaoFrente): string {
  if (situacao === 'em_andamento') return 'Iniciar';
  if (situacao === 'concluida') return 'Concluir';
  return 'Cancelar';
}
