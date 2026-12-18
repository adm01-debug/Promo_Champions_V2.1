import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { supabase } from '@/integrations/supabase/client';
import { derivarImpressaoDigital } from '@/lib/security/deviceFingerprint';

/** Quantos registros cada lista de "Minha atividade" carrega. */
export const LIMITE_ATIVIDADE = 20;

export interface AtividadeSessao {
  id: string;
  action: string;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string | null;
}

export interface AcessoDado {
  id: string;
  table_name: string;
  action: string;
  record_id: string | null;
  created_at: string | null;
}

export interface TentativaMfa {
  id: string;
  method: string;
  success: boolean | null;
  ip_address: string | null;
  created_at: string | null;
}

export interface TrocaDeSenha {
  total: number;
  ultima: string | null;
}

export interface StatusDispositivo {
  reconhecido: boolean;
  /** Quantos dispositivos já registrados na conta foram comparados. */
  testados: number;
}

/** Sessões e ações da conta (`session_activity`, RLS: só as do próprio usuário). */
export function useMinhasSessoes(userId: string | undefined) {
  return useQuery({
    queryKey: ['minha-atividade', 'sessoes', userId],
    enabled: Boolean(userId),
    queryFn: async (): Promise<AtividadeSessao[]> => {
      const { data, error } = await supabase
        .from('session_activity')
        .select('id, action, ip_address, user_agent, created_at')
        .eq('user_id', userId as string)
        .order('created_at', { ascending: false })
        .limit(LIMITE_ATIVIDADE);
      if (error) throw error;
      // `ip_address` é INET: o supabase-js devolve texto.
      return (data ?? []).map(r => ({
        ...r,
        ip_address: r.ip_address == null ? null : String(r.ip_address),
      }));
    },
  });
}

/** Acessos a dados feitos pela conta (`data_access_log`). */
export function useMeusAcessosADados(userId: string | undefined) {
  return useQuery({
    queryKey: ['minha-atividade', 'acessos-dados', userId],
    enabled: Boolean(userId),
    queryFn: async (): Promise<AcessoDado[]> => {
      const { data, error } = await supabase
        .from('data_access_log')
        .select('id, table_name, action, record_id, created_at')
        .eq('user_id', userId as string)
        .order('created_at', { ascending: false })
        .limit(LIMITE_ATIVIDADE);
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** Tentativas de verificação do segundo fator (`mfa_verification_attempts`). */
export function useMinhasTentativasMfa(userId: string | undefined) {
  return useQuery({
    queryKey: ['minha-atividade', 'tentativas-mfa', userId],
    enabled: Boolean(userId),
    queryFn: async (): Promise<TentativaMfa[]> => {
      const { data, error } = await supabase
        .from('mfa_verification_attempts')
        .select('id, method, success, ip_address, created_at')
        .eq('user_id', userId as string)
        .order('created_at', { ascending: false })
        .limit(LIMITE_ATIVIDADE);
      if (error) throw error;
      return data ?? [];
    },
  });
}

/**
 * Trocas de senha registradas em `password_history`. A coluna `password_hash`
 * NUNCA é selecionada: só a contagem e a data da última troca.
 */
export function useMeuHistoricoDeSenha(userId: string | undefined) {
  return useQuery({
    queryKey: ['minha-atividade', 'senha', userId],
    enabled: Boolean(userId),
    queryFn: async (): Promise<TrocaDeSenha> => {
      const { data, error, count } = await supabase
        .from('password_history')
        .select('created_at', { count: 'exact' })
        .eq('user_id', userId as string)
        .order('created_at', { ascending: false })
        .limit(1);
      if (error) throw error;
      return { total: count ?? data?.length ?? 0, ultima: data?.[0]?.created_at ?? null };
    },
  });
}

/**
 * Este navegador já é um dispositivo conhecido da conta?
 *
 * Compara a impressão digital deste navegador — `derivarImpressaoDigital()`, a
 * mesma que `knownDeviceService.registrarAcessoAtual` grava em
 * `known_devices.device_fingerprint` no login — com a lista de dispositivos que
 * a tela já carregou. Uma fonte só, nenhuma chamada extra ao banco.
 *
 * Antes isto perguntava ao banco por `generate_device_fingerprint`
 * (`sha256(user_agent || ip)`) e testava até 10 IPs por força bruta. Como o
 * registro grava outro hash na mesma coluna, nenhuma combinação batia: o
 * aparelho se registrava, o aviso de acesso novo saía, e esta tela continuava
 * dizendo que ele era desconhecido.
 */
export function useEsteDispositivo(
  dispositivos: ReadonlyArray<{ device_fingerprint: string | null }> | undefined
): StatusDispositivo {
  return useMemo(() => {
    const lista = dispositivos ?? [];
    const atual = derivarImpressaoDigital();
    return {
      reconhecido: lista.some(d => d.device_fingerprint === atual),
      testados: lista.length,
    };
  }, [dispositivos]);
}
