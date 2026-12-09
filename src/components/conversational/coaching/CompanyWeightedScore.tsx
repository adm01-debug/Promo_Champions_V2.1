import { useMemo } from 'react';
import { useCoachingScorecardConfig } from '@/hooks/coaching/useCoachingConfig';
import { notaPonderada, pesosDaEmpresa } from './coachingConfig';
import type { CoachingScorecard } from './coachingHelpers';

/**
 * Nota geral recalculada com os pesos que o admin definiu em
 * "Configuração de Coaching". Sem configuração válida não renderiza nada:
 * vale a nota padrão do cálculo automático.
 */
export function CompanyWeightedScore({ scorecard }: { scorecard: CoachingScorecard }) {
  const { data } = useCoachingScorecardConfig();
  const resultado = useMemo(() => {
    const pesos = data ? pesosDaEmpresa(data) : null;
    if (!pesos) return null;
    return notaPonderada(
      {
        talk: scorecard.talk_score,
        questions: scorecard.question_score,
        objections: scorecard.objection_score,
        sentiment: scorecard.sentiment_score,
        moments: scorecard.moments_score,
      },
      pesos
    );
  }, [data, scorecard]);

  if (!resultado) return null;
  return (
    <p className="text-[11px] text-muted-foreground" data-testid="nota-ponderada">
      Nota pelos pesos da empresa:{' '}
      <strong className="text-foreground">{resultado.nota}</strong>
      {resultado.cobertura < 1 &&
        ` (sobre ${Math.round(resultado.cobertura * 100)}% do peso medido)`}
    </p>
  );
}
