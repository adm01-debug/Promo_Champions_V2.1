import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LineChart, ShieldCheck } from 'lucide-react';
import type { Insight, Projecao } from '@/pages/winLossInsights';

/**
 * Cartoes de leitura da lateral de /win-loss-analysis.
 *
 * Extraido de `WinLossAnalysisPage` porque os tres cartoes condicionais
 * levavam a complexidade da pagina a 21, e o orcamento do repo e 20 (medido
 * por `npm run lint:complexity`). O calculo continua em `winLossInsights.ts`;
 * aqui e so apresentacao.
 */
export interface InsightsDaLateralProps {
  ganho: Insight;
  perda: Insight;
  projecao: Projecao;
  totalWins: number;
  totalLosses: number;
}

export function InsightsDaLateral({
  ganho,
  perda,
  projecao,
  totalWins,
  totalLosses,
}: InsightsDaLateralProps) {
  return (
    <div className="space-y-6">
      <Card className="glass border-border/40">
        <CardHeader>
          <CardTitle className="text-section-title text-sm flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            Estratégia de Defesa
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
            <p className="text-xs font-semibold text-primary uppercase mb-1">
              Destaque de Ganho
            </p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {ganho.motivo ? (
                <>
                  <span className="text-foreground font-semibold">
                    &quot;{ganho.motivo}&quot;
                  </span>{' '}
                  aparece em {ganho.percentual}% das vitórias registradas (
                  {ganho.ocorrencias} de {totalWins}).
                </>
              ) : (
                'Nenhuma vitória com motivo registrado ainda. O motivo é preenchido no desfecho do negócio.'
              )}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-destructive/5 border border-destructive/20">
            <p className="text-xs font-semibold text-destructive uppercase mb-1">
              Vulnerabilidade
            </p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {perda.motivo ? (
                <>
                  <span className="text-foreground font-semibold">
                    &quot;{perda.motivo}&quot;
                  </span>{' '}
                  é o motivo mais citado nas perdas: {perda.percentual}% delas (
                  {perda.ocorrencias} de {totalLosses}).
                </>
              ) : (
                'Nenhuma perda com motivo registrado ainda.'
              )}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="glass border-primary/20 bg-primary/5">
        <CardHeader>
          <CardTitle className="text-section-title text-sm flex items-center gap-2 text-primary">
            <LineChart className="h-4 w-4" />
            Projeção de Melhoria
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {projecao.winRateProjetado !== null && projecao.motivo ? (
              <>
                Simulação: recuperar {Math.round(projecao.reducao * 100)}% das perdas por{' '}
                <span className="text-foreground font-semibold">
                  &quot;{projecao.motivo}&quot;
                </span>{' '}
                ({projecao.negociosRecuperados} negócio
                {projecao.negociosRecuperados === 1 ? '' : 's'}) levaria o win rate de{' '}
                {projecao.winRateAtual}% para{' '}
                <span className="text-foreground font-semibold">
                  {projecao.winRateProjetado}%
                </span>
                .
              </>
            ) : (
              'Sem perdas com motivo registrado, não há o que simular aqui.'
            )}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
