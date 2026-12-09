import { useState } from 'react';
import { Archive, Eraser, Search } from 'lucide-react';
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
import {
  useArquivarAtividades,
  useLimpezaLogs,
  useLimpezaRegistros,
  usePrevisaoArquivarAtividades,
  usePrevisaoLimpezaLogs,
  usePrevisaoLimpezaRegistros,
  type ContagemPrevia,
} from '@/hooks/admin/useSaudeOperacional';
import { LIMIARES, validarDias } from '@/lib/ops/saudeOperacional';

function TabelaContagem({
  linhas,
  rotulo,
}: {
  linhas: ContagemPrevia[];
  rotulo: string;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Tabela</TableHead>
          <TableHead className="text-right">{rotulo}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {linhas.map(l => (
          <TableRow key={l.tabela}>
            <TableCell className="font-mono text-xs">{l.tabela}</TableCell>
            <TableCell className="text-right">
              {l.quantidade === null ? 'não foi possível contar' : l.quantidade}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

const soma = (linhas: ContagemPrevia[]) =>
  linhas.reduce((s, l) => s + (l.quantidade ?? 0), 0);

function CampoDias({
  id,
  valor,
  aoMudar,
}: {
  id: string;
  valor: string;
  aoMudar: (v: string) => void;
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>Apagar/arquivar o que for mais antigo que (dias)</Label>
      <Input
        id={id}
        type="number"
        inputMode="numeric"
        value={valor}
        onChange={e => aoMudar(e.target.value)}
        className="w-40"
      />
    </div>
  );
}

function LimpezaLogs() {
  const m = LIMIARES.manutencao;
  const [dias, setDias] = useState(String(m.logsDiasPadrao));
  const [diasPrevia, setDiasPrevia] = useState<number | null>(null);
  const [confirmar, setConfirmar] = useState(false);
  const previa = usePrevisaoLimpezaLogs();
  const limpeza = useLimpezaLogs();

  const validar = () => {
    const n = Number(dias);
    const v = validarDias(n, m.logsDiasMin, m.logsDiasMax);
    if (!v.valido) {
      toast.error(v.motivo);
      return null;
    }
    return n;
  };
  const prontaParaExecutar =
    diasPrevia !== null && diasPrevia === Number(dias) && previa.data !== undefined;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Eraser className="h-4 w-4" aria-hidden /> Limpar logs antigos
        </CardTitle>
        <CardDescription>
          Executa <code>fn_admin_cleanup_stale_logs</code> (só admin): apaga logs de
          acesso negado, geolocalização, rate limit, tracking de e-mail, tentativas de
          login, erros, bloqueios de duplicidade, tentativas de MFA e analytics de página.
          Sem volta. Calcule a prévia antes de executar.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-end gap-3">
          <CampoDias id="dias-logs" valor={dias} aoMudar={setDias} />
          <Button
            variant="outline"
            className="gap-1"
            disabled={previa.isPending}
            onClick={() => {
              const n = validar();
              if (n !== null) previa.mutate(n, { onSuccess: () => setDiasPrevia(n) });
            }}
          >
            <Search className="h-4 w-4" aria-hidden /> Calcular prévia
          </Button>
          <Button
            variant="destructive"
            disabled={!prontaParaExecutar || limpeza.isPending}
            onClick={() => setConfirmar(true)}
          >
            Executar limpeza
          </Button>
        </div>
        {previa.data && (
          <div className="space-y-1">
            <p className="text-sm">
              Prévia para {diasPrevia} dias: <strong>{soma(previa.data)}</strong>{' '}
              registro(s) seriam apagados.
            </p>
            <TabelaContagem linhas={previa.data} rotulo="Seriam apagados" />
          </div>
        )}
        {limpeza.data && (
          <div className="space-y-1">
            <p className="text-sm font-medium">Resultado da última execução</p>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tabela</TableHead>
                  <TableHead className="text-right">Apagados</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {limpeza.data.map(l => (
                  <TableRow key={l.table_name}>
                    <TableCell className="font-mono text-xs">{l.table_name}</TableCell>
                    <TableCell className="text-right">{l.deleted_rows}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
      <AlertDialog open={confirmar} onOpenChange={setConfirmar}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Apagar logs com mais de {diasPrevia} dias?
            </AlertDialogTitle>
            <AlertDialogDescription>
              A prévia contou {previa.data ? soma(previa.data) : 0} registro(s). Isso
              apaga os dados, sem volta.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (diasPrevia !== null)
                  limpeza.mutate(diasPrevia, {
                    onSuccess: () => {
                      previa.reset();
                      setDiasPrevia(null);
                    },
                  });
                setConfirmar(false);
              }}
            >
              Apagar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

function LimpezaRegistros() {
  const [confirmar, setConfirmar] = useState(false);
  const previa = usePrevisaoLimpezaRegistros();
  const limpeza = useLimpezaRegistros();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Eraser className="h-4 w-4" aria-hidden /> Limpar trilhas de auditoria e
          segurança
        </CardTitle>
        <CardDescription>
          Executa <code>cleanup_old_records</code>: apaga audit_log e user_2fa_log com
          mais de 90 dias e security_events com mais de 180 dias (janelas fixas na
          função). Sem volta. A função roda com as permissões de quem chama: se a RLS não
          permitir apagar, ela devolve 0 sem erro (a tela avisa).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            className="gap-1"
            disabled={previa.isPending}
            onClick={() => previa.mutate()}
          >
            <Search className="h-4 w-4" aria-hidden /> Calcular prévia
          </Button>
          <Button
            variant="destructive"
            disabled={previa.data === undefined || limpeza.isPending}
            onClick={() => setConfirmar(true)}
          >
            Executar limpeza
          </Button>
        </div>
        {previa.data && (
          <div className="space-y-1">
            <p className="text-sm">
              Prévia: <strong>{soma(previa.data)}</strong> registro(s) seriam apagados.
            </p>
            <TabelaContagem linhas={previa.data} rotulo="Seriam apagados" />
          </div>
        )}
        {limpeza.data && (
          <p className="text-sm">
            Última execução: <strong>{limpeza.data.removidos}</strong> registro(s)
            removido(s).
          </p>
        )}
      </CardContent>
      <AlertDialog open={confirmar} onOpenChange={setConfirmar}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar trilhas de auditoria antigas?</AlertDialogTitle>
            <AlertDialogDescription>
              A prévia contou {previa.data ? soma(previa.data) : 0} registro(s). Isso
              apaga os dados, sem volta.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                limpeza.mutate(previa.data ? soma(previa.data) : null, {
                  onSuccess: () => previa.reset(),
                });
                setConfirmar(false);
              }}
            >
              Apagar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

function ArquivarAtividades() {
  const m = LIMIARES.manutencao;
  const [dias, setDias] = useState(String(m.atividadesDiasPadrao));
  const [diasPrevia, setDiasPrevia] = useState<number | null>(null);
  const [confirmar, setConfirmar] = useState(false);
  const previa = usePrevisaoArquivarAtividades();
  const arquivar = useArquivarAtividades();

  const prontaParaExecutar =
    diasPrevia !== null && diasPrevia === Number(dias) && previa.data !== undefined;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Archive className="h-4 w-4" aria-hidden /> Arquivar atividades antigas
        </CardTitle>
        <CardDescription>
          Executa <code>archive_old_activities</code>: marca como apagadas (apagamento
          lógico, motivo “archived_automaticamente”) as atividades criadas há mais dias
          que o informado. Reversível pela lista de registros apagados. Mínimo de{' '}
          {m.atividadesDiasMin} dias.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-end gap-3">
          <CampoDias id="dias-atividades" valor={dias} aoMudar={setDias} />
          <Button
            variant="outline"
            className="gap-1"
            disabled={previa.isPending}
            onClick={() => {
              const n = Number(dias);
              const v = validarDias(n, m.atividadesDiasMin, m.atividadesDiasMax);
              if (!v.valido) {
                toast.error(v.motivo);
                return;
              }
              previa.mutate(n, { onSuccess: () => setDiasPrevia(n) });
            }}
          >
            <Search className="h-4 w-4" aria-hidden /> Calcular prévia
          </Button>
          <Button
            disabled={!prontaParaExecutar || arquivar.isPending}
            onClick={() => setConfirmar(true)}
          >
            Arquivar
          </Button>
        </div>
        {previa.data !== undefined && (
          <p className="text-sm">
            Prévia para {diasPrevia} dias: <strong>{previa.data}</strong> atividade(s)
            seriam arquivadas.
          </p>
        )}
        {arquivar.data !== undefined && (
          <p className="text-sm">
            Última execução: <strong>{arquivar.data}</strong> atividade(s) arquivada(s).
          </p>
        )}
      </CardContent>
      <AlertDialog open={confirmar} onOpenChange={setConfirmar}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Arquivar atividades com mais de {diasPrevia} dias?
            </AlertDialogTitle>
            <AlertDialogDescription>
              A prévia contou {previa.data ?? 0} atividade(s). Elas saem das listas; dá
              para restaurar depois.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (diasPrevia !== null)
                  arquivar.mutate(diasPrevia, {
                    onSuccess: () => {
                      previa.reset();
                      setDiasPrevia(null);
                    },
                  });
                setConfirmar(false);
              }}
            >
              Arquivar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

export function ManutencaoTab() {
  return (
    <div className="space-y-4">
      <LimpezaLogs />
      <LimpezaRegistros />
      <ArquivarAtividades />
    </div>
  );
}
