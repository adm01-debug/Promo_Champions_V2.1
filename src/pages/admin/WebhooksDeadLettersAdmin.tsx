import { useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { ArrowLeft, RefreshCw, AlertTriangle, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { PageTransition } from '@/components/transitions/PageTransition';
import { WebhookDeadLetterPanel } from '@/components/win-loss/WebhookDeadLetterPanel';
import { ReplayStatusByIdPanel } from '@/components/win-loss/ReplayStatusByIdPanel';
import { ReplayInvocationsPanel } from '@/components/win-loss/ReplayInvocationsPanel';
import { BroadcastSemAssinantePanel } from '@/components/win-loss/BroadcastSemAssinantePanel';
import { useWebhookSubscriptions } from '@/hooks/win-loss/useWebhookSubscriptions';
import { useDeadLettersCounts } from '@/hooks/win-loss/useDeadLettersCounts';
import { useDeadLetterErrorGroups } from '@/hooks/win-loss/useDeadLetterErrorGroups';
import { useQueryClient } from '@tanstack/react-query';

type DateRange = 'all' | '24h' | '7d' | '30d';

function StatusStat({
  label,
  value,
  tone,
  falhou,
}: {
  label: string;
  value: number | undefined;
  tone: 'warn' | 'muted' | 'ok';
  falhou?: boolean;
}) {
  const toneClass =
    tone === 'warn'
      ? 'text-destructive'
      : tone === 'ok'
        ? 'text-success'
        : 'text-muted-foreground';
  // Sem dado nao e zero: o operador precisa saber que a contagem nao carregou.
  const texto = falhou ? '—' : value === undefined ? '…' : String(value);
  return (
    <div className="rounded-lg border bg-card px-4 py-3">
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p
        className={`text-2xl font-semibold mt-1 ${falhou || value === undefined ? 'text-muted-foreground' : toneClass}`}
        title={falhou ? 'Nao foi possivel contar: a consulta falhou' : undefined}
      >
        {texto}
      </p>
    </div>
  );
}

function WebhooksDeadLettersAdminContent() {
  const qc = useQueryClient();
  const { list: subsList } = useWebhookSubscriptions();
  const {
    data: counts,
    isError: contagemFalhou,
    refetch: recarregarContagem,
  } = useDeadLettersCounts();

  const [filterText, setFilterText] = useState('');
  const [filterSubscriptionId, setFilterSubscriptionId] = useState<string>('all');
  const [filterEvent, setFilterEvent] = useState<string>('all');
  const [filterErrorGroup, setFilterErrorGroup] = useState<string>('all');
  const [dateRange, setDateRange] = useState<DateRange>('all');
  const { data: errorGroups } = useDeadLetterErrorGroups();

  const subscriptions = useMemo(() => subsList.data ?? [], [subsList.data]);
  const eventOptions = useMemo(() => {
    const set = new Set<string>();
    subscriptions.forEach(s => s.events?.forEach(e => set.add(e)));
    return Array.from(set).sort();
  }, [subscriptions]);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['winloss-dead-letters'] });
    qc.invalidateQueries({ queryKey: ['winloss-dead-letter-error-groups'] });
  };

  return (
    <>
      <Helmet>
        <title>Dead-Letters de Webhooks | Admin · Promo Champions</title>
        <meta
          name="description"
          content="Gerencie e reprocesse webhooks com falha persistente: filtros por status, assinatura e evento, ações em lote."
        />
      </Helmet>

      <div className="p-6 space-y-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Button asChild variant="ghost" size="sm" className="-ml-2 h-8">
                <Link to="/admin">
                  <ArrowLeft className="h-4 w-4 mr-1" />
                  Voltar
                </Link>
              </Button>
            </div>
            <h1 className="text-page-title gradient-text flex items-center gap-2">
              <AlertTriangle className="h-7 w-7 text-amber-500" aria-hidden />
              Dead-Letters de Webhooks
            </h1>
            <p className="text-muted-foreground text-sm">
              Webhooks que esgotaram retries. Filtre, inspecione o payload e reprocesse em
              lote.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={refresh} className="gap-2">
            <RefreshCw className="h-4 w-4" />
            Atualizar
          </Button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatusStat
            label="Pendentes"
            value={counts?.pending}
            tone="warn"
            falhou={contagemFalhou}
          />
          <StatusStat
            label="Em replay"
            value={counts?.replaying}
            tone="muted"
            falhou={contagemFalhou}
          />
          <StatusStat
            label="Reprocessados"
            value={counts?.replayed}
            tone="ok"
            falhou={contagemFalhou}
          />
          <StatusStat
            label="Arquivados"
            value={counts?.archived}
            tone="muted"
            falhou={contagemFalhou}
          />
        </div>
        {contagemFalhou && (
          <p className="text-sm text-destructive">
            Nao foi possivel contar os dead-letters — os numeros acima nao estao zerados,
            estao desconhecidos.{' '}
            <button
              type="button"
              className="underline underline-offset-2"
              onClick={() => void recarregarContagem()}
            >
              Tentar de novo
            </button>
          </p>
        )}

        <Tabs defaultValue="list" className="space-y-4">
          <TabsList>
            <TabsTrigger value="list">Lista & filtros</TabsTrigger>
            <TabsTrigger value="by-id">Status por ID</TabsTrigger>
            <TabsTrigger value="audit">Auditoria</TabsTrigger>
            <TabsTrigger value="sem-assinante">Sem assinante</TabsTrigger>
          </TabsList>

          <TabsContent value="list" className="space-y-6 mt-0">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-section-title flex items-center gap-2">
                  <Search className="h-4 w-4" />
                  Filtros
                  {(filterText ||
                    filterSubscriptionId !== 'all' ||
                    filterEvent !== 'all' ||
                    filterErrorGroup !== 'all' ||
                    dateRange !== 'all') && (
                    <Badge variant="secondary" className="text-[10px]">
                      Ativos
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-5 gap-3">
                <div className="md:col-span-2">
                  <Input
                    placeholder="Buscar evento, URL, request_id ou erro…"
                    value={filterText}
                    onChange={e => setFilterText(e.target.value)}
                    aria-label="Buscar dead-letters"
                  />
                </div>
                <Select
                  value={filterSubscriptionId}
                  onValueChange={setFilterSubscriptionId}
                >
                  <SelectTrigger aria-label="Filtrar por assinatura">
                    <SelectValue placeholder="Assinatura" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas as assinaturas</SelectItem>
                    {subscriptions.map(s => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.url.length > 50 ? `${s.url.slice(0, 50)}…` : s.url}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={filterErrorGroup} onValueChange={setFilterErrorGroup}>
                  <SelectTrigger aria-label="Filtrar por tipo de erro">
                    <SelectValue placeholder="Tipo de erro" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os erros</SelectItem>
                    {(errorGroups ?? []).map(g => (
                      <SelectItem key={g.key} value={g.key}>
                        {g.label} · {g.count}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="grid grid-cols-2 gap-2">
                  <Select value={filterEvent} onValueChange={setFilterEvent}>
                    <SelectTrigger aria-label="Filtrar por evento">
                      <SelectValue placeholder="Evento" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos eventos</SelectItem>
                      {eventOptions.map(e => (
                        <SelectItem key={e} value={e}>
                          {e}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select
                    value={dateRange}
                    onValueChange={v => setDateRange(v as DateRange)}
                  >
                    <SelectTrigger aria-label="Filtrar por período">
                      <SelectValue placeholder="Período" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tudo</SelectItem>
                      <SelectItem value="24h">Últimas 24h</SelectItem>
                      <SelectItem value="7d">Últimos 7 dias</SelectItem>
                      <SelectItem value="30d">Últimos 30 dias</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            <WebhookDeadLetterPanel
              fullWidth
              filterText={filterText}
              filterSubscriptionId={
                filterSubscriptionId === 'all' ? undefined : filterSubscriptionId
              }
              filterEvent={filterEvent === 'all' ? undefined : filterEvent}
              filterErrorGroup={filterErrorGroup === 'all' ? undefined : filterErrorGroup}
              dateRange={dateRange}
            />
          </TabsContent>

          <TabsContent value="by-id" className="mt-0">
            <ReplayStatusByIdPanel />
          </TabsContent>

          <TabsContent value="audit" className="mt-0">
            <ReplayInvocationsPanel />
          </TabsContent>

          <TabsContent value="sem-assinante" className="mt-0">
            <BroadcastSemAssinantePanel />
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}

export default function WebhooksDeadLettersAdmin() {
  return (
    <ProtectedRoute requireAdminOrManager>
      <PageTransition>
        <WebhooksDeadLettersAdminContent />
      </PageTransition>
    </ProtectedRoute>
  );
}
