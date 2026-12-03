import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

/**
 * Consentimento de gravação de voz (LGPD).
 *
 * `supabase/functions/twilio-call-twiml/index.ts:137-150` só liga a gravação da
 * chamada quando `has_phone_consent(telefone, 'voice_recording')` responde true;
 * sem isso o Dial sai `do-not-record`. Até esta mudança nenhuma tela registrava
 * esse consentimento, então a gravação estava desligada para sempre.
 *
 * A leitura usa a MESMA função que a edge function usa, e a escrita vai pelas
 * RPCs `register_voice_recording_consent` / `revoke_voice_recording_consent`
 * (migration 20261202073000), que resolvem o titular por `canonical_phone_key`.
 * Isso evita o pior cenário: a UI dizer "pode gravar" e a function discordar.
 */

export interface RegistroDeConsentimento {
  clientes: number;
  novos: number;
  consentido: boolean;
}

export interface RevogacaoDeConsentimento {
  revogados: number;
  consentido: boolean;
}

/**
 * As RPCs devolvem `jsonb`, que o types.ts gerado declara como `Json`. Ler
 * campo por campo evita afirmar um formato que o banco não garante: número que
 * volta diferente do esperado viraria `NaN` silencioso na tela.
 */
const numero = (v: unknown): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : 0;

const comoObjeto = (data: unknown): Record<string, unknown> | null =>
  data !== null && typeof data === 'object' && !Array.isArray(data)
    ? (data as Record<string, unknown>)
    : null;

const chave = (telefone: string | null | undefined) => [
  'voice-recording-consent',
  telefone ?? null,
];

/**
 * `data` só é `true`/`false` quando a consulta respondeu. Enquanto carrega, ou
 * se o telefone é ausente, fica `undefined` — quem chama trata como
 * "não sei ainda" e não como "não consentido".
 */
export const useVoiceRecordingConsent = (telefone: string | null | undefined) =>
  useQuery({
    queryKey: chave(telefone),
    enabled: !!telefone,
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('has_phone_consent', {
        p_phone: telefone as string,
        p_purpose: 'voice_recording',
      });
      if (error) throw error;
      return data === true;
    },
  });

export const useRegisterVoiceConsent = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { telefone: string; evidencia?: string }) => {
      const { data, error } = await supabase.rpc('register_voice_recording_consent', {
        p_phone: input.telefone,
        p_evidence: input.evidencia,
      });
      if (error) throw error;
      const o = comoObjeto(data);
      const r: RegistroDeConsentimento | null = o
        ? {
            clientes: numero(o.clientes),
            novos: numero(o.novos),
            consentido: o.consentido === true,
          }
        : null;
      // Telefone que não resolve nenhum cliente não gera consentimento: a
      // has_phone_consent exige pelo menos um titular, então gravar aqui e
      // dizer "pronto" mentiria para quem está discando.
      if (!r || r.clientes === 0) {
        throw new Error(
          'Este telefone não está em nenhum cliente cadastrado — sem titular, não há consentimento a registrar.'
        );
      }
      return r;
    },
    onSuccess: (r, input) => {
      qc.invalidateQueries({ queryKey: chave(input.telefone) });
      toast.success(
        r.novos > 0
          ? `Consentimento registrado para ${r.novos} cliente(s). A chamada pode ser gravada.`
          : 'Consentimento já estava registrado para este telefone.'
      );
    },
    onError: (e: Error) => toast.error(`Não foi possível registrar: ${e.message}`),
  });
};

export const useRevokeVoiceConsent = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (telefone: string) => {
      const { data, error } = await supabase.rpc('revoke_voice_recording_consent', {
        p_phone: telefone,
      });
      if (error) throw error;
      const o = comoObjeto(data);
      return {
        revogados: numero(o?.revogados),
        consentido: o?.consentido === true,
      } satisfies RevogacaoDeConsentimento;
    },
    onSuccess: (r, telefone) => {
      qc.invalidateQueries({ queryKey: chave(telefone) });
      toast.success(
        r.revogados > 0
          ? 'Consentimento revogado. As próximas chamadas não serão gravadas.'
          : 'Nenhum consentimento ativo para revogar neste telefone.'
      );
    },
    onError: (e: Error) => toast.error(`Não foi possível revogar: ${e.message}`),
  });
};
