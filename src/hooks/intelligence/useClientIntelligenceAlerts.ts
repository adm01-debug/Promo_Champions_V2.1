import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

/**
 * Alertas de inteligência de um cliente, vindos do motor de churn que já
 * existe no sistema.
 *
 * POR QUE ISSO EXISTE
 *
 * O cartão "Intelligence Hub Alerts" mostrava literais inventados — "+R$
 * 45.000", "+R$ 12.400", "Empresa XPTO realizou 12 interações" — sob um selo
 * "Live Updates". Nenhum daqueles números saía do banco.
 *
 * O que existe de verdade é `public.client_churn_alerts_state`, alimentada pela
 * edge function `detect-client-churn-alerts`: por cliente, quantos dias desde a
 * última compra, qual é o intervalo médio dele e qual limite disparou o alerta.
 * Todo número devolvido aqui vem dessa linha.
 */

export interface AlertaInteligencia {
  id: string;
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  impact: string;
  category: string;
}

export interface EstadoAlertaChurn {
  last_level: string | null;
  last_days_since: number | null;
  last_expected_interval_days: number | null;
  last_threshold_days: number | null;
  last_alerted_at: string | null;
}

const PRIORIDADE_POR_NIVEL: Record<string, AlertaInteligencia['priority']> = {
  critical: 'high',
  high: 'high',
  medium: 'medium',
  low: 'low',
};

const dias = (n: number): string => (n === 1 ? '1 dia' : `${n} dias`);

/**
 * Converte a linha de estado do motor de churn em alerta de tela.
 *
 * Função pura, de propósito: é ela que garante que nenhum número é inventado.
 * Devolve lista vazia quando não há medição — e lista vazia vira estado vazio
 * honesto na tela, não alerta de mentira.
 */
export function montarAlertas(estado: EstadoAlertaChurn | null): AlertaInteligencia[] {
  if (!estado || estado.last_days_since === null) return [];

  const desde = estado.last_days_since;
  const medio = estado.last_expected_interval_days;
  const limite = estado.last_threshold_days;

  const partes = [`Última compra há ${dias(desde)}.`];
  if (medio !== null && medio > 0) {
    partes.push(`O intervalo médio deste cliente é de ${dias(medio)}.`);
  }
  if (limite !== null && limite > 0) {
    partes.push(`O alerta dispara a partir de ${dias(limite)}.`);
  }

  return [
    {
      id: 'churn-sem-compra',
      title: 'Cliente sem compra no intervalo esperado',
      description: partes.join(' '),
      priority: PRIORIDADE_POR_NIVEL[estado.last_level ?? ''] ?? 'medium',
      impact: `${dias(desde)} sem compra`,
      category: 'Retenção',
    },
  ];
}

/**
 * Lê o alerta de churn mais recente do cliente. Dois passos porque a tabela de
 * estado é chaveada por `client_name` (texto) e a tela trabalha com o id do
 * cliente — o mesmo caminho que ClientChurnJustificationCard já usa.
 */
export function useClientIntelligenceAlerts(clientId: string | undefined) {
  return useQuery({
    queryKey: ['client-intelligence-alerts', clientId],
    enabled: !!clientId,
    staleTime: 60_000,
    queryFn: async (): Promise<AlertaInteligencia[]> => {
      if (!clientId) return [];

      const { data: cliente, error: erroCliente } = await supabase
        .from('clients')
        .select('name')
        .eq('id', clientId)
        .maybeSingle();
      if (erroCliente) throw erroCliente;
      if (!cliente?.name) return [];

      const { data: estado, error: erroEstado } = await supabase
        .from('client_churn_alerts_state')
        .select(
          'last_level, last_days_since, last_expected_interval_days, last_threshold_days, last_alerted_at'
        )
        .ilike('client_name', cliente.name)
        .order('last_alerted_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (erroEstado) throw erroEstado;

      return montarAlertas((estado as EstadoAlertaChurn) ?? null);
    },
  });
}
