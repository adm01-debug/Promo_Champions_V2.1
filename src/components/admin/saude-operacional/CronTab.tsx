import { useMemo } from 'react';

import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useCronSaude } from '@/hooks/admin/useSaudeOperacional';
import {
  LIMIARES,
  classificarUltimaExecucao,
  resumirFalhasCron,
} from '@/lib/ops/saudeOperacional';
import { BadgeSeveridade, EstadoConsulta, Indicador, formatarDataHora } from './comum';

export function CronTab() {
  const { data, isLoading, error, refetch } = useCronSaude();

  const resumos = useMemo(() => resumirFalhasCron(data?.alertas ?? []), [data?.alertas]);
  const nomePorJob = useMemo(
    () => new Map((data?.jobs ?? []).map(j => [j.jobid, j])),
    [data?.jobs]
  );
  const criticos = resumos.filter(r => r.severidade === 'critico').length;
  const atencao = resumos.filter(r => r.severidade === 'atencao').length;

  return (
    <div className="space-y-4">
      <EstadoConsulta
        carregando={isLoading}
        erro={error}
        vazio={false}
        mensagemVazio=""
        aoTentarNovamente={() => void refetch()}
      >
        {data && (
          <>
            {data.avisos.map(a => (
              <p
                key={a}
                className="rounded-md border border-warning/40 bg-warning/10 p-2 text-xs text-warning"
              >
                {a}
              </p>
            ))}

            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Indicador
                rotulo="Jobs críticos"
                valor={criticos}
                destaque={criticos > 0 ? 'critico' : undefined}
              />
              <Indicador
                rotulo="Jobs em atenção"
                valor={atencao}
                destaque={atencao > 0 ? 'atencao' : undefined}
              />
              <Indicador rotulo="Jobs com falha (30 dias)" valor={resumos.length} />
              <Indicador
                rotulo="Cursor do monitor"
                valor={data.cursor ? `#${data.cursor.last_runid}` : '—'}
              />
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Falhas por job</CardTitle>
                <CardDescription>
                  Crítico: {LIMIARES.cron.falhasCriticas} ou mais falhas do mesmo job em{' '}
                  {LIMIARES.cron.janelaHoras}h. Atenção: 1 ou 2 falhas na janela, ou
                  alerta sem nenhum admin notificado.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <EstadoConsulta
                  carregando={false}
                  erro={null}
                  vazio={resumos.length === 0}
                  mensagemVazio="Nenhuma falha de cron nos últimos 30 dias."
                >
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Job</TableHead>
                        <TableHead>Situação</TableHead>
                        <TableHead className="text-right">
                          Falhas em {LIMIARES.cron.janelaHoras}h
                        </TableHead>
                        <TableHead className="text-right">Falhas em 30 dias</TableHead>
                        <TableHead>Última falha</TableHead>
                        <TableHead>Notificação</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {resumos.map(r => (
                        <TableRow key={r.jobid}>
                          <TableCell className="font-medium">
                            {nomePorJob.get(r.jobid)?.jobname ?? r.jobname}
                            <span className="ml-2 text-xs text-muted-foreground">
                              #{r.jobid}
                            </span>
                          </TableCell>
                          <TableCell>
                            <BadgeSeveridade severidade={r.severidade} />
                          </TableCell>
                          <TableCell className="text-right">{r.falhasJanela}</TableCell>
                          <TableCell className="text-right">{r.falhasTotal}</TableCell>
                          <TableCell>{formatarDataHora(r.ultimaFalha)}</TableCell>
                          <TableCell>
                            {r.semDestinatario ? (
                              <Badge variant="warning">Ninguém notificado</Badge>
                            ) : (
                              <span className="text-xs text-muted-foreground">ok</span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </EstadoConsulta>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Última execução por job</CardTitle>
                <CardDescription>
                  Atenção quando o job não roda há mais de{' '}
                  {LIMIARES.cron.ultimaExecucaoDias} dias.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <EstadoConsulta
                  carregando={false}
                  erro={null}
                  vazio={data.ultimasExecucoes.length === 0}
                  mensagemVazio="Nenhuma execução registrada em cron_job_last_run (ou a leitura ainda não foi liberada para admin)."
                >
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Job</TableHead>
                        <TableHead>Agenda</TableHead>
                        <TableHead>Última execução</TableHead>
                        <TableHead>Situação</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.ultimasExecucoes.map(u => {
                        const job = nomePorJob.get(u.jobid);
                        return (
                          <TableRow key={u.jobid}>
                            <TableCell className="font-medium">
                              {job?.jobname ?? `job ${u.jobid}`}
                              <span className="ml-2 text-xs text-muted-foreground">
                                #{u.jobid}
                              </span>
                            </TableCell>
                            <TableCell className="font-mono text-xs">
                              {job?.schedule ?? '—'}
                            </TableCell>
                            <TableCell>{formatarDataHora(u.last_start)}</TableCell>
                            <TableCell>
                              {job && !job.active ? (
                                <Badge variant="secondary">Desativado</Badge>
                              ) : (
                                <BadgeSeveridade
                                  severidade={classificarUltimaExecucao(u.last_start)}
                                />
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </EstadoConsulta>
              </CardContent>
            </Card>
          </>
        )}
      </EstadoConsulta>
    </div>
  );
}
