import { DIMENSION_LABELS, classifyHealth, healthHsl } from './coachingHelpers';

interface Props {
  talk: number | null;
  questions: number | null;
  objections: number | null;
  sentiment: number | null;
  moments: number | null;
}

/**
 * Dimensão sem análise aparece como "não medido", não como barra vazia com 0:
 * a nota 0 existe e significa desempenho péssimo. Ver a migration
 * 20261202041500 e supabase/functions/aggregate-coaching-scorecard/pontuacao.ts.
 */
export const ScorecardDimensionsBar = ({
  talk,
  questions,
  objections,
  sentiment,
  moments,
}: Props) => {
  const rows = [
    { key: 'talk', score: talk },
    { key: 'questions', score: questions },
    { key: 'objections', score: objections },
    { key: 'sentiment', score: sentiment },
    { key: 'moments', score: moments },
  ];
  return (
    <div className="space-y-2">
      {rows.map(r => {
        const medido = typeof r.score === 'number' && Number.isFinite(r.score);
        const pct = medido ? Math.max(0, Math.min(100, r.score as number)) : 0;
        return (
          <div key={r.key} className="flex items-center gap-2">
            <span className="text-xs w-28 shrink-0 text-muted-foreground">
              {DIMENSION_LABELS[r.key]}
            </span>
            <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
              {medido && (
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: healthHsl(classifyHealth(r.score as number)),
                  }}
                />
              )}
            </div>
            {medido ? (
              <span className="text-xs tabular-nums w-8 text-right font-medium">
                {Math.round(r.score as number)}
              </span>
            ) : (
              <span
                className="text-[10px] w-8 text-right text-muted-foreground italic"
                title="Esta dimensão não foi analisada nesta call"
              >
                n/d
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
};
