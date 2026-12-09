import { useEffect, useMemo, useState } from 'react';
import { History, RotateCcw, Search } from 'lucide-react';
import { toast } from 'sonner';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  useRestaurarRegistro,
  useSituacaoRegistro,
  useVersoesEntidade,
} from '@/hooks/admin/useSaudeOperacional';
import {
  TABELAS_RESTAURAVEIS,
  diffVersoes,
  ehUuid,
  entidadeRestauravel,
} from '@/lib/ops/saudeOperacional';
import { EstadoConsulta, formatarDataHora, idCurto } from './comum';

function textoValor(v: unknown): string {
  if (v === undefined) return '—';
  if (typeof v === 'string') return v === '' ? '(vazio)' : v;
  return JSON.stringify(v);
}

export function VersoesTab() {
  const [tipo, setTipo] = useState('');
  const [id, setId] = useState('');
  const [consulta, setConsulta] = useState<{
    entityType: string;
    entityId: string;
  } | null>(null);
  const [versaoA, setVersaoA] = useState<string>('');
  const [versaoB, setVersaoB] = useState<string>('');
  const [confirmar, setConfirmar] = useState(false);

  const versoes = useVersoesEntidade(consulta);
  const lista = useMemo(() => versoes.data ?? [], [versoes.data]);

  // Padrão: compara a versão mais recente com a anterior.
  useEffect(() => {
    const [maisRecente, anterior] = lista;
    if (maisRecente && anterior) {
      setVersaoB(String(maisRecente.version_number));
      setVersaoA(String(anterior.version_number));
    } else {
      setVersaoA('');
      setVersaoB('');
    }
  }, [lista]);

  const diff = useMemo(() => {
    const a = lista.find(v => String(v.version_number) === versaoA);
    const b = lista.find(v => String(v.version_number) === versaoB);
    return a && b ? diffVersoes(a.data, b.data) : null;
  }, [lista, versaoA, versaoB]);

  const restauravel =
    consulta && entidadeRestauravel(consulta.entityType)
      ? { tabela: consulta.entityType, id: consulta.entityId }
      : null;
  const situacao = useSituacaoRegistro(restauravel);
  const restaurar = useRestaurarRegistro();

  const buscar = () => {
    const t = tipo.trim().toLowerCase();
    if (!t) {
      toast.error('Informe o tipo da entidade (nome da tabela).');
      return;
    }
    if (!ehUuid(id)) {
      toast.error('O ID da entidade precisa ser um UUID válido.');
      return;
    }
    setConsulta({ entityType: t, entityId: id.trim().toLowerCase() });
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <History className="h-4 w-4" aria-hidden /> Histórico de versões
            (entity_versions)
          </CardTitle>
          <CardDescription>
            Cada versão guarda o estado do registro antes de uma alteração. O tipo é o
            nome da tabela (ex.: clients). Compare duas versões para ver o que mudou.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            className="grid grid-cols-1 items-end gap-3 md:grid-cols-[1fr_2fr_auto]"
            onSubmit={e => {
              e.preventDefault();
              buscar();
            }}
          >
            <div className="space-y-1">
              <Label htmlFor="versoes-tipo">Tipo da entidade</Label>
              <Input
                id="versoes-tipo"
                list="versoes-tipos"
                value={tipo}
                onChange={e => setTipo(e.target.value)}
                placeholder="clients"
                autoComplete="off"
              />
              <datalist id="versoes-tipos">
                {TABELAS_RESTAURAVEIS.map(t => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </div>
            <div className="space-y-1">
              <Label htmlFor="versoes-id">ID da entidade (UUID)</Label>
              <Input
                id="versoes-id"
                value={id}
                onChange={e => setId(e.target.value)}
                placeholder="00000000-0000-0000-0000-000000000000"
                autoComplete="off"
              />
            </div>
            <Button type="submit" className="gap-1">
              <Search className="h-4 w-4" aria-hidden /> Consultar
            </Button>
          </form>

          {consulta && (
            <EstadoConsulta
              carregando={versoes.isLoading}
              erro={versoes.error}
              vazio={lista.length === 0}
              mensagemVazio="Nenhuma versão encontrada para esse tipo e ID."
              aoTentarNovamente={() => void versoes.refetch()}
            >
              <div className="max-h-72 overflow-auto rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Versão</TableHead>
                      <TableHead>Alterada em</TableHead>
                      <TableHead>Por</TableHead>
                      <TableHead>Resumo</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {lista.map(v => (
                      <TableRow key={v.id}>
                        <TableCell>v{v.version_number}</TableCell>
                        <TableCell>{formatarDataHora(v.changed_at)}</TableCell>
                        <TableCell
                          className="font-mono text-xs"
                          title={v.changed_by ?? undefined}
                        >
                          {idCurto(v.changed_by)}
                        </TableCell>
                        <TableCell>{v.change_summary ?? '—'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {lista.length >= 2 && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span>Comparar</span>
                    <Select value={versaoA} onValueChange={setVersaoA}>
                      <SelectTrigger className="w-28" aria-label="Versão base">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {lista.map(v => (
                          <SelectItem key={v.id} value={String(v.version_number)}>
                            v{v.version_number}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <span>com</span>
                    <Select value={versaoB} onValueChange={setVersaoB}>
                      <SelectTrigger className="w-28" aria-label="Versão comparada">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {lista.map(v => (
                          <SelectItem key={v.id} value={String(v.version_number)}>
                            v{v.version_number}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {diff && diff.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      As duas versões são idênticas.
                    </p>
                  )}
                  {diff && diff.length > 0 && (
                    <div className="max-h-72 overflow-auto rounded-md border">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Campo</TableHead>
                            <TableHead>Mudança</TableHead>
                            <TableHead>Antes</TableHead>
                            <TableHead>Depois</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {diff.map(m => (
                            <TableRow key={m.campo}>
                              <TableCell className="font-mono text-xs">
                                {m.campo}
                              </TableCell>
                              <TableCell>
                                <Badge
                                  variant={
                                    m.tipo === 'adicionado'
                                      ? 'success'
                                      : m.tipo === 'removido'
                                        ? 'destructive'
                                        : 'warning'
                                  }
                                >
                                  {m.tipo}
                                </Badge>
                              </TableCell>
                              <TableCell className="max-w-xs break-words text-xs">
                                {textoValor(m.antes)}
                              </TableCell>
                              <TableCell className="max-w-xs break-words text-xs">
                                {textoValor(m.depois)}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </div>
              )}

              {restauravel && (
                <div className="flex flex-wrap items-center gap-3 rounded-md border p-3 text-sm">
                  <div className="flex-1">
                    <p className="font-medium">Restaurar registro apagado</p>
                    <p className="text-xs text-muted-foreground">
                      A função <code>restore_record</code> desfaz o apagamento lógico
                      (limpa deleted_at); ela não volta o conteúdo para uma versão antiga.
                      Situação atual:{' '}
                      {situacao.isLoading
                        ? 'verificando…'
                        : situacao.isError
                          ? 'não foi possível verificar'
                          : situacao.data === 'apagado'
                            ? 'apagado'
                            : situacao.data === 'ativo'
                              ? 'ativo (nada a restaurar)'
                              : 'desconhecida (a RLS não mostra a linha); a função não faz nada se o registro não estiver apagado'}
                      .
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    className="gap-1"
                    disabled={
                      restaurar.isPending ||
                      situacao.isLoading ||
                      situacao.data === 'ativo'
                    }
                    onClick={() => setConfirmar(true)}
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden /> Restaurar
                  </Button>
                </div>
              )}
              {!restauravel && consulta && (
                <p className="text-xs text-muted-foreground">
                  Restauração indisponível para “{consulta.entityType}”:{' '}
                  <code>restore_record</code> só aceita {TABELAS_RESTAURAVEIS.join(', ')}.
                </p>
              )}
            </EstadoConsulta>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={confirmar} onOpenChange={setConfirmar}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Restaurar este registro?</AlertDialogTitle>
            <AlertDialogDescription>
              {restauravel?.tabela} · <span className="font-mono">{restauravel?.id}</span>
              . O registro volta a aparecer nas telas e nas listas.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (restauravel) restaurar.mutate(restauravel);
                setConfirmar(false);
              }}
            >
              Restaurar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
