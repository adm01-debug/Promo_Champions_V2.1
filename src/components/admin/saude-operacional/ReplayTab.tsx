import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
import { useReplayAuditoria } from '@/hooks/admin/useSaudeOperacional';
import {
  LIMIARES,
  OUTCOMES_REPLAY,
  ROTULO_OUTCOME_REPLAY,
  resumirReplay,
} from '@/lib/ops/saudeOperacional';
import {
  BadgeSeveridade,
  EstadoConsulta,
  Indicador,
  OPCOES_JANELA_HORAS,
  formatarDataHora,
  idCurto,
} from './comum';

export function ReplayTab() {
  const [horas, setHoras] = useState('168');
  const [outcome, setOutcome] = useState('all');
  const { data, isLoading, error, refetch } = useReplayAuditoria(Number(horas));
  const resumo = useMemo(() => resumirReplay(data ?? []), [data]);
  const linhas = useMemo(
    () => (data ?? []).filter(l => outcome === 'all' || l.outcome === outcome),
    [data, outcome]
  );

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Auditoria de replay de dead-letter</CardTitle>
          <CardDescription>
            Cada reprocessamento de job de ingestão em dead-letter. Atenção quando{' '}
            {LIMIARES.replay.skippedLockedPctAtencao}% ou mais dos replays são pulados por
            lock (mínimo de {LIMIARES.replay.amostraMinima} replays). Para reprocessar
            webhooks do Win/Loss use a tela de{' '}
            <Link className="underline" to="/admin/webhooks-dead-letters">
              dead-letters de webhooks
            </Link>
            .
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Select value={horas} onValueChange={setHoras}>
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
            <Select value={outcome} onValueChange={setOutcome}>
              <SelectTrigger className="w-60" aria-label="Filtrar por resultado">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os resultados</SelectItem>
                {OUTCOMES_REPLAY.map(o => (
                  <SelectItem key={o} value={o}>
                    {ROTULO_OUTCOME_REPLAY[o]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <BadgeSeveridade severidade={resumo.severidade} />
          </div>

          <EstadoConsulta
            carregando={isLoading}
            erro={error}
            vazio={!data || data.length === 0}
            mensagemVazio="Nenhum replay de dead-letter registrado na janela escolhida."
            aoTentarNovamente={() => void refetch()}
          >
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Indicador rotulo="Replays" valor={resumo.total} />
              <Indicador rotulo="Reprocessados" valor={resumo.porOutcome.replayed ?? 0} />
              <Indicador
                rotulo="Pulados (lock)"
                valor={resumo.porOutcome.skipped_locked ?? 0}
                destaque={resumo.severidade === 'atencao' ? 'atencao' : undefined}
              />
              <Indicador
                rotulo="Não encontrados"
                valor={resumo.porOutcome.not_found_or_not_dead_letter ?? 0}
              />
            </div>
            {linhas.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhum replay com esse resultado.
              </p>
            ) : (
              <div className="max-h-[420px] overflow-auto rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Quando</TableHead>
                      <TableHead>Job</TableHead>
                      <TableHead>Executado por</TableHead>
                      <TableHead>Papel</TableHead>
                      <TableHead>Resultado</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {linhas.map(l => (
                      <TableRow key={l.id}>
                        <TableCell>{formatarDataHora(l.created_at)}</TableCell>
                        <TableCell className="font-mono text-xs" title={l.job_id}>
                          {idCurto(l.job_id)}
                        </TableCell>
                        <TableCell
                          className="font-mono text-xs"
                          title={l.performed_by ?? undefined}
                        >
                          {idCurto(l.performed_by)}
                        </TableCell>
                        <TableCell>{l.performed_role}</TableCell>
                        <TableCell>
                          <Badge
                            variant={l.outcome === 'replayed' ? 'success' : 'warning'}
                          >
                            {ROTULO_OUTCOME_REPLAY[
                              l.outcome as keyof typeof ROTULO_OUTCOME_REPLAY
                            ] ?? l.outcome}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
            <Button variant="outline" size="sm" onClick={() => void refetch()}>
              Atualizar
            </Button>
          </EstadoConsulta>
        </CardContent>
      </Card>
    </div>
  );
}
