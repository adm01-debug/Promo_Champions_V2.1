import { RefreshCw, Target } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { mensagemDeErro } from '@/lib/mensagemDeErro';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  useCalibracoesDosDeals,
  useFaixasDeCalibracao,
  useRecalcularCalibracaoPorEtapa,
} from '@/hooks/revenue/useCalibracaoPorEtapa';
import { useUserRoles } from '@/hooks/useUserRoles';
import { formatBRL } from '@/lib/money';
import {
  ROTULO_DA_CONFIANCA,
  ROTULO_DA_FLAG,
  resumirFlags,
  type Confianca,
  type FlagDeCalibracao,
} from '@/lib/pipeline/calibracaoDeProbabilidade';

const COR_DA_FLAG: Record<string, string> = {
  overconfident: 'bg-destructive/15 text-destructive border-destructive/30',
  underconfident: 'bg-warning/15 text-warning border-warning/30',
  aligned: 'bg-success/15 text-success border-success/30',
};

const pct = (n: number | null | undefined) => `${Number(n ?? 0).toFixed(1)}%`;

/**
 * Calibração da probabilidade declarada por etapa contra o histórico real:
 * faixas (win_calibration_buckets) e desvio por negócio aberto
 * (win_probability_deal_calibrations).
 */
export function CalibracaoPorEtapaPanel() {
  const { isAdminOrManager } = useUserRoles();
  const faixasQ = useFaixasDeCalibracao();
  const dealsQ = useCalibracoesDosDeals();
  const recalcular = useRecalcularCalibracaoPorEtapa();

  const faixas = faixasQ.data ?? [];
  const deals = [...(dealsQ.data ?? [])].sort(
    (a, b) =>
      Math.abs(Number(b.calibration_delta ?? 0)) -
      Math.abs(Number(a.calibration_delta ?? 0))
  );
  const resumo = resumirFlags(deals);
  const carregando = faixasQ.isLoading || dealsQ.isLoading;
  const erro = faixasQ.error ?? dealsQ.error;

  return (
    <Card className="glass border-border/40">
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2 text-section-title">
            <Target className="h-4 w-4 text-primary" />
            Calibração da probabilidade por etapa
          </CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">
            Compara a probabilidade declarada de cada etapa com a taxa real de ganho do
            histórico.
          </p>
        </div>
        {isAdminOrManager && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => recalcular.mutate()}
            disabled={recalcular.isPending}
          >
            <RefreshCw
              className={`mr-1 h-4 w-4 ${recalcular.isPending ? 'animate-spin' : ''}`}
            />
            {recalcular.isPending ? 'Recalculando...' : 'Recalcular calibração'}
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-5">
        {carregando ? (
          <div className="space-y-2" data-testid="calibracao-carregando">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : erro ? (
          <div
            role="alert"
            className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm"
          >
            Não foi possível carregar a calibração: {mensagemDeErro(erro)}
          </div>
        ) : faixas.length === 0 && deals.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Ainda não há calibração calculada.
            {isAdminOrManager
              ? ' Use “Recalcular calibração” para gerar a partir do histórico de ganhos e perdas.'
              : ' Um admin ou gestor precisa gerá-la.'}
          </p>
        ) : (
          <>
            <div className="flex flex-wrap gap-2 text-sm">
              <Badge variant="outline" className={COR_DA_FLAG.overconfident}>
                {resumo.overconfident} otimista(s) demais
              </Badge>
              <Badge variant="outline" className={COR_DA_FLAG.underconfident}>
                {resumo.underconfident} conservador(es) demais
              </Badge>
              <Badge variant="outline" className={COR_DA_FLAG.aligned}>
                {resumo.aligned} alinhado(s)
              </Badge>
            </div>

            <div>
              <h4 className="mb-2 text-sm font-semibold">Taxa real por etapa</h4>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Etapa</TableHead>
                    <TableHead>Segmento</TableHead>
                    <TableHead>Faixa declarada</TableHead>
                    <TableHead className="text-right">Taxa real</TableHead>
                    <TableHead className="text-right">Amostra</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {faixas.map(f => (
                    <TableRow key={f.id}>
                      <TableCell>{f.stage}</TableCell>
                      <TableCell>{f.segment === 'all' ? 'Todos' : f.segment}</TableCell>
                      <TableCell>
                        {Number(f.bucket_min)}–{Number(f.bucket_max)}%
                      </TableCell>
                      <TableCell className="text-right">
                        {pct(f.actual_win_rate)}
                      </TableCell>
                      <TableCell className="text-right">{f.sample_size}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div>
              <h4 className="mb-2 text-sm font-semibold">
                Negócios abertos (maior desvio primeiro)
              </h4>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Negócio</TableHead>
                    <TableHead>Etapa</TableHead>
                    <TableHead className="text-right">Declarada</TableHead>
                    <TableHead className="text-right">Calibrada</TableHead>
                    <TableHead className="text-right">Delta</TableHead>
                    <TableHead>Confiança</TableHead>
                    <TableHead>Situação</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {deals.slice(0, 50).map(d => (
                    <TableRow key={d.id}>
                      <TableCell>
                        <div className="text-sm font-medium">
                          {d.sales?.client_name ?? '—'}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {d.sales ? formatBRL(d.sales.amount) : ''}
                        </div>
                      </TableCell>
                      <TableCell>{d.stage}</TableCell>
                      <TableCell className="text-right">
                        {pct(d.declared_probability)}
                      </TableCell>
                      <TableCell className="text-right">
                        {pct(d.calibrated_probability)}
                      </TableCell>
                      <TableCell className="text-right">
                        {Number(d.calibration_delta ?? 0) > 0 ? '+' : ''}
                        {Number(d.calibration_delta ?? 0).toFixed(1)} pp
                      </TableCell>
                      <TableCell>
                        {ROTULO_DA_CONFIANCA[d.confidence as Confianca] ?? d.confidence}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={COR_DA_FLAG[d.flag]}>
                          {ROTULO_DA_FLAG[d.flag as FlagDeCalibracao] ?? d.flag}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                  {deals.length === 0 && (
                    <TableRow>
                      <TableCell
                        colSpan={7}
                        className="py-4 text-center text-sm text-muted-foreground"
                      >
                        Nenhum negócio aberto calibrado.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
