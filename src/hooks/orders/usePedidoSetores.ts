import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { mensagemDaRecusa } from '@/hooks/orders/useEnvioParcial';

/**
 * Dados que Compras, Financeiro, Arte e Logística recebem quando o pedido é formalizado
 * (aviso `pedido.formalizado` v2). O banco diz o que falta e publica sozinho quando fecha.
 */
export const TIPOS_DE_PEDIDO = {
  padrao: 'Padrão',
  evento: 'Evento',
  urgente: 'Urgente',
  amostra: 'Amostra',
  reposicao: 'Reposição',
} as const;

export const FALTAS: Record<string, string> = {
  empresa: 'Empresa do Singu: refaça o orçamento no Promo Gifts escolhendo o cliente',
  contato: 'Contato do Singu: escolha quem deu o aceite no orçamento do Promo Gifts',
  vendedor: 'Vendedor ligado ao Departamento Pessoal (o RH confere o e-mail corporativo)',
  prova_do_aceite: 'E-mail do cliente aprovando o orçamento',
  razao_social: 'Razão social de faturamento',
  cnpj: 'CNPJ de faturamento',
  prazo: 'Prazo de entrega avaliado',
  data_evento: 'Data do evento do cliente',
  itens: 'Itens do pedido',
  item_sem_produto: 'Produto do Promo Gifts em todos os itens',
  fornecimento: 'Liso ou fabricado em cada item',
  endereco_entrega: 'Endereço de entrega completo',
  total_nao_confere:
    'Itens que somem o total do pedido (confira quantidade e preço; use a alteração de pedido)',
  divisao_por_endereco: 'Quanto de cada item vai para cada endereço',
};

export type Entrega = {
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cidade?: string;
  uf?: string;
  cep?: string;
  itens?: { champions_item_id: string; quantidade: number }[];
  [campo: string]: Json | undefined;
};

export type PedidoSetores = {
  formalizado: boolean;
  cancelado: boolean;
  enviado_em: string | null;
  faltas: string[];
  tipo: keyof typeof TIPOS_DE_PEDIDO;
  razao_social: string | null;
  cnpj: string | null;
  inscricao_estadual: string | null;
  condicao_pagamento: string | null;
  data_evento: string | null;
  sem_evento: boolean;
  entregas: Entrega[];
  itens: {
    id: string;
    nome: string;
    quantidade: number;
    fornecimento: 'liso' | 'fabricado' | null;
    tem_produto: boolean;
    pessoas: PessoaDoKit[];
    grade_tamanhos: string | null;
  }[];
};

/** Nome, modelo e tamanho de uma pessoa do kit personalizado. */
export type PessoaDoKit = {
  nome: string;
  modelo?: string | null;
  tamanho?: string | null;
};

export type DadosParaGravar = {
  tipo: string;
  razao_social: string;
  cnpj: string;
  inscricao_estadual: string;
  condicao_pagamento: string;
  data_evento: string | null;
  sem_evento: boolean;
  entregas: Entrega[];
  itens: {
    id: string;
    fornecimento: string;
    pessoas?: PessoaDoKit[];
    grade_tamanhos?: string | null;
  }[];
};

const chave = (pedidoId: string) => ['pedido-setores', pedidoId] as const;

export function usePedidoSetores(pedidoId: string) {
  return useQuery({
    queryKey: chave(pedidoId),
    queryFn: async () => {
      const { data, error } = await supabase.rpc('pedido_setores_ler', {
        p_order_id: pedidoId,
      });
      if (error) throw error;
      return data as PedidoSetores;
    },
  });
}

export function useGravarPedidoSetores(pedidoId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (dados: DadosParaGravar) => {
      const { data, error } = await supabase.rpc('pedido_setores_gravar', {
        p_order_id: pedidoId,
        p_dados: dados,
      });
      if (error) throw error;
      return data as PedidoSetores;
    },
    onSuccess: dados => {
      qc.setQueryData(chave(pedidoId), dados);
      toast.success(
        dados.enviado_em ? 'Pedido completo: enviado aos setores.' : 'Dados guardados.'
      );
    },
    onError: e =>
      toast.error(mensagemDaRecusa(e, 'Não foi possível guardar os dados do pedido.')),
  });
}
