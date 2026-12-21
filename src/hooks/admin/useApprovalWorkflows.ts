import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import type { TableInsert, TableUpdate } from '@/lib/supabase/typed-payloads';

export interface ApprovalWorkflow {
  id: string;
  name: string;
  workflow_type: string;
  description: string | null;
  threshold_amount: number | null;
  threshold_percentage: number | null;
  required_approvers: number;
  auto_approve_below: number | null;
  is_active: boolean;
  created_at: string;
}

export interface ApprovalRequest {
  id: string;
  workflow_id: string;
  requester_id: string;
  deal_id: string | null;
  deal_name: string | null;
  requested_value: number;
  original_value: number | null;
  discount_percentage: number | null;
  justification: string | null;
  status: string;
  current_level: number;
  expires_at: string | null;
  resolved_at: string | null;
  created_at: string;
}

export function useApprovalWorkflows() {
  return useQuery({
    queryKey: ['approval-workflows'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('approval_workflows')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as ApprovalWorkflow[];
    },
  });
}

export function useApprovalRequests(statusFilter?: string) {
  return useQuery({
    queryKey: ['approval-requests', statusFilter],
    queryFn: async () => {
      let query = supabase
        .from('approval_requests')
        .select('*')
        .order('created_at', { ascending: false });
      if (statusFilter && statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data as ApprovalRequest[];
    },
  });
}

export function useCreateApprovalRequest() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (params: {
      workflow_id: string;
      deal_id?: string;
      deal_name?: string;
      requested_value: number;
      original_value?: number;
      discount_percentage?: number;
      justification?: string;
    }) => {
      if (!user) throw new Error('Not authenticated');
      // A 20270105000000 revogou o INSERT direto em approval_requests (o
      // caminho do orcamento virou RPC) e este caminho generico ficou sem
      // porta de entrada: todo envio morria em "permission denied for table
      // approval_requests". A RPC approval_request_criar e a porta oficial —
      // ela grava requester_id = auth.uid() e o prazo de 7 dias no servidor.
      // `as never`: types.ts so conhece a RPC depois que o types-sync regenerar
      // o arquivo a partir do banco (padrao do repo para RPC recem-criada).
      const { data, error } = await supabase.rpc(
        'approval_request_criar' as never,
        {
          p_workflow_id: params.workflow_id,
          p_requested_value: params.requested_value,
          p_deal_id: params.deal_id ?? null,
          p_deal_name: params.deal_name ?? null,
          p_original_value: params.original_value ?? null,
          p_discount_percentage: params.discount_percentage ?? null,
          p_justification: params.justification ?? null,
        } as never
      );
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approval-requests'] });
      toast.success('Solicitação de aprovação enviada!');
    },
    onError: () => toast.error('Erro ao criar solicitação'),
  });
}

export function useDecideApproval() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (params: {
      request_id: string;
      decision: 'approved' | 'rejected';
      comments?: string;
    }) => {
      if (!user) throw new Error('Not authenticated');

      // Registra a decisão e só muda o status quando o quórum configurado no
      // workflow (approval_workflows.required_approvers) for atingido — a
      // regra em si vive no banco (decide_approval_request), não aqui.
      const { data, error } = await supabase.rpc(
        'decide_approval_request' as never,
        {
          p_request_id: params.request_id,
          p_decision: params.decision,
          p_comments: params.comments ?? null,
        } as never
      );
      if (error) throw error;
      return data as ApprovalRequest;
    },
    onSuccess: (updated, vars) => {
      queryClient.invalidateQueries({ queryKey: ['approval-requests'] });
      queryClient.invalidateQueries({ queryKey: ['approval-decisions'] });
      if (updated?.status === 'expired') {
        toast.error('Solicitação expirou antes da decisão ser registrada.');
      } else if (vars.decision === 'rejected') {
        toast.success('Rejeitado ❌');
      } else if (updated?.status === 'approved') {
        toast.success('Aprovado! ✅');
      } else {
        toast.success('Aprovação registrada — aguardando mais aprovadores.');
      }
    },
    onError: () => toast.error('Erro ao processar decisão'),
  });
}

export function useCreateWorkflow() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (params: Partial<ApprovalWorkflow>) => {
      if (!user) throw new Error('Not authenticated');
      const { data, error } = await supabase
        .from('approval_workflows')
        .insert({ ...params, created_by: user.id } as TableInsert<'approval_workflows'>)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approval-workflows'] });
      toast.success('Workflow criado!');
    },
    onError: () => toast.error('Erro ao criar workflow'),
  });
}

type WorkflowEditableFields = Pick<
  TableUpdate<'approval_workflows'>,
  'name' | 'workflow_type' | 'threshold_amount' | 'required_approvers' | 'description'
>;

/** Lançado quando o fluxo tem solicitações vinculadas e não pode ser excluído. */
export class WorkflowInUseError extends Error {
  constructor(public readonly linkedRequests: number) {
    super('Fluxo possui solicitações vinculadas');
    this.name = 'WorkflowInUseError';
  }
}

async function updateWorkflowRow(id: string, patch: TableUpdate<'approval_workflows'>) {
  const { data, error } = await supabase
    .from('approval_workflows')
    .update(patch)
    .eq('id', id)
    .select('id');
  if (error) throw error;
  // RLS bloqueia em silêncio (0 linhas): trata como falha.
  if (!data?.length) throw new Error('Sem permissão para alterar este fluxo');
}

export function useUpdateWorkflow() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...patch }: WorkflowEditableFields & { id: string }) =>
      updateWorkflowRow(id, patch),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approval-workflows'] });
      toast.success('Workflow atualizado!');
    },
    onError: () => toast.error('Erro ao atualizar workflow'),
  });
}

export function useToggleWorkflowActive() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) =>
      updateWorkflowRow(id, { is_active }),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['approval-workflows'] });
      toast.success(vars.is_active ? 'Workflow ativado' : 'Workflow desativado');
    },
    onError: () => toast.error('Erro ao alterar status do workflow'),
  });
}

export function useDeleteWorkflow() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      // A FK approval_requests.workflow_id é ON DELETE CASCADE: excluir apagaria
      // o histórico de solicitações. Com vínculos, só é permitido desativar.
      const { count, error: countError } = await supabase
        .from('approval_requests')
        .select('id', { count: 'exact', head: true })
        .eq('workflow_id', id);
      if (countError) throw countError;
      if (count && count > 0) throw new WorkflowInUseError(count);

      const { data, error } = await supabase
        .from('approval_workflows')
        .delete()
        .eq('id', id)
        .select('id');
      if (error) throw error;
      if (!data?.length) throw new Error('Sem permissão para excluir este fluxo');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approval-workflows'] });
      toast.success('Workflow excluído');
    },
    onError: (error: Error) => {
      if (error instanceof WorkflowInUseError) {
        toast.error(
          `Este workflow tem ${error.linkedRequests} solicitação(ões) vinculada(s). Desative-o em vez de excluir.`
        );
        return;
      }
      toast.error('Erro ao excluir workflow');
    },
  });
}
