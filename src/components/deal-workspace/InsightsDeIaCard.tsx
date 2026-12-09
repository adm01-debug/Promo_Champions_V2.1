import { Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAiSalesInsights } from '@/hooks/deal-workspace/useAiSalesInsights';
import {
  confiancaEmPorcentagem,
  lerInsight,
  rotuloDoTipoDeInsight,
} from '@/lib/pipeline/insightsDeIA';
import { EstadoDaConsulta } from './EstadoDaConsulta';

export function InsightsDeIaCard({ saleId }: { saleId: string }) {
  const { data, isLoading, error, refetch } = useAiSalesInsights(saleId);
  const insights = data ?? [];

  return (
    <Card className="glass border-border/40">
      <CardHeader className="space-y-0">
        <CardTitle className="flex items-center gap-2 text-section-title">
          <Sparkles className="h-4 w-4 text-primary" />
          Insights de IA
        </CardTitle>
      </CardHeader>
      <CardContent>
        <EstadoDaConsulta
          isLoading={isLoading}
          error={error}
          isEmpty={insights.length === 0}
          textoVazio="Nenhum insight de IA gerado para este negócio ainda."
          onRetry={() => refetch()}
        >
          <ul className="space-y-3">
            {insights.map(i => {
              const leitura = lerInsight(i.insight_content);
              const confianca = confiancaEmPorcentagem(i.confidence_score);
              return (
                <li key={i.id} className="rounded-lg border border-border/40 p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">
                      {leitura.titulo ?? rotuloDoTipoDeInsight(i.insight_type)}
                    </span>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">
                        {rotuloDoTipoDeInsight(i.insight_type)}
                      </Badge>
                      {confianca !== null && (
                        <Badge variant="secondary">{confianca}% confiança</Badge>
                      )}
                    </div>
                  </div>
                  {leitura.texto && <p className="mt-2">{leitura.texto}</p>}
                  {leitura.detalhes.length > 0 && (
                    <dl className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 text-xs text-muted-foreground sm:grid-cols-2">
                      {leitura.detalhes.map(d => (
                        <div key={d.chave} className="flex gap-1">
                          <dt className="font-medium">{d.chave}:</dt>
                          <dd className="break-words">{d.valor}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  <p className="mt-2 text-[11px] text-muted-foreground">
                    {new Date(i.created_at).toLocaleString('pt-BR', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </p>
                </li>
              );
            })}
          </ul>
        </EstadoDaConsulta>
      </CardContent>
    </Card>
  );
}
