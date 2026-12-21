import { useMemo, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  useDispatchRate,
  useWebhooksEntrada,
  useWebhooksSaida,
} from '@/hooks/admin/useSaudeOperacional';
import {
  LIMIARES,
  OUTCOMES_ENTRADA,
  ROTULO_OUTCOME,
  calcularUsoRateLimit,
  entregaSaidaFalhou,
  resumirEntrada,
  resumirSaida,
} from '@/lib/ops/saudeOperacional';
import {
  BadgeSeveridade,
  EstadoConsulta,
  Indicador,
  OPCOES_JANELA_HORAS,
  formatarDataHora,
  idCurto,
} from './comum';

function SeletorJanela({
  valor,
  aoMudar,
}: {
  valor: string;
  aoMudar: (v: string) => void;
}) {
  return (
    <Select value={valor} onValueChange={aoMudar}>
      <SelectTrigger className="w-48" aria-label="Janela de tempo">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {OPCOES_JANELA_HORAS.map(o => (
          <SelectItem key={o.valor} value={o.valor}>
            {o.rotulo}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function Entrada() {
  const [outcome, setOutcome] = useState('all');
  const [horas, setHoras] = useState('24');
  const { data, isLoading, error, refetch } = useWebhooksEntrada({
    outcome,
    horas: Number(horas),
  });
  const resumo = useMemo(() => resumirEntrada(data ?? []), [data]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Webhooks de entrada</CardTitle>
        <CardDescription>
          Falha = rejeitado ou erro. Atenção a partir de{' '}
          {LIMIARES.webhooksEntrada.falhaPctAtencao}% de falhas, crítico a partir de{' '}
          {LIMIARES.webhooksEntrada.falhaPctCritico}% (mínimo de{' '}
          {LIMIARES.webhooksEntrada.amostraMinima} chamadas). A taxa considera só o filtro
          aplicado.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Select value={outcome} onValueChange={setOutcome}>
            <SelectTrigger className="w-44" aria-label="Filtrar por resultado">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os resultados</SelectItem>
              {OUTCOMES_ENTRADA.map(o => (
                <SelectItem key={o} value={o}>
                  {ROTULO_OUTCOME[o]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <SeletorJanela valor={horas} aoMudar={setHoras} />
          <BadgeSeveridade severidade={resumo.severidade} />
          <span className="text-xs text-muted-foreground">
            {resumo.total} chamada(s) · {resumo.falhaPct}% de falha
          </span>
        </div>
        <EstadoConsulta
          carregando={isLoading}
          erro={error}
          vazio={!data || data.length === 0}
          mensagemVazio="Nenhum webhook de entrada na janela e filtro escolhidos."
          aoTentarNovamente={() => void refetch()}
        >
          <div className="max-h-[420px] overflow-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Recebido em</TableHead>
                  <TableHead>Origem</TableHead>
                  <TableHead>Evento</TableHead>
                  <TableHead>Resultado</TableHead>
                  <TableHead className="text-right">HTTP</TableHead>
                  <TableHead>Erro</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(data ?? []).map(l => (
                  <TableRow key={l.id}>
                    <TableCell>{formatarDataHora(l.received_at)}</TableCell>
                    <TableCell>{l.source}</TableCell>
                    <TableCell>{l.event ?? '—'}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          l.outcome === 'error' || l.outcome === 'rejected'
                            ? 'destructive'
                            : l.outcome === 'accepted'
                              ? 'success'
                              : 'secondary'
                        }
                      >
                        {ROTULO_OUTCOME[l.outcome as keyof typeof ROTULO_OUTCOME] ??
                          l.outcome}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">{l.http_status}</TableCell>
                    <TableCell
                      className="max-w-xs truncate text-xs"
                      title={l.error_message ?? undefined}
                    >
                      {l.error_message ?? '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </EstadoConsulta>
      </CardContent>
    </Card>
  );
}

function Saida() {
  const [situacao, setSituacao] = useState<'todas' | 'falhas' | 'sucesso'>('todas');
  const [horas, setHoras] = useState('24');
  const { data, isLoading, error, refetch } = useWebhooksSaida({ horas: Number(horas) });
  const resumo = useMemo(() => resumirSaida(data ?? []), [data]);
  const linhas = useMemo(
    () =>
      (data ?? []).filter(l =>
        situacao === 'todas'
          ? true
          : situacao === 'falhas'
            ? entregaSaidaFalhou(l)
            : !entregaSaidaFalhou(l)
      ),
    [data, situacao]
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Webhooks de saída (entregas)</CardTitle>
        <CardDescription>
          Falha = status de falha, HTTP 400 ou mais, ou mensagem de erro. Mesmos limiares
          da entrada ({LIMIARES.webhooksSaida.falhaPctAtencao}% atenção,{' '}
          {LIMIARES.webhooksSaida.falhaPctCritico}% crítico).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Select value={situacao} onValueChange={v => setSituacao(v as typeof situacao)}>
            <SelectTrigger className="w-44" aria-label="Filtrar por situação">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todas as entregas</SelectItem>
              <SelectItem value="falhas">Só falhas</SelectItem>
              <SelectItem value="sucesso">Só sucesso</SelectItem>
            </SelectContent>
          </Select>
          <SeletorJanela valor={horas} aoMudar={setHoras} />
          <BadgeSeveridade severidade={resumo.severidade} />
          <span className="text-xs text-muted-foreground">
            {resumo.total} entrega(s) · {resumo.falhaPct}% de falha
          </span>
        </div>
        <EstadoConsulta
          carregando={isLoading}
          erro={error}
          vazio={linhas.length === 0}
          mensagemVazio="Nenhuma entrega de webhook na janela e filtro escolhidos."
          aoTentarNovamente={() => void refetch()}
        >
          <div className="max-h-[420px] overflow-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Quando</TableHead>
                  <TableHead>Webhook</TableHead>
                  <TableHead>Situação</TableHead>
                  <TableHead className="text-right">HTTP</TableHead>
                  <TableHead className="text-right">Tentativa</TableHead>
                  <TableHead>Erro</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {linhas.map(l => (
                  <TableRow key={l.id}>
                    <TableCell>{formatarDataHora(l.created_at)}</TableCell>
                    <TableCell>{l.webhooks?.name ?? idCurto(l.webhook_id)}</TableCell>
                    <TableCell>
                      <Badge variant={entregaSaidaFalhou(l) ? 'destructive' : 'success'}>
                        {l.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {l.response_status ?? '—'}
                    </TableCell>
                    <TableCell className="text-right">{l.attempt ?? '—'}</TableCell>
                    <TableCell
                      className="max-w-xs truncate text-xs"
                      title={l.error_message ?? undefined}
                    >
                      {l.error_message ?? '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </EstadoConsulta>
      </CardContent>
    </Card>
  );
}

function RateLimit() {
  const { data, isLoading, error, refetch } = useDispatchRate(1);
  const uso = useMemo(
    () => (data ? calcularUsoRateLimit(data.disparos, data.limites) : []),
    [data]
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Disparos por assinatura (última hora)</CardTitle>
        <CardDescription>
          Pico de disparos num mesmo minuto contra o limite da assinatura. Atenção a
          partir de {LIMIARES.dispatchRate.usoPctAtencao}% do limite, crítico a partir de{' '}
          {LIMIARES.dispatchRate.usoPctCritico}%.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <EstadoConsulta
          carregando={isLoading}
          erro={error}
          vazio={uso.length === 0}
          mensagemVazio="Nenhum disparo registrado na última hora (ou a leitura de webhook_dispatch_rate ainda não foi liberada para admin)."
          aoTentarNovamente={() => void refetch()}
        >
          {data?.limitesIndisponiveis && (
            <p className="mb-2 text-xs text-warning">
              Limites das assinaturas indisponíveis: mostrando só a contagem de disparos.
            </p>
          )}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Assinatura</TableHead>
                <TableHead className="text-right">Último minuto</TableHead>
                <TableHead className="text-right">Pico/min</TableHead>
                <TableHead className="text-right">Limite/min</TableHead>
                <TableHead className="text-right">Uso</TableHead>
                <TableHead>Situação</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {uso.map(u => (
                <TableRow key={u.subscription_id}>
                  <TableCell className="max-w-xs truncate">
                    {u.url ?? idCurto(u.subscription_id)}
                  </TableCell>
                  <TableCell className="text-right">{u.disparosUltimoMin}</TableCell>
                  <TableCell className="text-right">{u.picoPorMin}</TableCell>
                  <TableCell className="text-right">{u.limitePorMin ?? '—'}</TableCell>
                  <TableCell className="text-right">
                    {u.usoPct !== null ? `${u.usoPct}%` : '—'}
                  </TableCell>
                  <TableCell>
                    <BadgeSeveridade severidade={u.severidade} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </EstadoConsulta>
      </CardContent>
    </Card>
  );
}

export function WebhooksTab() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-1">
        <Indicador
          rotulo="Origem dos dados"
          valor={
            <span className="text-sm font-medium">
              webhook_inbound_log · webhook_deliveries · webhook_dispatch_rate
            </span>
          }
        />
      </div>
      <Entrada />
      <Saida />
      <RateLimit />
    </div>
  );
}
