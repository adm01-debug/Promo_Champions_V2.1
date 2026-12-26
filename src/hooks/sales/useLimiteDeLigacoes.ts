import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  DEFAULT_CONTACT_FREQUENCY,
  useContactFrequencyRules,
} from '@/hooks/sales/useContactFrequencyRules';
import { toBusinessDate } from '@/lib/date';
import { chunkedIn } from '@/lib/supabase/chunkedIn';

type Linha = { sale_id: string | null };
type LinhaDeTarefa = { prospect_cadence: Linha | null };

function contarPorVenda(linhas: Linha[]): Map<string, number> {
  const total = new Map<string, number>();
  for (const { sale_id } of linhas) {
    if (sale_id) total.set(sale_id, (total.get(sale_id) ?? 0) + 1);
  }
  return total;
}

/**
 * Ligações de hoje (America/Sao_Paulo) por lead, somando os três lugares onde
 * uma ligação é registrada. A RLS limita a contagem ao que o usuário enxerga.
 */
async function contarLigacoesDeHoje(saleIds: string[]): Promise<Record<string, number>> {
  const inicio = `${toBusinessDate(new Date())}T00:00:00-03:00`;

  const [discagens, manuais, atividades, tarefas] = await Promise.all([
    chunkedIn<Linha>(saleIds, lote =>
      supabase
        .from('twilio_call_sessions')
        .select('sale_id')
        .in('sale_id', lote as string[])
        .neq('status', 'failed')
        .gte('created_at', inicio)
    ),
    // call_logs com call_sid é o espelho automático de uma discagem Twilio.
    chunkedIn<Linha>(saleIds, lote =>
      supabase
        .from('call_logs')
        .select('sale_id')
        .in('sale_id', lote as string[])
        .is('call_sid', null)
        .gte('created_at', inicio)
    ),
    chunkedIn<Linha>(saleIds, lote =>
      supabase
        .from('activities')
        .select('sale_id')
        .in('sale_id', lote as string[])
        .eq('activity_type', 'call')
        .is('deleted_at', null)
        .gte('created_at', inicio)
    ),
    chunkedIn<LinhaDeTarefa>(saleIds, lote =>
      supabase
        .from('cadence_tasks')
        .select(
          'prospect_cadence:prospect_cadences!inner(sale_id), cadence_step:cadence_steps!inner(action_type)'
        )
        .eq('status', 'completed')
        .eq('cadence_step.action_type', 'call')
        .in('prospect_cadence.sale_id', lote as string[])
        .gte('completed_at', inicio)
    ),
  ]);

  const porDiscagem = contarPorVenda(discagens);
  const porRegistro = contarPorVenda(manuais);
  const porAtividade = contarPorVenda(atividades);
  const porTarefa = contarPorVenda(
    tarefas.flatMap(t => (t.prospect_cadence ? [t.prospect_cadence] : []))
  );

  return Object.fromEntries(
    saleIds.map(id => [
      id,
      // A discagem e o resultado anotado à mão são a mesma ligação.
      Math.max(porDiscagem.get(id) ?? 0, porRegistro.get(id) ?? 0) +
        (porAtividade.get(id) ?? 0) +
        (porTarefa.get(id) ?? 0),
    ])
  );
}

/**
 * Aplica o "Máximo de ligações por dia" (por lead) das Regras de Contato do
 * vendedor logado. Só informa: nada é bloqueado. Zero significa sem limite.
 */
export function useLimiteDeLigacoes(saleIds: string[]) {
  const regras = useContactFrequencyRules();
  const limite = (regras.savedRules ?? DEFAULT_CONTACT_FREQUENCY).max_calls_per_day;
  const ids = [...new Set(saleIds)].sort();

  const contagem = useQuery({
    // Prefixo 'call-logs': registrar uma ligação já invalida esta contagem.
    queryKey: ['call-logs', 'hoje', ids],
    queryFn: () => contarLigacoesDeHoje(ids),
    enabled: ids.length > 0 && limite > 0,
    staleTime: 0,
  });

  return {
    limite: regras.isLoading ? 0 : limite,
    ligacoesPorVenda: contagem.data ?? {},
    isError: ids.length > 0 && (regras.isError || contagem.isError),
  };
}
