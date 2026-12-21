/**
 * PlatformDiagnosticsPanel — tela para as cinco RPCs de diagnóstico que o
 * banco já expunha sem nenhuma chamada no front: jobs do pg_cron, saúde de WAL
 * e transações, exposição de funções SECURITY DEFINER, consultas mais caras e
 * violações de CSP reportadas pelo navegador em produção.
 *
 * Admin-only pela própria RPC (has_role / 42501). Para quem não é admin, as
 * três primeiras devolvem vazio e as duas últimas devolvem erro de permissão.
 */
import {
  useCronJobs,
  useWalHealth,
  useSecurityDefinerExposure,
  useTopQueries,
  useCspViolations,
  mensagemDeErro,
  exposicaoArriscada,
} from '@/hooks/admin/usePlatformDiagnostics';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

function Erro({ error }: { error: unknown }) {
  return <p className="text-sm text-destructive">{mensagemDeErro(error)}</p>;
}

function Carregando() {
  return (
    <div className="space-y-2">
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
      <Skeleton className="h-4 w-4/6" />
    </div>
  );
}

function Vazio({ texto }: { texto: string }) {
  return <p className="text-sm text-muted-foreground">{texto}</p>;
}

function segundosEmTexto(segundos: number | null): string {
  if (segundos === null || segundos === undefined) return '—';
  if (segundos < 60) return `${Math.round(segundos)}s`;
  if (segundos < 3600) return `${Math.round(segundos / 60)} min`;
  return `${(segundos / 3600).toFixed(1)} h`;
}

function bytesEmTexto(bytes: string | null): string {
  if (bytes === null || bytes === undefined) return '—';
  const n = Number(bytes);
  if (!Number.isFinite(n)) return String(bytes);
  if (n < 1024) return `${n} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}

function SaudeDoBanco() {
  const { data, isLoading, error } = useWalHealth();

  const itens = data
    ? [
        { rotulo: 'Tamanho do banco', valor: data.db_size ?? '—' },
        { rotulo: 'Tamanho do WAL', valor: data.wal_dir_size ?? '—' },
        { rotulo: 'Slots ativos', valor: String(data.active_slots ?? 0) },
        { rotulo: 'Slots inativos', valor: String(data.inactive_slots ?? 0) },
        { rotulo: 'Atraso máx. de slot', valor: bytesEmTexto(data.max_slot_lag_bytes) },
        { rotulo: 'Transações longas', valor: String(data.long_running_tx_count ?? 0) },
        {
          rotulo: 'Transação mais antiga',
          valor: segundosEmTexto(data.oldest_tx_age_seconds),
        },
      ]
    : [];

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle className="text-base">Saúde do banco</CardTitle>
        {data && (data.inactive_slots ?? 0) > 0 && (
          <Badge variant="destructive">{data.inactive_slots} slot(s) inativo(s)</Badge>
        )}
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Carregando />
        ) : error ? (
          <Erro error={error} />
        ) : !data ? (
          <Vazio texto="Sem dados de saúde do banco para o seu perfil." />
        ) : (
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {itens.map(item => (
              <div key={item.rotulo}>
                <dt className="text-xs text-muted-foreground">{item.rotulo}</dt>
                <dd className="text-sm font-medium">{item.valor}</dd>
              </div>
            ))}
          </dl>
        )}
      </CardContent>
    </Card>
  );
}

function JobsAgendados() {
  const { data, isLoading, error } = useCronJobs();
  const jobs = data ?? [];
  const inativos = jobs.filter(job => !job.active).length;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle className="text-base">Jobs agendados ({jobs.length})</CardTitle>
        {inativos > 0 && <Badge variant="destructive">{inativos} desligado(s)</Badge>}
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Carregando />
        ) : error ? (
          <Erro error={error} />
        ) : jobs.length === 0 ? (
          <Vazio texto="Nenhum job agendado visível para o seu perfil." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Job</TableHead>
                <TableHead>Agenda</TableHead>
                <TableHead>O que roda</TableHead>
                <TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.map(job => (
                <TableRow key={job.jobid}>
                  <TableCell className="font-medium">{job.jobname}</TableCell>
                  <TableCell className="font-mono text-xs">{job.schedule}</TableCell>
                  <TableCell className="max-w-[320px] truncate font-mono text-xs text-muted-foreground">
                    {job.command}
                  </TableCell>
                  <TableCell>
                    <Badge variant={job.active ? 'secondary' : 'destructive'}>
                      {job.active ? 'Ativo' : 'Desligado'}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

function FuncoesPrivilegiadas() {
  const { data, isLoading, error } = useSecurityDefinerExposure();
  const linhas = data ?? [];
  const arriscadas = linhas.filter(exposicaoArriscada);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle className="text-base">
          Funções privilegiadas ({linhas.length})
        </CardTitle>
        {arriscadas.length > 0 && (
          <Badge variant="destructive">{arriscadas.length} para revisar</Badge>
        )}
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Carregando />
        ) : error ? (
          <Erro error={error} />
        ) : linhas.length === 0 ? (
          <Vazio texto="Nenhuma função privilegiada visível para o seu perfil." />
        ) : (
          <>
            <p className="mb-3 text-xs text-muted-foreground">
              Marcadas para revisar: executáveis por visitante não logado, ou sem
              search_path fixo.
            </p>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Função</TableHead>
                  <TableHead>Quem executa</TableHead>
                  <TableHead>search_path</TableHead>
                  <TableHead>Revisar</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {linhas.map(linha => (
                  <TableRow
                    key={`${linha.schema_name}.${linha.function_name}(${linha.args ?? ''})`}
                  >
                    <TableCell className="font-mono text-xs">
                      {linha.schema_name}.{linha.function_name}
                    </TableCell>
                    <TableCell className="text-xs">
                      {[
                        linha.anon_can_execute ? 'visitante' : null,
                        linha.authenticated_can_execute ? 'logado' : null,
                        linha.service_role_can_execute ? 'serviço' : null,
                      ]
                        .filter(Boolean)
                        .join(', ') || 'ninguém'}
                    </TableCell>
                    <TableCell className="text-xs">
                      {linha.has_search_path ? 'fixo' : 'não fixo'}
                    </TableCell>
                    <TableCell>
                      {exposicaoArriscada(linha) ? (
                        <Badge variant="destructive">Sim</Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function ConsultasMaisCaras() {
  const { data, isLoading, error } = useTopQueries(10);
  const linhas = data ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Consultas mais caras</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Carregando />
        ) : error ? (
          <Erro error={error} />
        ) : linhas.length === 0 ? (
          <Vazio texto="Sem estatísticas de consulta no momento." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Consulta</TableHead>
                <TableHead className="text-right">Chamadas</TableHead>
                <TableHead className="text-right">Média (ms)</TableHead>
                <TableHead className="text-right">Pior (ms)</TableHead>
                <TableHead className="text-right">Cache</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {linhas.map((linha, indice) => (
                <TableRow key={`${indice}-${linha.query.slice(0, 40)}`}>
                  <TableCell className="max-w-[420px] truncate font-mono text-xs">
                    {linha.query}
                  </TableCell>
                  <TableCell className="text-right text-xs">{linha.calls}</TableCell>
                  <TableCell className="text-right text-xs">
                    {linha.mean_exec_ms?.toFixed(1) ?? '—'}
                  </TableCell>
                  <TableCell className="text-right text-xs">
                    {linha.max_exec_ms?.toFixed(1) ?? '—'}
                  </TableCell>
                  <TableCell className="text-right text-xs">
                    {linha.hit_ratio === null || linha.hit_ratio === undefined
                      ? '—'
                      : `${Number(linha.hit_ratio).toFixed(1)}%`}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

function dataEmTexto(valor: string | null): string {
  if (!valor) return '—';
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return valor;
  return data.toLocaleString('pt-BR');
}

function ViolacoesDeCsp() {
  const { data, isLoading, error } = useCspViolations(100);
  const linhas = data ?? [];
  const total = linhas.reduce((soma, linha) => soma + (linha.occurrences ?? 0), 0);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle className="text-base">Violações de CSP ({linhas.length})</CardTitle>
        {total > 0 && <Badge variant="secondary">{total} ocorrência(s)</Badge>}
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Carregando />
        ) : error ? (
          <Erro error={error} />
        ) : linhas.length === 0 ? (
          <Vazio texto="Nenhuma violação de CSP reportada nos últimos 30 dias." />
        ) : (
          <>
            <p className="mb-3 text-xs text-muted-foreground">
              O navegador só reporta, não bloqueia: o header está em
              Content-Security-Policy-Report-Only. Lista vazia por semanas é o sinal de
              que dá para ligar o bloqueio de verdade.
            </p>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Diretiva</TableHead>
                  <TableHead>Recurso bloqueado</TableHead>
                  <TableHead>Página</TableHead>
                  <TableHead className="text-right">Ocorrências</TableHead>
                  <TableHead>Visto por último</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {linhas.map(linha => (
                  <TableRow key={linha.id}>
                    <TableCell className="font-mono text-xs">
                      {linha.effective_directive ?? '—'}
                    </TableCell>
                    <TableCell className="max-w-[280px] truncate font-mono text-xs">
                      {linha.blocked_uri ?? '—'}
                    </TableCell>
                    <TableCell className="max-w-[240px] truncate text-xs text-muted-foreground">
                      {linha.page_url ?? '—'}
                    </TableCell>
                    <TableCell className="text-right text-xs">
                      {linha.occurrences ?? 0}
                    </TableCell>
                    <TableCell className="text-xs">
                      {dataEmTexto(linha.last_seen_at)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export function PlatformDiagnosticsPanel() {
  return (
    <div className="space-y-4">
      <SaudeDoBanco />
      <JobsAgendados />
      <FuncoesPrivilegiadas />
      <ConsultasMaisCaras />
      <ViolacoesDeCsp />
    </div>
  );
}

export default PlatformDiagnosticsPanel;
