import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { supabase } from '@/integrations/supabase/client';
import { chunkedIn } from '@/lib/supabase/chunkedIn';

/**
 * Tabelas aceitas por `restore_deleted_record` / `get_deleted_records`.
 * A lista é a mesma do guard no banco (migration
 * 20260831130000_harden_public_access_and_privileged_rpcs.sql): qualquer
 * outro nome faz a função levantar `unsupported_soft_delete_table`.
 */
export const SOFT_DELETE_TABLES = [
  'clients',
  'activities',
  'products',
  'suppliers',
  'teams',
  'sales',
] as const;

export type SoftDeleteTable = (typeof SOFT_DELETE_TABLES)[number];

export const TABLE_LABELS: Record<SoftDeleteTable, string> = {
  clients: 'Clientes',
  activities: 'Atividades',
  products: 'Produtos',
  suppliers: 'Fornecedores',
  teams: 'Equipes',
  sales: 'Vendas',
};

export interface DeletedRecord {
  id: string;
  deleted_at: string;
  deleted_by_email: string | null;
  delete_reason: string | null;
  /** Nome do registro quando a RLS permite ler a linha apagada; senão null. */
  label: string | null;
}

/**
 * Lê os registros apagados logicamente de uma tabela via RPC
 * `get_deleted_records` (admin ou gestor; a função devolve o e-mail de quem
 * apagou juntando auth.users, que o navegador não consegue ler direto).
 *
 * O rótulo é um enriquecimento best-effort: a RPC só devolve id, data, e-mail
 * e motivo. Tentamos um select direto na tabela para pegar o nome, e se a RLS
 * esconder as linhas apagadas o rótulo fica null e a UI mostra o id.
 */
export function useDeletedRecords(tableName: SoftDeleteTable, limit = 50) {
  return useQuery({
    queryKey: ['deleted-records', tableName, limit],
    queryFn: async (): Promise<DeletedRecord[]> => {
      const { data, error } = await supabase.rpc('get_deleted_records', {
        p_table_name: tableName,
        p_limit: limit,
      });
      if (error) throw error;

      const rows = (data ?? []) as Array<{
        id: string;
        deleted_at: string;
        deleted_by_email: string | null;
        delete_reason: string | null;
      }>;
      if (rows.length === 0) return [];

      // `activities` nao tem coluna `name`: o rotulo humano ali e o contato.
      // Essa tabela tem soft-delete: o filtro `deleted_at IS NULL` e obrigatorio
      // pelo guard-rail, e o rotulo continua best-effort (a UI cai para o id).
      const ids = rows.map(r => r.id);
      const linhas =
        tableName === 'activities'
          ? (
              await chunkedIn<{ id: string; contact_name: string | null }>(
                ids,
                chunk =>
                  supabase
                    // paginacao-safe: ids vem da RPC get_deleted_records, limitada a 50 itens
                    .from('activities')
                    .select('id, contact_name')
                    .is('deleted_at', null)
                    .in('id', chunk as string[]),
                { label: 'useDeletedRecords.activities' }
              )
            ).map(r => ({ id: r.id, label: r.contact_name }))
          : tableName === 'sales'
            ? // `sales` nao tem `name`: o rotulo humano e o cliente. Sem o filtro
              // `deleted_at` de proposito — aqui queremos justamente a linha apagada.
              (
                await chunkedIn<{ id: string; client_name: string | null }>(
                  ids,
                  chunk =>
                    supabase
                      .from('sales')
                      .select('id, client_name')
                      .in('id', chunk as string[]),
                  { label: 'useDeletedRecords.sales' }
                )
              ).map(r => ({ id: r.id, label: r.client_name }))
            : (
                await chunkedIn<{ id: string; name: string | null }>(
                  ids,
                  chunk =>
                    supabase
                      .from(tableName)
                      .select('id, name')
                      .in('id', chunk as string[]),
                  { label: `useDeletedRecords.${tableName}` }
                )
              ).map(r => ({ id: r.id, label: r.name }));

      const rotulos = new Map<string, string>();
      for (const linha of linhas ?? []) {
        if (linha.label) rotulos.set(linha.id, linha.label);
      }

      return rows.map(r => ({
        id: r.id,
        deleted_at: r.deleted_at,
        deleted_by_email: r.deleted_by_email,
        delete_reason: r.delete_reason,
        label: rotulos.get(r.id) ?? null,
      }));
    },
  });
}

/**
 * Traduz os erros levantados pelo guard da RPC para linguagem do dono.
 * O PostgrestError do supabase-js nao e instancia de Error: a mensagem vem
 * na propriedade `message` de um objeto simples.
 */
function mensagemDeErro(error: unknown): string {
  const bruto = (error as { message?: unknown } | null)?.message;
  const msg = typeof bruto === 'string' ? bruto : '';
  if (msg.includes('forbidden')) return 'Só admin ou gestor pode restaurar registros.';
  if (msg.includes('actor_mismatch'))
    return 'Sessão expirada: entre de novo para restaurar.';
  if (msg.includes('unsupported_soft_delete_table'))
    return 'Essa tabela não aceita restauração.';
  if (msg.includes('limit_out_of_range')) return 'Quantidade de registros inválida.';
  return msg || 'Falha ao restaurar o registro.';
}

/**
 * Restaura um registro apagado logicamente via RPC `restore_deleted_record`.
 * `p_user_id` tem de ser o próprio auth.uid(): a função compara e levanta
 * `actor_mismatch` se não bater.
 */
export function useRestoreDeletedRecord() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      tableName,
      recordId,
    }: {
      tableName: SoftDeleteTable;
      recordId: string;
    }) => {
      const { data: auth } = await supabase.auth.getUser();
      const userId = auth?.user?.id;
      if (!userId) throw new Error('actor_mismatch');

      const { data, error } = await supabase.rpc('restore_deleted_record', {
        p_table_name: tableName,
        p_record_id: recordId,
        p_user_id: userId,
      });
      if (error) throw error;
      return { restored: data === true, tableName };
    },
    onSuccess: ({ restored, tableName }) => {
      if (restored) {
        toast.success('Registro restaurado.');
      } else {
        toast.info('Nada a restaurar: o registro já estava ativo.');
      }
      queryClient.invalidateQueries({ queryKey: ['deleted-records', tableName] });
      queryClient.invalidateQueries({ queryKey: [tableName] });
    },
    onError: (error: unknown) => {
      toast.error(mensagemDeErro(error));
    },
  });
}
