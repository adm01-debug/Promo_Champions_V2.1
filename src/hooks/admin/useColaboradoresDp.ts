import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { textoDaRecusa } from '@/hooks/orders/useAlteracaoPedido';

export interface ColaboradorDp {
  dp_colaborador_id: string;
  nome: string | null;
  email_corporativo: string | null;
  cargo: string | null;
  ativo: boolean;
  situacao: 'confirmado' | 'aguardando_par' | 'desligado_sem_par';
  login_id: string | null;
  vendedor_id: string | null;
  login_nome: string | null;
  sugestao_login_id: string | null;
  sugestao_vendedor_id: string | null;
  sugestao_nome: string | null;
  sugestao_forca: 'email' | 'nome' | null;
  confirmado_em: string | null;
}

export interface LoginSemPar {
  login_id: string | null;
  vendedor_id: string | null;
  nome: string | null;
  email: string | null;
  vendedor_ativo: boolean | null;
}

const CHAVE = ['colaboradores-dp'];

export function useColaboradoresDp() {
  const qc = useQueryClient();
  const pessoas = useQuery({
    queryKey: [...CHAVE, 'pessoas'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('colaborador_dp_listar');
      if (error) throw error;
      return data as ColaboradorDp[];
    },
  });
  const semPar = useQuery({
    queryKey: [...CHAVE, 'sem-par'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('colaborador_dp_sem_par');
      if (error) throw error;
      return data as LoginSemPar[];
    },
  });

  const comum = {
    onError: (e: unknown) => {
      toast.error(textoDaRecusa(e));
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: CHAVE }),
  };
  const confirmar = useMutation({
    mutationFn: async (v: {
      pessoa: string;
      vendedorId: string | null;
      loginId: string | null;
    }) => {
      const { data, error } = await supabase.rpc('colaborador_dp_confirmar', {
        p_dp_colaborador_id: v.pessoa,
        ...(v.vendedorId ? { p_vendedor_id: v.vendedorId } : {}),
        ...(v.loginId ? { p_login_id: v.loginId } : {}),
      });
      if (error) throw error;
      return data;
    },
    onSuccess: resposta => {
      if (resposta === 'bloqueado') {
        toast.success('Par confirmado. A pessoa está desligada: o acesso foi retirado.');
      } else if (resposta === 'unico_administrador') {
        toast.warning(
          'Par confirmado, mas o acesso continua: é o único administrador. Cadastre outro.'
        );
      } else {
        toast.success('Par confirmado.');
      }
    },
    ...comum,
  });
  const desfazer = useMutation({
    mutationFn: async (v: { pessoa: string; motivo: string }) => {
      const { error } = await supabase.rpc('colaborador_dp_desfazer', {
        p_dp_colaborador_id: v.pessoa,
        p_motivo: v.motivo,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Par desfeito. O acesso da pessoa não mudou.');
    },
    ...comum,
  });

  return { pessoas, semPar, confirmar, desfazer };
}
