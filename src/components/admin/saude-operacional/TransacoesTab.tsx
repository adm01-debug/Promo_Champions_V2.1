import { useMemo, useState } from 'react';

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
import { useSnapshotsTransacoes } from '@/hooks/admin/useSaudeOperacional';
import {
  LIMIARES,
  calcularSerieTransacoes,
  resumirTransacoes,
} from '@/lib/ops/saudeOperacional';
import {
  BadgeSeveridade,
  EstadoConsulta,
  Indicador,
  OPCOES_JANELA_HORAS,
  formatarBytes,
  formatarDataHora,
} from './comum';

export function TransacoesTab() {
  const [horas, setHoras] = useState('24');
  const { data, isLoading, error, refetch } = useSnapshotsTransacoes(Number(horas));

  const serie = useMemo(() => calcularSerieTransacoes(data ?? []), [data]);
  const resumo = useMemo(() => resumirTransacoes(serie), [serie]);
  const linhas = useMemo(() => [...serie].reverse(), [serie]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Taxas calculadas entre snapshots consecutivos de{' '}
          <code>db_rollback_snapshots</code>.
        </p>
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
      </div>

      <EstadoConsulta
        carregando={isLoading}
        erro={error}
        vazio={!data || data.length === 0}
        mensagemVazio="Nenhum snapshot de transações na janela escolhida."
        aoTentarNovamente={() => void refetch()}
      >
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Indicador
            rotulo="Situação"
            valor={<BadgeSeveridade severidade={resumo.severidade} />}
          />
          <Indicador
            rotulo="Maior % de rollback"
            valor={`${resumo.maxRollbackPct}%`}
            destaque={
              resumo.maxRollbackPct >= LIMIARES.transacoes.rollbackPctCritico
                ? 'critico'
                : resumo.maxRollbackPct >= LIMIARES.transacoes.rollbackPctAtencao
                  ? 'atencao'
                  : undefined
            }
          />
          <Indicador
            rotulo="Deadlocks na janela"
            valor={resumo.totalDeadlocks}
            destaque={resumo.totalDeadlocks > 0 ? 'atencao' : undefined}
          />
          <Indicador rotulo="Intervalos analisados" valor={resumo.pontos} />
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Série por intervalo</CardTitle>
            <CardDescription>
              Atenção a partir de {LIMIARES.transacoes.rollbackPctAtencao}% de rollback
              (crítico a partir de {LIMIARES.transacoes.rollbackPctCritico}%, só com{' '}
              {LIMIARES.transacoes.minTransacoesParaTaxa}+ transações no intervalo) ou{' '}
              {LIMIARES.transacoes.deadlocksAtencao} deadlock novo (crítico com{' '}
              {LIMIARES.transacoes.deadlocksCritico}).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <EstadoConsulta
              carregando={false}
              erro={null}
              vazio={linhas.length === 0}
              mensagemVazio="Só há um snapshot na janela: são necessários dois para calcular uma taxa."
            >
              <div className="max-h-[480px] overflow-auto rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Capturado em</TableHead>
                      <TableHead className="text-right">Commits/min</TableHead>
                      <TableHead className="text-right">Rollbacks/min</TableHead>
                      <TableHead className="text-right">% rollback</TableHead>
                      <TableHead className="text-right">Deadlocks novos</TableHead>
                      <TableHead className="text-right">
                        Temp. (arquivos / tamanho)
                      </TableHead>
                      <TableHead>Situação</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {linhas.map(p => (
                      <TableRow key={p.captured_at}>
                        <TableCell>{formatarDataHora(p.captured_at)}</TableCell>
                        <TableCell className="text-right">{p.commitsPorMin}</TableCell>
                        <TableCell className="text-right">{p.rollbacksPorMin}</TableCell>
                        <TableCell className="text-right">{p.rollbackPct}%</TableCell>
                        <TableCell className="text-right">{p.deadlocksNovos}</TableCell>
                        <TableCell className="text-right">
                          {p.tempFilesNovos} / {formatarBytes(p.tempBytesNovos)}
                        </TableCell>
                        <TableCell>
                          {p.contadorReiniciado ? (
                            <span className="text-xs text-muted-foreground">
                              Contador reiniciado
                            </span>
                          ) : (
                            <BadgeSeveridade severidade={p.severidade} />
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </EstadoConsulta>
          </CardContent>
        </Card>
      </EstadoConsulta>
    </div>
  );
}
