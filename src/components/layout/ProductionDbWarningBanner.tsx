import { AlertTriangle } from 'lucide-react';
import { SUPABASE_URL } from '@/integrations/supabase/env';
import { deployEnv, isNonProductionBuildOnProductionDb } from '@/config/deployEnv';

/**
 * Faixa de aviso para build que não é de produção mas conversa com o banco de
 * produção — hoje, qualquer preview de PR na Vercel (não existe projeto
 * Supabase de staging; ver docs/STAGING.md).
 *
 * Sem isso, o preview é visualmente idêntico à produção: quem abre o link e
 * faz login com a conta real grava de verdade, sem saber. A faixa não é
 * fechável de propósito — o risco não passa enquanto o deploy estiver assim.
 *
 * Em produção não renderiza nada (retorno null antes de qualquer markup), e o
 * componente não entra no caminho crítico de nenhuma tela.
 */
export function ProductionDbWarningBanner() {
  if (!isNonProductionBuildOnProductionDb(SUPABASE_URL, deployEnv)) return null;

  const rotulo = deployEnv === 'preview' ? 'PREVIEW' : deployEnv.toUpperCase();

  return (
    <div
      role="alert"
      aria-live="polite"
      data-testid="production-db-warning"
      className="sticky top-0 z-[100] flex items-center justify-center gap-2 border-b border-amber-600/40 bg-amber-500 px-4 py-2 text-center text-sm font-medium text-amber-950"
    >
      <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0" />
      <span>
        <strong>{rotulo}</strong> — este ambiente de teste está conectado ao banco de{' '}
        <strong>produção</strong>. Tudo que você criar, editar ou apagar aqui é real.
      </span>
    </div>
  );
}
