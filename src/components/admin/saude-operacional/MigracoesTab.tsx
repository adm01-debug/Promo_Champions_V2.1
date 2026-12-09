import { useMemo, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useMigracoes, useRollbackDdl } from '@/hooks/admin/useSaudeOperacional';
import { classificarMigracao } from '@/lib/ops/saudeOperacional';
import { EstadoConsulta, Indicador, formatarDataHora } from './comum';

function Migracoes() {
  const [busca, setBusca] = useState('');
  const { data, isLoading, error, refetch } = useMigracoes();
  const linhas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return (data ?? []).filter(
      m => !termo || m.migration_name.toLowerCase().includes(termo)
    );
  }, [data, busca]);
  const falhas = (data ?? []).filter(
    m => classificarMigracao(m.status) === 'falha'
  ).length;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Registro de migrações (migration_log)</CardTitle>
        <CardDescription>
          Registro manual de migrações. O status é texto livre: falha é qualquer status
          com “fail/erro/rollback”. O que de fato foi aplicado em produção fica no ledger
          do Supabase.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <EstadoConsulta
          carregando={isLoading}
          erro={error}
          vazio={!data || data.length === 0}
          mensagemVazio="Nenhuma migração registrada em migration_log."
          aoTentarNovamente={() => void refetch()}
        >
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            <Indicador rotulo="Registros" valor={data?.length ?? 0} />
            <Indicador
              rotulo="Com falha"
              valor={falhas}
              destaque={falhas > 0 ? 'critico' : undefined}
            />
          </div>
          <Input
            placeholder="Filtrar por nome da migração…"
            value={busca}
            onChange={e => setBusca(e.target.value)}
            className="max-w-sm"
            aria-label="Filtrar migrações"
          />
          {linhas.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhuma migração com esse nome.
            </p>
          ) : (
            <div className="max-h-[420px] overflow-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Migração</TableHead>
                    <TableHead>Executada em</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Notas</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {linhas.map(m => {
                    const situacao = classificarMigracao(m.status);
                    return (
                      <TableRow key={m.id}>
                        <TableCell className="font-mono text-xs">
                          {m.migration_name}
                        </TableCell>
                        <TableCell>{formatarDataHora(m.executed_at)}</TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              situacao === 'ok'
                                ? 'success'
                                : situacao === 'falha'
                                  ? 'destructive'
                                  : 'warning'
                            }
                          >
                            {m.status}
                          </Badge>
                        </TableCell>
                        <TableCell
                          className="max-w-sm truncate text-xs"
                          title={m.notes ?? undefined}
                        >
                          {m.notes ?? '—'}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </EstadoConsulta>
      </CardContent>
    </Card>
  );
}

function RollbackDdl() {
  const { data, isLoading, error, refetch } = useRollbackDdl();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          DDL de rollback capturado (plan_rollback_ddl)
        </CardTitle>
        <CardDescription>
          Somente leitura. DDL salvo antes de uma mudança de esquema, por etapa, para
          desfazê-la se preciso. Nada é executado por esta tela.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <EstadoConsulta
          carregando={isLoading}
          erro={error}
          vazio={!data || data.length === 0}
          mensagemVazio="Nenhum DDL de rollback capturado (ou a leitura de plan_rollback_ddl ainda não foi liberada para admin)."
          aoTentarNovamente={() => void refetch()}
        >
          <div className="max-h-[420px] space-y-2 overflow-auto">
            {(data ?? []).map(r => (
              <details key={r.id} className="rounded-md border p-2">
                <summary className="cursor-pointer text-sm">
                  <span className="font-medium">Etapa {r.etapa}</span> · {r.object_type} ·{' '}
                  <span className="font-mono text-xs">{r.object_name}</span>
                  <span className="ml-2 text-xs text-muted-foreground">
                    {formatarDataHora(r.captured_at)}
                  </span>
                </summary>
                <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap rounded bg-muted p-2 text-xs">
                  {r.ddl ?? '(sem DDL)'}
                </pre>
              </details>
            ))}
          </div>
        </EstadoConsulta>
      </CardContent>
    </Card>
  );
}

export function MigracoesTab() {
  return (
    <div className="space-y-4">
      <Migracoes />
      <RollbackDdl />
    </div>
  );
}
