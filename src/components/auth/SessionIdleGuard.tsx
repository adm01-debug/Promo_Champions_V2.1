/**
 * Guard global do timeout de inatividade (docs/SECURITY.md: "30-minute idle
 * timeout"). Fica montado em ProtectedRoute, ou seja, em toda rota que exige
 * login — antes disso o relógio de sessão só existia dentro de
 * SessionManager, que aparece apenas na tela de Segurança, então quem não
 * abria essa tela nunca tinha a sessão verificada.
 *
 * Checagem a cada 60s: o usuário é deslogado até 1 minuto depois dos 30 de
 * inatividade. Não renderiza nada.
 */
import { useSessionManagement } from '@/hooks/useSessionManagement';

export function SessionIdleGuard() {
  useSessionManagement();
  return null;
}
