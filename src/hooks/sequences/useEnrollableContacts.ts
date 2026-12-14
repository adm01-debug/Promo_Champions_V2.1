import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export type EnrollableContactType = 'client' | 'lead';

export interface EnrollableContact {
  id: string;
  type: EnrollableContactType;
  name: string;
  detail: string | null;
}

/** Status de venda que ainda estão em aberto no funil (o que faz sentido nutrir). */
export const OPEN_SALE_STATUSES = [
  'lead',
  'prospecting',
  'qualified',
  'proposal',
  'negotiation',
  'pending',
] as const;

const LIMIT = 30;

/** Remove os caracteres que quebram o filtro `.or()` do PostgREST. */
export function sanitizeSearch(term: string): string {
  return term.replace(/[,()*%\\]/g, ' ').trim();
}

/**
 * Clientes ou leads (vendas em aberto) que o usuário pode inscrever numa
 * sequência. A visibilidade vem da RLS de `clients`/`sales`: o vendedor só vê
 * a própria carteira; admin e gestor veem tudo.
 */
export function useEnrollableContacts(type: EnrollableContactType, search: string) {
  const safe = sanitizeSearch(search);
  return useQuery({
    queryKey: ['sequence-enrollable', type, safe],
    queryFn: async (): Promise<EnrollableContact[]> => {
      if (type === 'client') {
        let q = supabase
          .from('clients')
          .select('id, name, company, email')
          .is('deleted_at', null)
          .order('name')
          .limit(LIMIT);
        if (safe)
          q = q.or(`name.ilike.%${safe}%,company.ilike.%${safe}%,email.ilike.%${safe}%`);
        const { data, error } = await q;
        if (error) throw error;
        return (data ?? []).map(c => ({
          id: c.id,
          type: 'client' as const,
          name: c.name,
          detail: [c.company, c.email].filter(Boolean).join(' · ') || null,
        }));
      }

      let q = supabase
        .from('sales')
        .select('id, client_name, product_name, status')
        .is('deleted_at', null)
        .in('status', [...OPEN_SALE_STATUSES])
        .order('created_at', { ascending: false })
        .limit(LIMIT);
      if (safe) q = q.or(`client_name.ilike.%${safe}%,product_name.ilike.%${safe}%`);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []).map(s => ({
        id: s.id,
        type: 'lead' as const,
        name: s.client_name ?? 'Sem nome',
        detail: [s.product_name, s.status].filter(Boolean).join(' · ') || null,
      }));
    },
    staleTime: 30_000,
  });
}
