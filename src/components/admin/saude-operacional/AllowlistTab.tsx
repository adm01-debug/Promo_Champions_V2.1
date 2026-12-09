import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useAllowlistJobs } from '@/hooks/admin/useSaudeOperacional';
import { validarNomeFuncaoEdge } from '@/lib/ops/saudeOperacional';
import { EstadoConsulta, formatarDataHora } from './comum';

export function AllowlistTab() {
  const { lista, adicionar, atualizarNota, remover } = useAllowlistJobs();
  const [nome, setNome] = useState('');
  const [nota, setNota] = useState('');
  const [paraRemover, setParaRemover] = useState<string | null>(null);
  const [editando, setEditando] = useState<{
    function_name: string;
    note: string;
  } | null>(null);

  const incluir = () => {
    const v = validarNomeFuncaoEdge(nome);
    if (!v.valido) {
      toast.error(v.motivo);
      return;
    }
    adicionar.mutate(
      { function_name: v.nome, note: nota.trim() || null },
      {
        onSuccess: () => {
          setNome('');
          setNota('');
        },
      }
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          Jobs internos permitidos (internal_edge_job_allowlist)
        </CardTitle>
        <CardDescription>
          Edge functions que podem ser disparadas como job interno pela fila (retry de
          jobs pendentes). Incluir ou remover aqui muda o que a fila aceita executar.
          Escrita liberada a admin e gestor pela RLS.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form
          className="grid grid-cols-1 items-end gap-3 md:grid-cols-[1fr_1fr_auto]"
          onSubmit={e => {
            e.preventDefault();
            incluir();
          }}
        >
          <div className="space-y-1">
            <Label htmlFor="allowlist-nome">Nome da edge function</Label>
            <Input
              id="allowlist-nome"
              value={nome}
              onChange={e => setNome(e.target.value)}
              placeholder="ex.: check-lead-sla"
              autoComplete="off"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="allowlist-nota">Observação (opcional)</Label>
            <Input
              id="allowlist-nota"
              value={nota}
              onChange={e => setNota(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={adicionar.isPending} className="gap-1">
            <Plus className="h-4 w-4" aria-hidden /> Incluir
          </Button>
        </form>

        <EstadoConsulta
          carregando={lista.isLoading}
          erro={lista.error}
          vazio={!lista.data || lista.data.length === 0}
          mensagemVazio="Nenhum job interno na allowlist."
          aoTentarNovamente={() => void lista.refetch()}
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Edge function</TableHead>
                <TableHead>Observação</TableHead>
                <TableHead>Incluída em</TableHead>
                <TableHead className="w-24 text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(lista.data ?? []).map(j => (
                <TableRow key={j.function_name}>
                  <TableCell className="font-mono text-xs">{j.function_name}</TableCell>
                  <TableCell>
                    {editando?.function_name === j.function_name ? (
                      <form
                        className="flex gap-2"
                        onSubmit={e => {
                          e.preventDefault();
                          atualizarNota.mutate(
                            {
                              function_name: j.function_name,
                              note: editando.note.trim() || null,
                            },
                            { onSuccess: () => setEditando(null) }
                          );
                        }}
                      >
                        <Input
                          value={editando.note}
                          onChange={e =>
                            setEditando({ ...editando, note: e.target.value })
                          }
                          aria-label={`Observação de ${j.function_name}`}
                        />
                        <Button
                          type="submit"
                          size="sm"
                          disabled={atualizarNota.isPending}
                        >
                          Salvar
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setEditando(null)}
                        >
                          Cancelar
                        </Button>
                      </form>
                    ) : (
                      (j.note ?? '—')
                    )}
                  </TableCell>
                  <TableCell>{formatarDataHora(j.created_at)}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Editar observação de ${j.function_name}`}
                      onClick={() =>
                        setEditando({
                          function_name: j.function_name,
                          note: j.note ?? '',
                        })
                      }
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Remover ${j.function_name}`}
                      onClick={() => setParaRemover(j.function_name)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </EstadoConsulta>
      </CardContent>

      <AlertDialog
        open={paraRemover !== null}
        onOpenChange={aberto => !aberto && setParaRemover(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover da allowlist?</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-mono">{paraRemover}</span> deixa de ser aceita como
              job interno. Dá para incluir de novo depois.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (paraRemover) remover.mutate(paraRemover);
                setParaRemover(null);
              }}
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
