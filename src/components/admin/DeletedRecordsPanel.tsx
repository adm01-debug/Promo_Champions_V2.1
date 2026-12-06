import { useState } from 'react';
import { AlertCircle, RotateCcw, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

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
  SOFT_DELETE_TABLES,
  TABLE_LABELS,
  useDeletedRecords,
  useRestoreDeletedRecord,
  type SoftDeleteTable,
} from '@/hooks/admin/useDeletedRecords';

export function DeletedRecordsPanel() {
  const [tabela, setTabela] = useState<SoftDeleteTable>('clients');
  const { data, isLoading, error } = useDeletedRecords(tabela);
  const restaurar = useRestoreDeletedRecord();

  const registros = data ?? [];

  return (
    <Card className="glass border-border/40">
      <CardHeader>
        <CardTitle className="text-section-title flex items-center gap-2">
          <Trash2 className="h-4 w-4" />
          Lixeira
        </CardTitle>
        <CardDescription>
          Registros apagados que ainda podem voltar. Restaurar devolve o registro às
          listagens do sistema, com o mesmo id.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-3">
          <Select
            value={tabela}
            onValueChange={valor => setTabela(valor as SoftDeleteTable)}
          >
            <SelectTrigger className="w-56" aria-label="Tipo de registro">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SOFT_DELETE_TABLES.map(t => (
                <SelectItem key={t} value={t}>
                  {TABLE_LABELS[t]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Badge variant="outline">{registros.length} na lixeira</Badge>
        </div>

        {error ? (
          <div className="rounded-md border border-destructive/30 p-6 text-center space-y-2">
            <AlertCircle className="h-10 w-10 mx-auto text-destructive" />
            <p className="text-sm text-muted-foreground">
              Erro ao carregar a lixeira:{' '}
              {error instanceof Error ? error.message : 'falha desconhecida'}
            </p>
          </div>
        ) : isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : registros.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nenhum registro apagado em {TABLE_LABELS[tabela]}.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Registro</TableHead>
                  <TableHead>Apagado em</TableHead>
                  <TableHead>Por quem</TableHead>
                  <TableHead>Motivo</TableHead>
                  <TableHead className="text-right">Ação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {registros.map(r => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">
                      {r.label ?? (
                        <span className="font-mono text-xs text-muted-foreground">
                          {r.id.slice(0, 8)}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs">
                      {format(new Date(r.deleted_at), 'dd/MM/yyyy HH:mm', {
                        locale: ptBR,
                      })}
                    </TableCell>
                    <TableCell className="text-xs">
                      {r.deleted_by_email ?? 'Sistema'}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {r.delete_reason ?? '—'}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={restaurar.isPending}
                        onClick={() =>
                          restaurar.mutate({ tableName: tabela, recordId: r.id })
                        }
                      >
                        <RotateCcw className="h-4 w-4 mr-2" />
                        Restaurar
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
