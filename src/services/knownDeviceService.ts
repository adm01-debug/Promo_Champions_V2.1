import { supabase } from '@/integrations/supabase/client';
import { derivarImpressaoDigital } from '@/lib/security/deviceFingerprint';
import { detectDeviceInfo } from '@/hooks/sessionHelpers';

export interface ResultadoRegistroDeAcesso {
  /** true só quando a linha em `known_devices` foi criada agora (e o e-mail saiu). */
  is_new: boolean;
}

export const knownDeviceService = {
  async listForUser(userId: string) {
    const { data, error } = await supabase
      .from('known_devices')
      .select('*')
      .eq('user_id', userId)
      .order('last_seen_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async setTrusted(deviceId: string, isTrusted: boolean) {
    const { error } = await supabase
      .from('known_devices')
      .update({ is_trusted: isTrusted })
      .eq('id', deviceId);
    if (error) throw error;
  },

  async remove(deviceId: string) {
    const { error } = await supabase.from('known_devices').delete().eq('id', deviceId);
    if (error) throw error;
  },

  /**
   * Registra o aparelho do login atual e, só quando ele é novo, dispara o
   * e-mail de alerta. A decisão (novo x conhecido), a gravação e o envio
   * ficam do lado do servidor: `registrar-dispositivo-login` autentica o JWT
   * e encadeia a função interna `new-device-alert`, que é a única dona da
   * chave única `(user_id, device_fingerprint)`.
   *
   * NUNCA lança. É chamada no caminho do login, e falhar aqui não pode
   * impedir ninguém de entrar — o erro vai para o console e o fluxo segue.
   */
  async registrarAcessoAtual(): Promise<ResultadoRegistroDeAcesso | null> {
    try {
      const { browser, os } = detectDeviceInfo();
      const { data, error } = await supabase.functions.invoke(
        'registrar-dispositivo-login',
        {
          body: {
            device_fingerprint: derivarImpressaoDigital(),
            browser,
            os,
          },
        }
      );

      if (error) {
        console.error('[known-devices] registro do dispositivo falhou', error);
        return null;
      }

      const corpo = (data ?? {}) as { data?: { is_new?: boolean }; is_new?: boolean };
      // `jsonResponse` embrulha a carga em { ok, data, request_id }.
      const is_new = corpo.data?.is_new ?? corpo.is_new ?? false;
      return { is_new: is_new === true };
    } catch (erro) {
      console.error('[known-devices] registro do dispositivo falhou', erro);
      return null;
    }
  },
};
