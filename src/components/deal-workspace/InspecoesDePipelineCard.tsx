import { useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useDealRiskSignals } from '@/hooks/deal-workspace/useDealRiskSignals';
import { useNegocio } from '@/hooks/deal-workspace/useDealSale';
import {
  usePipelineInspections,
  useRegisterInspection,
} from '@/hooks/deal-workspace/usePipelineInspections';
import { useUserRoles } from '@/hooks/useUserRoles';
import { formatBRL } from '@/lib/money';
import {
  ROTULO_DA_CATEGORIA,
  contarSinaisDaInspecao,
  variacaoDaInspecao,
  type CategoriaDeForecast,
} from '@/lib/pipeline/inspecaoDePipeline';
import { EstadoDaConsulta } from './EstadoDaConsulta';

const formatarData = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
    : '—';

export function InspecoesDePipelineCard({ saleId }: { saleId: string }) {
  const { isAdminOrManager } = useUserRoles();
  const { data, isLoading, error, refetch } = usePipelineInspections(saleId);
  const { data: negocio } = useNegocio(saleId);
  const { data: sinais } = useDealRiskSignals(saleId);
  const registrar = useRegisterInspection(saleId);
  const [notes, setNotes] = useState('');
  const [nextSteps, setNextSteps] = useState('');

  const inspecoes = data ?? [];
  const abertos = (sinais ?? []).filter(s => s.resolved_at === null);

  return (
    <Card className="glass border-border/40">
      <CardHeader className="space-y-0">
        <CardTitle className="flex items-center gap-2 text-section-title">
          <Search className="h-4 w-4 text-primary" />
          Inspeções de pipeline
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isAdminOrManager ? (
          <form
            className="space-y-3 rounded-lg border border-border/50 p-3"
            aria-label="Registrar inspeção"
            onSubmit={e => {
              e.preventDefault();
              registrar.mutate(
                {
                  entrada: { notes, next_steps: nextSteps },
                  sinaisAbertos: abertos.map(s => ({
                    id: s.id,
                    signal_type: s.signal_type,
                    severity: s.severity,
                    description: s.description,
                  })),
                },
                {
                  onSuccess: () => {
                    setNotes('');
                    setNextSteps('');
                  },
                }
              );
            }}
          >
            {negocio && (
              <p className="text-xs text-muted-foreground">
                A inspeção grava a foto de agora: status <strong>{negocio.status}</strong>
                , valor <strong>{formatBRL(negocio.amount)}</strong>, forecast{' '}
                <strong>
                  {ROTULO_DA_CATEGORIA[
                    negocio.forecast_category as CategoriaDeForecast
                  ] ?? 'sem categoria'}
                </strong>{' '}
                e {abertos.length} sinal(is) de risco aberto(s).
              </p>
            )}
            <div className="space-y-1">
              <Label htmlFor="insp-notas">Observações da revisão</Label>
              <Textarea
                id="insp-notas"
                rows={2}
                value={notes}
                onChange={e => setNotes(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="insp-passos">
                Próximos passos acordados (um por linha)
              </Label>
              <Textarea
                id="insp-passos"
                rows={3}
                value={nextSteps}
                onChange={e => setNextSteps(e.target.value)}
              />
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={registrar.isPending}>
                {registrar.isPending ? 'Registrando...' : 'Registrar inspeção'}
              </Button>
            </div>
          </form>
        ) : (
          <p className="text-xs text-muted-foreground">
            Somente admin ou gestor registra inspeções; aqui você acompanha o histórico.
          </p>
        )}

        <EstadoDaConsulta
          isLoading={isLoading}
          error={error}
          isEmpty={inspecoes.length === 0}
          textoVazio="Nenhuma inspeção registrada para este negócio."
          onRetry={() => refetch()}
        >
          <ol className="space-y-3">
            {inspecoes.map((i, idx) => {
              const variacao = variacaoDaInspecao(i, inspecoes[idx + 1]);
              return (
                <li key={i.id} className="rounded-lg border border-border/40 p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">{formatarData(i.created_at)}</span>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">
                        {i.status_at_inspection ?? 'sem status'}
                      </Badge>
                      <Badge variant="outline">
                        {i.amount_at_inspection != null
                          ? formatBRL(Number(i.amount_at_inspection))
                          : 'sem valor'}
                      </Badge>
                      {i.forecast_category_at_inspection && (
                        <Badge variant="outline">
                          {ROTULO_DA_CATEGORIA[
                            i.forecast_category_at_inspection as CategoriaDeForecast
                          ] ?? i.forecast_category_at_inspection}
                        </Badge>
                      )}
                      <Badge variant="secondary">
                        {contarSinaisDaInspecao(i.risk_signals)} sinal(is) de risco
                      </Badge>
                    </div>
                  </div>
                  {variacao && (variacao.statusMudou || variacao.deltaValor) && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                      <ArrowRight className="h-3 w-3" />
                      Desde a inspeção anterior:
                      {variacao.statusMudou && ' mudou de etapa'}
                      {variacao.deltaValor
                        ? ` · valor ${variacao.deltaValor > 0 ? '+' : ''}${formatBRL(variacao.deltaValor)}`
                        : ''}
                    </p>
                  )}
                  {i.notes && <p className="mt-2">{i.notes}</p>}
                  {(i.next_steps_agreed ?? []).length > 0 && (
                    <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs text-muted-foreground">
                      {(i.next_steps_agreed ?? []).map(p => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ol>
        </EstadoDaConsulta>
      </CardContent>
    </Card>
  );
}
