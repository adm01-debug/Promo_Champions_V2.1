import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface SellerMapRow {
  id: string;
  external_id: string;
  external_source: string;
  external_email: string | null;
  external_name: string | null;
  salesperson_id: string;
  salesperson_name: string;
  updated_at: string;
}

export interface UnmappedSeller {
  /** E-mail do vendedor no sistema externo, já em minúsculas. */
  external_email: string;
  external_source: string;
  quotes: number;
  /**
   * Chave usada pelo CRM para achar o dono do orçamento: o id do vendedor no
   * sistema externo (`raw_payload.seller_id`) quando a carga traz o id; no
   * legado é o próprio e-mail.
   */
  external_id: string;
}

/** Chave única da tabela: (external_source, external_id). */
const chave = (source: string, externalId: string) =>
  `${source}::${externalId.toLowerCase()}`;

/** Id do vendedor guardado no espelho da carga recebida, se houver. */
function idExterno(raw: unknown): string | null {
  if (!raw || typeof raw !== 'object') return null;
  const id = (raw as { seller_id?: unknown }).seller_id;
  if (typeof id !== 'string') return null;
  const limpo = id.trim().toLowerCase();
  return limpo.length > 0 ? limpo : null;
}

/** De-para `external_seller_map` com o nome do vendedor do CRM resolvido. */
export function useExternalSellerMap() {
  return useQuery({
    queryKey: ['external-seller-map'],
    queryFn: async (): Promise<SellerMapRow[]> => {
      const { data, error } = await supabase
        .from('external_seller_map')
        .select(
          'id, external_id, external_source, external_email, external_name, salesperson_id, updated_at'
        )
        .order('updated_at', { ascending: false });
      if (error) throw error;

      const rows = data ?? [];
      const nameById = new Map<string, string>();
      if (rows.length > 0) {
        const { data: sellers, error: sellersError } = await supabase
          .from('salespeople_public')
          .select('id, name')
          .in(
            'id',
            rows.map(r => r.salesperson_id)
          );
        if (sellersError) throw sellersError;
        (sellers ?? []).forEach(s => {
          if (s.id) nameById.set(s.id, s.name ?? 'Sem nome');
        });
      }

      return rows.map(r => ({
        id: r.id,
        external_id: r.external_id,
        external_source: r.external_source,
        external_email: r.external_email,
        external_name: r.external_name,
        salesperson_id: r.salesperson_id,
        salesperson_name: nameById.get(r.salesperson_id) ?? 'Vendedor removido',
        updated_at: r.updated_at,
      }));
    },
  });
}

/**
 * E-mails de vendedor que chegaram em `quotes_inbound` e não têm vínculo.
 * O trigger `fn_auto_map_inbound_seller` só casa e-mail idêntico ao do CRM —
 * quem usa e-mail diferente no sistema externo fica de fora e só o vínculo
 * manual resolve.
 */
export function useUnmappedInboundSellers() {
  return useQuery({
    queryKey: ['unmapped-inbound-sellers'],
    queryFn: async (): Promise<UnmappedSeller[]> => {
      const { data: inbound, error } = await supabase
        .from('quotes_inbound')
        .select('seller_email, source, raw_payload')
        .not('seller_email', 'is', null)
        .order('received_at', { ascending: false })
        .limit(500);
      if (error) throw error;

      const { data: mapped, error: mappedError } = await supabase
        .from('external_seller_map')
        .select('external_id, external_source');
      if (mappedError) throw mappedError;

      const jaMapeado = new Set(
        (mapped ?? []).map(m => chave(m.external_source, m.external_id))
      );

      const contagem = new Map<string, UnmappedSeller>();
      (inbound ?? []).forEach(q => {
        const email = (q.seller_email ?? '').toLowerCase().trim();
        if (!email) return;
        // A RPC `sync_quote_from_webhook` procura o dono por
        // `external_id = quote.seller_id` — o id do vendedor no sistema
        // externo. Vincular pelo e-mail criava linha que a RPC nunca achava.
        const externoId = idExterno(q.raw_payload) ?? email;
        const k = chave(q.source, externoId);
        if (jaMapeado.has(k)) return;
        if (externoId !== email && jaMapeado.has(chave(q.source, email))) return;
        const atual = contagem.get(k);
        if (atual) atual.quotes += 1;
        else
          contagem.set(k, {
            external_id: externoId,
            external_email: email,
            external_source: q.source,
            quotes: 1,
          });
      });

      return Array.from(contagem.values()).sort((a, b) => b.quotes - a.quotes);
    },
  });
}

/** Cria ou troca o vínculo (upsert pela chave única da tabela). */
export function useLinkExternalSeller() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      externalEmail,
      externalSource,
      salespersonId,
      externalId,
    }: {
      externalEmail: string;
      externalSource: string;
      salespersonId: string;
      /** Id do vendedor no sistema externo; sem ele o e-mail é a chave. */
      externalId?: string;
    }) => {
      const email = externalEmail.toLowerCase().trim();
      const id = (externalId ?? email).toLowerCase().trim();
      const { error } = await supabase.from('external_seller_map').upsert(
        {
          external_id: id,
          external_source: externalSource,
          external_email: email,
          salesperson_id: salespersonId,
        },
        { onConflict: 'external_source,external_id' }
      );
      if (error) throw error;
      return email;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['external-seller-map'] });
      qc.invalidateQueries({ queryKey: ['unmapped-inbound-sellers'] });
      toast.success('Vínculo salvo');
    },
    onError: (e: Error) => toast.error(`Erro ao salvar vínculo: ${e.message}`),
  });
}

/** Remove o vínculo (o orçamento volta a ficar sem vendedor do CRM). */
export function useUnlinkExternalSeller() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('external_seller_map').delete().eq('id', id);
      if (error) throw error;
      return id;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['external-seller-map'] });
      qc.invalidateQueries({ queryKey: ['unmapped-inbound-sellers'] });
      toast.success('Vínculo removido');
    },
    onError: (e: Error) => toast.error(`Erro ao remover vínculo: ${e.message}`),
  });
}
