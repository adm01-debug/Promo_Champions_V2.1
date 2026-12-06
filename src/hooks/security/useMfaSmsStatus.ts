import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface StatusSmsMfa {
  smsAtivo: boolean;
  telefone: string | null;
  canalPronto: boolean;
  segundosParaReenvio: number;
}

export function mensagemDeErro(error: unknown): string {
  const bruta = (error as { message?: unknown })?.message;
  const texto = typeof bruta === 'string' ? bruta : '';
  if (/unauthorized|permission denied|row-level security/i.test(texto)) {
    return 'Entre novamente para consultar o status do SMS.';
  }
  return texto || 'Não foi possível consultar o status do envio por SMS.';
}

export function interpretarStatus(bruto: unknown): StatusSmsMfa {
  const obj = (bruto ?? {}) as Record<string, unknown>;
  const segundos = Number(obj.retry_after_seconds);
  return {
    smsAtivo: obj.sms_enabled === true,
    telefone: typeof obj.phone_number === 'string' ? obj.phone_number : null,
    canalPronto: obj.channel_ready === true,
    segundosParaReenvio:
      Number.isFinite(segundos) && segundos > 0 ? Math.ceil(segundos) : 0,
  };
}

/**
 * Estado real do canal de SMS do usuário (RPC mfa_sms_status): diz se existe
 * credencial Twilio ativa e quantos segundos faltam para pedir outro código,
 * para a tela não prometer um envio que não vai acontecer.
 */
export function useMfaSmsStatus(habilitado = true) {
  return useQuery({
    queryKey: ['mfa-sms-status'],
    enabled: habilitado,
    staleTime: 30_000,
    queryFn: async (): Promise<StatusSmsMfa> => {
      const { data, error } = await supabase.rpc('mfa_sms_status');
      if (error) throw error;
      return interpretarStatus(data);
    },
  });
}
