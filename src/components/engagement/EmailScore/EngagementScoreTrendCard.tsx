import { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Activity, ArrowDownRight, ArrowRight, ArrowUpRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  useEmailEngagementLeaderboard,
  useEmailEngagementScoreHistory,
  type EngagementHistoryWindow,
  type EngagementTrendDirection,
} from '@/hooks/engagement/useEmailEngagementScore';
import {
  TIER_META,
  type EngagementTier,
} from '@/components/engagement/EmailScore/engagementScoreHelpers';

const DIRECAO_META: Record<
  EngagementTrendDirection,
  { rotulo: string; icone: typeof ArrowUpRight; classe: string }
> = {
  subiu: { rotulo: 'Esquentou', icone: ArrowUpRight, classe: 'text-success' },
  caiu: { rotulo: 'Esfriou', icone: ArrowDownRight, classe: 'text-destructive' },
  estavel: { rotulo: 'Estável', icone: ArrowRight, classe: 'text-muted-foreground' },
};

export function mensagemDeErro(error: unknown): string {
  const bruto = (error as { message?: unknown } | null)?.message;
  const msg = typeof bruto === 'string' ? bruto : '';
  if (msg.includes('permission denied') || msg.includes('row-level security'))
    return 'Você não tem acesso ao histórico deste negócio.';
  return msg || 'Falha ao carregar o histórico de engajamento.';
}

export function faixaAtual(tier: string | undefined): EngagementTier {
  return tier === 'cold' || tier === 'warm' || tier === 'hot' || tier === 'champion'
    ? tier
    : 'cold';
}

interface Props {
  limiteDeNegocios?: number;
}

export function EngagementScoreTrendCard({ limiteDeNegocios = 100 }: Props) {
  const [saleId, setSaleId] = useState<string>('');
  const [janela, setJanela] = useState<EngagementHistoryWindow>(90);
  const { data: negocios, isLoading: carregandoNegocios } =
    useEmailEngagementLeaderboard(limiteDeNegocios);
  const {
    data: tendencia,
    isLoading,
    error,
  } = useEmailEngagementScoreHistory(saleId || undefined, janela);

  const pontos = (tendencia?.pontos ?? []).map(ponto => ({
    data: format(new Date(ponto.captured_at), 'dd/MM', { locale: ptBR }),
    score: ponto.score,
    faixa: TIER_META[faixaAtual(ponto.tier)].label,
  }));
  const direcao = DIRECAO_META[tendencia?.direcao ?? 'estavel'];
  const IconeDirecao = direcao.icone;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-section-title flex items-center gap-2">
          <Activity className="h-4 w-4 text-primary" /> Esquentou ou esfriou?
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Evolução da pontuação de e-mail de um negócio, para saber se vale ligar agora ou
          se o cliente está se afastando.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Select value={saleId} onValueChange={setSaleId} disabled={carregandoNegocios}>
            <SelectTrigger className="w-full sm:w-[280px]" aria-label="Negócio">
              <SelectValue placeholder="Escolha um negócio" />
            </SelectTrigger>
            <SelectContent>
              {(negocios ?? []).map(negocio => (
                <SelectItem key={negocio.sale_id} value={negocio.sale_id}>
                  {negocio.client_name ?? 'Sem nome'} · {negocio.score}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={String(janela)}
            onValueChange={valor => setJanela(Number(valor) as EngagementHistoryWindow)}
          >
            <SelectTrigger className="w-[150px]" aria-label="Período">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="30">Últimos 30 dias</SelectItem>
              <SelectItem value="90">Últimos 90 dias</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {!saleId ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            Escolha um negócio acima para ver a evolução do engajamento.
          </p>
        ) : error ? (
          <Alert variant="destructive">
            <AlertDescription>{mensagemDeErro(error)}</AlertDescription>
          </Alert>
        ) : isLoading ? (
          <Skeleton className="h-[220px] w-full" />
        ) : pontos.length < 2 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            Sem histórico suficiente nesta janela. O histórico começa a acumular na
            primeira mudança de pontuação depois do cadastro do negócio.
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="outline" className={`gap-1 ${direcao.classe}`}>
                <IconeDirecao className="h-3 w-3" /> {direcao.rotulo}
              </Badge>
              <span className="text-sm text-muted-foreground tabular-nums">
                {tendencia?.primeiro} → {tendencia?.ultimo} pontos (
                {(tendencia?.variacao ?? 0) > 0 ? '+' : ''}
                {tendencia?.variacao})
              </span>
              <span className="text-xs text-muted-foreground">
                {pontos.length} registros
              </span>
            </div>
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={pontos}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="data" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={valor => [`${Number(valor ?? 0)} pontos`, 'Score']}
                    labelFormatter={rotulo => `Dia ${rotulo}`}
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="hsl(var(--primary))"
                    fill="hsl(var(--primary))"
                    fillOpacity={0.18}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
