import { useState } from 'react';
import { FlaskConical } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { useABTests } from '@/hooks/cadences/useABTests';
import { useCadenceAbAssignments } from '@/hooks/cadences/useCadenceAbAssignments';

/** Qual variante (A/B) cada prospect recebeu nos testes de cadência. */
export function CadenceAbAssignmentsPanel() {
  const testes = useABTests();
  const [escolhido, setEscolhido] = useState<string>('');
  const lista = testes.data ?? [];
  const testeId = escolhido || lista[0]?.id;
  const atribuicoes = useCadenceAbAssignments(testeId);
  const linhas = atribuicoes.data ?? [];
  const totalA = linhas.filter(l => l.variant === 'a').length;
  const totalB = linhas.filter(l => l.variant === 'b').length;

  if (testes.isLoading) return <Skeleton className="h-32 w-full rounded-lg" />;
  if (testes.isError) {
    return (
      <p role="alert" className="text-xs text-destructive text-center py-4">
        Não foi possível carregar os testes A/B.
      </p>
    );
  }
  if (lista.length === 0) return null;

  return (
    <Card className="glass border-border/40">
      <CardHeader className="pb-3 flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-section-title text-sm font-medium flex items-center gap-2">
          <FlaskConical className="h-4 w-4 text-primary" />
          Variantes por prospect (teste A/B)
        </CardTitle>
        <Select value={testeId ?? ''} onValueChange={setEscolhido}>
          <SelectTrigger className="w-56 h-8 text-xs" aria-label="Teste A/B">
            <SelectValue placeholder="Teste A/B" />
          </SelectTrigger>
          <SelectContent>
            {lista.map(t => (
              <SelectItem key={t.id} value={t.id}>
                {t.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent className="space-y-3">
        {atribuicoes.isLoading ? (
          <Skeleton className="h-20 w-full" />
        ) : atribuicoes.isError ? (
          <p role="alert" className="text-xs text-destructive text-center py-4">
            Não foi possível carregar as atribuições deste teste.
          </p>
        ) : linhas.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-4">
            Nenhum prospect recebeu variante neste teste ainda. A atribuição acontece ao
            inscrever o prospect numa das cadências do teste (com o teste em andamento).
          </p>
        ) : (
          <>
            <div className="flex gap-2 text-xs">
              <Badge variant="outline">A: {totalA}</Badge>
              <Badge variant="outline">B: {totalB}</Badge>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Prospect</TableHead>
                  <TableHead>Cadência</TableHead>
                  <TableHead>Variante</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Atribuída em</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {linhas.map(l => (
                  <TableRow key={l.id}>
                    <TableCell>{l.prospect_cadences?.sale?.client_name ?? '—'}</TableCell>
                    <TableCell>{l.prospect_cadences?.cadence?.name ?? '—'}</TableCell>
                    <TableCell>
                      <Badge variant={l.variant === 'a' ? 'default' : 'secondary'}>
                        {l.variant.toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell>{l.prospect_cadences?.status ?? '—'}</TableCell>
                    <TableCell>
                      {new Date(l.assigned_at).toLocaleDateString('pt-BR')}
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
