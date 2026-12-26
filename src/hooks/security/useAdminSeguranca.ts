import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { supabase } from '@/integrations/supabase/client';
import {
  agruparFalhasPorEmail,
  type LinhaFalhasPorEmail,
  type PoliticaBloqueio,
} from '@/lib/security/lockoutPolicy';
import type { EventoManualNormalizado } from '@/lib/security/securityEvent';
import { mascararIp } from '@/lib/security/visitorPrivacy';

/** Teto de tentativas lidas para o resumo de falhas (limite do PostgREST é 1000). */
const LIMITE_TENTATIVAS = 1000;
export const TAMANHO_PAGINA_MFA = 25;
export const LIMITE_VISITANTES = 100;

// ---------------------------------------------------------------------------
// Falhas de login e pedidos de redefinição
// ---------------------------------------------------------------------------

/**
 * Resumo das falhas de login recentes por e-mail, classificado pela política
 * (`login_attempts`, RLS: só admin).
 */
export function useFalhasDeLogin(politica: PoliticaBloqueio) {
  return useQuery({
    queryKey: ['admin-seguranca', 'falhas-login', politica],
    queryFn: async (): Promise<{ linhas: LinhaFalhasPorEmail[]; truncado: boolean }> => {
      const desde = new Date(Date.now() - politica.janelaMinutos * 60_000).toISOString();
      const { data, error } = await supabase
        .from('login_attempts')
        .select('email, success, created_at, ip_address')
        .gte('created_at', desde)
        .order('created_at', { ascending: false })
        .limit(LIMITE_TENTATIVAS);
      if (error) throw error;
      const rows = data ?? [];
      return {
        linhas: agruparFalhasPorEmail(rows, politica),
        truncado: rows.length >= LIMITE_TENTATIVAS,
      };
    },
  });
}

export interface ConsultaEmail {
  email: string;
  janelaMinutos: number;
  /** `count_failed_login_attempts`: falhas por e-mail OU IP informado. */
  falhasPorEmailOuIp: number;
  /** `check_failed_attempts`: falhas só por e-mail na janela. */
  falhasPorEmail: number;
  /** `count_reset_requests_24h`. */
  resets24h: number;
  /** `has_pending_reset_request`. */
  resetPendente: boolean;
}

export interface ParametrosConsultaEmail {
  email: string;
  ip?: string;
  janelaMinutos: number;
}

// `count_failed_login_attempts` exige um IP. Sem IP informado, usamos um valor
// que nunca é gravado em `login_attempts.ip_address` (sempre um host() de INET).
const IP_NAO_INFORMADO = 'sem-ip-informado';

/** Consulta pontual de um e-mail nas quatro funções de login/reset do banco. */
export function useConsultaEmail(parametros: ParametrosConsultaEmail | null) {
  return useQuery({
    queryKey: ['admin-seguranca', 'consulta-email', parametros],
    enabled: parametros !== null,
    queryFn: async (): Promise<ConsultaEmail> => {
      const { email, ip, janelaMinutos } = parametros as ParametrosConsultaEmail;
      const [porEmailOuIp, porEmail, resets, pendente] = await Promise.all([
        supabase.rpc('count_failed_login_attempts', {
          check_email: email,
          check_ip: ip?.trim() || IP_NAO_INFORMADO,
          window_minutes: janelaMinutos,
        }),
        supabase.rpc('check_failed_attempts', {
          p_email: email,
          p_minutes: janelaMinutos,
        }),
        supabase.rpc('count_reset_requests_24h', { check_email: email }),
        supabase.rpc('has_pending_reset_request', { check_email: email }),
      ]);
      for (const r of [porEmailOuIp, porEmail, resets, pendente]) {
        if (r.error) throw r.error;
      }
      return {
        email,
        janelaMinutos,
        falhasPorEmailOuIp: porEmailOuIp.data ?? 0,
        falhasPorEmail: porEmail.data ?? 0,
        resets24h: resets.data ?? 0,
        resetPendente: pendente.data === true,
      };
    },
  });
}

// ---------------------------------------------------------------------------
// Rate limit (simulação)
// ---------------------------------------------------------------------------

export interface AcaoRateLimit {
  action: string;
  max_requests: number;
  window_seconds: number;
}

/** Ações com rate limit ativo (`rate_limit_settings`), para o simulador. */
export function useAcoesRateLimit() {
  return useQuery({
    queryKey: ['admin-seguranca', 'acoes-rate-limit'],
    queryFn: async (): Promise<AcaoRateLimit[]> => {
      const { data, error } = await supabase
        .from('rate_limit_settings')
        .select('action, max_requests, window_seconds')
        .eq('is_active', true)
        .order('action');
      if (error) throw error;
      return data ?? [];
    },
  });
}

export interface ResultadoRateLimit {
  allowed: boolean;
  remaining: number;
  reset_at: string;
}

/**
 * `check_rate_limit` só CONTA as requisições da janela (não grava nada): serve
 * para o admin conferir se um identificador seria barrado numa ação.
 */
export function useSimularRateLimit() {
  return useMutation({
    mutationFn: async (p: {
      identificador: string;
      acao: string;
    }): Promise<ResultadoRateLimit> => {
      const { data, error } = await supabase.rpc('check_rate_limit', {
        p_identifier: p.identificador,
        p_action: p.acao,
      });
      if (error) throw error;
      const linha = Array.isArray(data) ? data[0] : data;
      if (!linha) throw new Error('Resposta vazia de check_rate_limit');
      return linha;
    },
    onError: () => {
      toast.error('Não foi possível simular o rate limit.');
    },
  });
}

// ---------------------------------------------------------------------------
// Cadastro de países (somente consulta; não bloqueia o login)
// ---------------------------------------------------------------------------

export interface RegiaoBloqueada {
  country_code: string;
  country_name: string;
  reason: string | null;
}

/** Países ativos no cadastro (`geo_blocked_regions`, RLS: admin/gestor). */
export function useRegioesBloqueadas() {
  return useQuery({
    queryKey: ['admin-seguranca', 'regioes-bloqueadas'],
    queryFn: async (): Promise<RegiaoBloqueada[]> => {
      const { data, error } = await supabase
        .from('geo_blocked_regions')
        .select('country_code, country_name, reason')
        .eq('is_active', true)
        .order('country_name');
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** `is_country_blocked` para um código ISO-2 já normalizado. */
export function useConsultaPais(codigo: string | null) {
  return useQuery({
    queryKey: ['admin-seguranca', 'pais', codigo],
    enabled: codigo !== null,
    queryFn: async (): Promise<{ codigo: string; bloqueado: boolean }> => {
      const { data, error } = await supabase.rpc('is_country_blocked', {
        check_country_code: codigo as string,
      });
      if (error) throw error;
      return { codigo: codigo as string, bloqueado: data === true };
    },
  });
}

// ---------------------------------------------------------------------------
// Visitantes identificados (LGPD — somente leitura)
// ---------------------------------------------------------------------------

export interface VisitanteIdentificado {
  id: string;
  empresa: string | null;
  dominio: string | null;
  pagina: string | null;
  origem: string | null;
  duracaoSegundos: number | null;
  identificadoEm: string | null;
  baseLegal: string;
  temConsentimento: boolean;
  retencaoExpiraEm: string | null;
  /** IP já mascarado — o valor completo nunca sai desta função. */
  ipMascarado: string;
}

/** Visitantes do site (`website_visitor_logs`, RLS: admin/gestor). */
export function useVisitantesIdentificados() {
  return useQuery({
    queryKey: ['admin-seguranca', 'visitantes'],
    queryFn: async (): Promise<VisitanteIdentificado[]> => {
      const { data, error } = await supabase
        .from('website_visitor_logs')
        .select(
          'id, company_name, domain, page_viewed, referrer, duration_seconds, identified_at, legal_basis, consent_record_id, retention_expires_at, ip_address'
        )
        .order('identified_at', { ascending: false })
        .limit(LIMITE_VISITANTES);
      if (error) throw error;
      return (data ?? []).map(r => ({
        id: r.id,
        empresa: r.company_name,
        dominio: r.domain,
        pagina: r.page_viewed,
        origem: r.referrer,
        duracaoSegundos: r.duration_seconds,
        identificadoEm: r.identified_at,
        baseLegal: r.legal_basis,
        temConsentimento: r.consent_record_id !== null,
        retencaoExpiraEm: r.retention_expires_at,
        ipMascarado: mascararIp(r.ip_address),
      }));
    },
  });
}

// ---------------------------------------------------------------------------
// Evento de segurança manual
// ---------------------------------------------------------------------------

/** Registra evento manual por `log_security_event` (grava com o usuário logado). */
export function useRegistrarEventoSeguranca() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (evento: EventoManualNormalizado): Promise<string> => {
      const { data, error } = await supabase.rpc('log_security_event', {
        p_event_type: evento.tipo,
        p_severity: evento.severidade,
        p_description: evento.descricao,
        p_metadata: { origem: 'painel_admin_seguranca' },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['security-events'] });
      toast.success('Evento de segurança registrado.');
    },
    onError: () => {
      toast.error('Não foi possível registrar o evento. Tente novamente.');
    },
  });
}

// ---------------------------------------------------------------------------
// Status de MFA por usuário
// ---------------------------------------------------------------------------

export interface UsuarioMfa {
  id: string;
  nome: string;
  email: string | null;
  ativo: boolean;
  /** `null` = a consulta de `is_mfa_enabled` falhou para este usuário. */
  mfa: boolean | null;
}

/**
 * Usuários do sistema (vendedores com login) e o que `is_mfa_enabled` diz de
 * cada um. A função lê `user_mfa_settings` (TOTP/SMS registrados no sistema);
 * fatores do MFA nativo do Supabase Auth não são visíveis daqui.
 */
export function useStatusMfaUsuarios(pagina: number) {
  return useQuery({
    queryKey: ['admin-seguranca', 'mfa-usuarios', pagina],
    queryFn: async (): Promise<{ usuarios: UsuarioMfa[]; total: number }> => {
      const de = pagina * TAMANHO_PAGINA_MFA;
      const { data, error, count } = await supabase
        .from('salespeople')
        .select('id, name, email, is_active, auth_user_id', { count: 'exact' })
        .not('auth_user_id', 'is', null)
        .order('name')
        .range(de, de + TAMANHO_PAGINA_MFA - 1);
      if (error) throw error;

      const usuarios = await Promise.all(
        (data ?? []).map(async (p): Promise<UsuarioMfa> => {
          const { data: ativo, error: erroMfa } = await supabase.rpc('is_mfa_enabled', {
            check_user_id: p.auth_user_id as string,
          });
          return {
            id: p.id,
            nome: p.name,
            email: p.email,
            ativo: p.is_active,
            mfa: erroMfa ? null : ativo === true,
          };
        })
      );
      return { usuarios, total: count ?? usuarios.length };
    },
  });
}
