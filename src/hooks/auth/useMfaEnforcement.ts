import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useFeatureFlags } from '@/hooks/useFeatureFlags';

/**
 * 2FA obrigatorio por organizacao.
 *
 * docs/SECURITY.md:17 declara "Can be enforced organization-wide" na secao de
 * 2FA, e a capacidade nao existia: ProtectedRoute checava papel e nada mais, e
 * a varredura por require_mfa|mfa_enforced|enforce_mfa|mfaRequired|requireMfa
 * em src/ e supabase/ achava so o desafio de login de quem JA tem fator e o
 * auto-cadastro. Item F2779 da auditoria de 29/11.
 *
 * Desenho:
 *   - a exigencia vem da feature flag `security.mfa_enforced`, cadastrada
 *     desligada em 20261202013500. Ligar e decisao do dono, na tela de Feature
 *     Flags, sem deploy;
 *   - a consulta do fator so acontece com a flag LIGADA (`enabled` do
 *     useQuery). Com a flag desligada — o estado de hoje — este hook nao
 *     adiciona nenhuma chamada a rota nenhuma;
 *   - enquanto carrega, NAO exige nada: bloquear por dado incompleto tiraria o
 *     sistema do ar para todos num erro de rede.
 */

/** Caminhos que precisam continuar acessiveis, ou o cadastro ficaria impossivel. */
export const ROTAS_ISENTAS_DE_MFA = [
  '/configuracoes',
  '/auth',
  '/acesso-negado',
  '/seguranca',
] as const;

export function caminhoIsentoDeMfa(pathname: string): boolean {
  return ROTAS_ISENTAS_DE_MFA.some(
    rota => pathname === rota || pathname.startsWith(`${rota}/`)
  );
}

/**
 * Decisao pura: o usuario deve ser levado ao cadastro de fator?
 *
 * Separada do hook para poder ser testada sem React nem Supabase — e porque a
 * regra ("carregando nao exige", "rota de cadastro nunca redireciona") e o que
 * de fato precisa de teste.
 */
export function deveExigirCadastroDeFator(entrada: {
  exigido: boolean;
  carregando: boolean;
  temFatorVerificado: boolean | undefined;
  pathname: string;
}): boolean {
  const { exigido, carregando, temFatorVerificado, pathname } = entrada;
  if (!exigido) return false;
  if (carregando) return false;
  if (temFatorVerificado !== false) return false;
  return !caminhoIsentoDeMfa(pathname);
}

export function useMfaEnforcement(pathname: string) {
  const { user } = useAuth();
  const { isEnabled, isLoading: carregandoFlags } = useFeatureFlags();
  const exigido = isEnabled('security.mfa_enforced');

  const { data: temFatorVerificado, isLoading: carregandoFator } = useQuery({
    queryKey: ['mfa-fator-verificado', user?.id],
    enabled: exigido && !!user,
    queryFn: async (): Promise<boolean> => {
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (error) throw error;
      const totp = data?.totp ?? [];
      return totp.some(fator => fator.status === 'verified');
    },
    staleTime: 5 * 60_000,
  });

  const precisaCadastrar = deveExigirCadastroDeFator({
    exigido,
    carregando: carregandoFlags || carregandoFator,
    temFatorVerificado,
    pathname,
  });

  return { exigido, precisaCadastrar };
}
