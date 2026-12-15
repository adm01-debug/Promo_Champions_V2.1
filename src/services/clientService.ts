import { supabase } from '@/integrations/supabase/client';
import { Client } from '@/types';

/** Colunas usadas no card de cliente e no diálogo de edição. */
const CLIENT_LIST_COLUMNS =
  'id, name, email, phone, company, total_value, lead_source, lat, lng, created_at, updated_at';

export type ClientSortKey =
  'name_asc' | 'name_desc' | 'value_desc' | 'value_asc' | 'date_desc' | 'date_asc';

const CLIENT_SORT_COLUMNS: Record<ClientSortKey, { column: string; ascending: boolean }> =
  {
    name_asc: { column: 'name', ascending: true },
    name_desc: { column: 'name', ascending: false },
    value_desc: { column: 'total_value', ascending: false },
    value_asc: { column: 'total_value', ascending: true },
    date_desc: { column: 'created_at', ascending: false },
    date_asc: { column: 'created_at', ascending: true },
  };

export interface ClientsPageQuery {
  search?: string;
  sortBy?: ClientSortKey;
  /** Página 1-based. */
  page?: number;
  pageSize?: number;
}

export interface ClientsPage {
  rows: Client[];
  total: number;
}

/** Relatório devolvido pela ponte `publish-client-to-singu`. */
export interface ClientImportReport {
  total: number;
  published: number;
  failed: number;
  skipped: number;
  failures: { name: string; ok: boolean; status: number; error?: string }[];
  /** Cadastros que entraram no Singu mas nao puderam ser espelhados no CRM local. */
  mirrored: number;
  mirrorFailed: number;
  mirrorFailures: { name: string; error?: string }[];
}

export const clientService = {
  async getClients(): Promise<Client[]> {
    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .is('deleted_at', null);
    if (error) throw error;
    return (data || []) as Client[];
  },

  async getClientsPage({
    search = '',
    sortBy = 'name_asc',
    page = 1,
    pageSize = 12,
  }: ClientsPageQuery = {}): Promise<ClientsPage> {
    let query = supabase
      .from('clients')
      .select(CLIENT_LIST_COLUMNS, { count: 'exact' })
      .is('deleted_at', null);

    const term = search.trim().replace(/[,()*]/g, ' ');
    if (term) {
      query = query.or(
        `name.ilike.%${term}%,company.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`
      );
    }

    const sort = CLIENT_SORT_COLUMNS[sortBy] ?? CLIENT_SORT_COLUMNS.name_asc;
    const from = (Math.max(1, page) - 1) * pageSize;
    const to = from + pageSize - 1;

    const { data, error, count } = await query
      .order(sort.column, { ascending: sort.ascending, nullsFirst: false })
      .order('id', { ascending: true })
      .range(from, to);

    if (error) throw error;
    return { rows: (data || []) as Client[], total: count ?? 0 };
  },

  /** Busca para o deep-link ?client360=<nome> — lookup direto, sem depender da página carregada. */
  async findClientByName(name: string): Promise<Client | null> {
    const term = name.trim();
    if (!term) return null;
    const { data, error } = await supabase
      .from('clients')
      .select(CLIENT_LIST_COLUMNS)
      .ilike('name', term)
      .limit(10);
    if (error) throw error;
    const rows = (data || []) as Client[];
    return rows.find(c => c.name.trim().toLowerCase() === term.toLowerCase()) ?? null;
  },

  async createClient(input: Partial<Client> & Record<string, unknown>) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const payload = {
      ...input,
      user_id: (input.user_id as string | undefined) || user?.id,
    } as never;
    const { data, error } = await supabase
      .from('clients')
      .insert(payload)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async updateClient(id: string, updates: Partial<Client> & Record<string, unknown>) {
    const { data, error } = await supabase
      .from('clients')
      .update(updates as never)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async deleteClient(id: string) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { error } = await supabase
      .from('clients')
      .update({ deleted_at: new Date().toISOString(), deleted_by: user?.id ?? null })
      .eq('id', id);
    if (error) throw error;
  },

  /**
   * Publica clientes no Singu, que é a fonte da verdade de empresas e contatos
   * do ecossistema. Antes isto fazia `insert` em `public.clients` e criava um
   * cadastro paralelo que divergia do Singu.
   *
   * Sem os secrets do Singu a edge function responde 503 e nada é gravado —
   * falha explícita, para não recriar a cópia local silenciosamente.
   */
  async importClients(
    records: {
      name: string;
      email: string | null;
      phone: string | null;
      company: string | null;
    }[]
  ): Promise<ClientImportReport> {
    if (records.length === 0) {
      return {
        total: 0,
        published: 0,
        failed: 0,
        skipped: 0,
        failures: [],
        mirrored: 0,
        mirrorFailed: 0,
        mirrorFailures: [],
      };
    }

    const { data, error } = await supabase.functions.invoke('publish-client-to-singu', {
      body: { records },
    });
    if (error) throw error;

    const report = data as Partial<ClientImportReport> | null;
    if (!report || typeof report.published !== 'number') {
      throw new Error('Resposta inválida da ponte de cadastro (publish-client-to-singu)');
    }
    return {
      total: report.total ?? records.length,
      published: report.published,
      failed: report.failed ?? 0,
      skipped: report.skipped ?? 0,
      failures: report.failures ?? [],
      mirrored: report.mirrored ?? report.published,
      mirrorFailed: report.mirrorFailed ?? 0,
      mirrorFailures: report.mirrorFailures ?? [],
    };
  },

  async getClientsForExport() {
    const { data, error } = await supabase
      .from('clients')
      .select('name, email, phone, company, total_value')
      .limit(1000);
    if (error) throw error;
    return data || [];
  },

  async mergeClients({
    targetId,
    duplicateIds,
    preferredFields,
  }: {
    targetId: string;
    duplicateIds: string[];
    preferredFields: Record<string, string>;
  }) {
    const { error } = await supabase.rpc('merge_clients', {
      target_id: targetId,
      duplicate_ids: duplicateIds,
      preferred_fields: preferredFields,
    });
    if (error) throw error;
  },
};
