import { ReactNode, useRef } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useUserRoles, AppRole } from '@/hooks/useUserRoles';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { SmartSkeleton } from '@/components/skeletons/SmartSkeleton';
import { useMfaEnforcement } from '@/hooks/auth/useMfaEnforcement';
import { SessionIdleGuard } from '@/components/auth/SessionIdleGuard';

interface ProtectedRouteProps {
  children: ReactNode;
  requiredRole?: AppRole | AppRole[];
  requireAdminOrManager?: boolean;
  /** Admin, gestor ou Coordenador Comercial (decide desconto acima da alcada). */
  requireCommercialApproval?: boolean;
  fallbackPath?: string;
}

export function ProtectedRoute({
  children,
  requiredRole,
  requireAdminOrManager = false,
  requireCommercialApproval = false,
  fallbackPath = '/acesso-negado',
}: ProtectedRouteProps) {
  const { user, isLoading: isAuthLoading } = useAuth();
  const {
    currentUserRole,
    isLoadingCurrentRole,
    isAdminOrManager,
    canApproveCommercialDiscount,
  } = useUserRoles();
  const location = useLocation();
  // 2FA obrigatorio por organizacao (docs/SECURITY.md:17). Com a flag
  // `security.mfa_enforced` desligada — o estado de hoje — este hook nao faz
  // nenhuma consulta e `precisaCadastrar` e sempre false.
  const { precisaCadastrar } = useMfaEnforcement(location.pathname);
  const hasLoggedRef = useRef(false);
  const needsRoleCheck =
    requireAdminOrManager || requireCommercialApproval || Boolean(requiredRole);

  // Log access denied attempt
  const logAccessDenied = async (requiredRoleLabel: string) => {
    if (!user || hasLoggedRef.current) return;
    hasLoggedRef.current = true;

    try {
      await supabase.from('access_denied_logs').insert({
        user_id: user.id,
        user_email: user.email,
        attempted_path: location.pathname,
        user_role: currentUserRole?.role || 'unknown',
        required_role: requiredRoleLabel,
        user_agent: navigator.userAgent,
      });
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('Failed to log access denied:', error);
      }
    }
  };

  // Show loading state while checking auth. Only block on roles for routes that require them.
  if (isAuthLoading || (needsRoleCheck && isLoadingCurrentRole)) {
    return <SmartSkeleton />;
  }

  // Redirect to auth if not logged in (preserve original destination for deep links)
  if (!user) {
    return <Navigate to="/auth" replace state={{ from: location }} />;
  }

  // 2FA obrigatorio: leva ao cadastro em vez de bloquear. Nao derruba sessao e
  // nao vale para as rotas isentas (senao o proprio cadastro ficaria
  // inalcancavel) — ver ROTAS_ISENTAS_DE_MFA.
  if (precisaCadastrar) {
    return <Navigate to="/configuracoes?mfa=obrigatorio" replace />;
  }

  // Check for admin or manager requirement
  if (requireAdminOrManager && !isAdminOrManager) {
    logAccessDenied('admin ou manager');
    return <Navigate to={fallbackPath} replace />;
  }

  if (requireCommercialApproval && !canApproveCommercialDiscount) {
    logAccessDenied('admin, manager ou coordenador comercial');
    return <Navigate to={fallbackPath} replace />;
  }

  // Check for specific role requirement
  if (requiredRole) {
    const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
    const hasRequiredRole = roles.some(role => currentUserRole?.role === role);

    if (!hasRequiredRole) {
      logAccessDenied(roles.join(' ou '));
      return <Navigate to={fallbackPath} replace />;
    }
  }

  return (
    <>
      <SessionIdleGuard />
      {children}
    </>
  );
}
