/**
 * AdminCalendarioFeriadosPage — /admin/calendario-feriados
 *
 * Gestão do calendário de feriados (`calendario_feriado`), que até então existia só no
 * banco: é ele que `eh_dia_util`, `dias_uteis_somar/subtrair/entre`,
 * `prazo_politica_avaliar` e `pedido_prazo_registrar` consultam para contar prazo em
 * dias úteis e medir pontualidade do pedido. Ano sem feriado cadastrado = feriado
 * contado como dia útil e prazo prometido mais curto do que a fábrica consegue.
 *
 * Leitura é aberta a autenticados; escrita é de admin/gestor (policy
 * `calendario_feriado_write` e checagem de papel dentro de `calendario_feriado_importar`).
 */
import { useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  Plus,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  ORIGEM_NACIONAL,
  useCoberturaDoCalendario,
  useExcluirFeriado,
  useFeriadosDoAno,
  useImportarFeriadosNacionais,
  useSalvarFeriado,
  type FeriadoRow,
} from '@/hooks/calendario/useCalendarioFeriados';
import { toBusinessDate } from '@/lib/date';

const NACIONAL = '__nacional__';

const UFS = [
  'AC',
  'AL',
  'AP',
  'AM',
  'BA',
  'CE',
  'DF',
  'ES',
  'GO',
  'MA',
  'MT',
  'MS',
  'MG',
  'PA',
  'PB',
  'PR',
  'PE',
  'PI',
  'RJ',
  'RN',
  'RS',
  'RO',
  'RR',
  'SC',
  'SP',
  'SE',
  'TO',
] as const;

/** Formata `AAAA-MM-DD` em UTC: a coluna é `date` e não pode escorregar de fuso. */
function formatarData(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}

interface FormFeriado {
  id?: string;
  data: string;
  nome: string;
  uf: string | null;
}

const FORM_VAZIO: FormFeriado = { data: '', nome: '', uf: null };

function DialogoDeFeriado({
  aberto,
  onOpenChange,
  inicial,
}: {
  aberto: boolean;
  onOpenChange: (v: boolean) => void;
  inicial: FormFeriado;
}) {
  const [form, setForm] = useState<FormFeriado>(inicial);
  const salvar = useSalvarFeriado();
  const editando = Boolean(inicial.id);
  const invalido = !form.data || !form.nome.trim();

  // Reabrir o diálogo com outra linha precisa recarregar o formulário.
  const [ultimoInicial, setUltimoInicial] = useState(inicial);
  if (ultimoInicial !== inicial) {
    setUltimoInicial(inicial);
    setForm(inicial);
  }

  return (
    <Dialog open={aberto} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editando ? 'Editar feriado' : 'Novo feriado'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="feriado-data">Data</Label>
            <Input
              id="feriado-data"
              type="date"
              value={form.data}
              onChange={e => setForm(f => ({ ...f, data: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="feriado-nome">Nome</Label>
            <Input
              id="feriado-nome"
              placeholder="Ex.: Recesso de fim de ano"
              value={form.nome}
              onChange={e => setForm(f => ({ ...f, nome: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="feriado-uf">Abrangência</Label>
            <Select
              value={form.uf ?? NACIONAL}
              onValueChange={v => setForm(f => ({ ...f, uf: v === NACIONAL ? null : v }))}
            >
              <SelectTrigger id="feriado-uf">
                <SelectValue placeholder="Abrangência" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NACIONAL}>Nacional (todas as UFs)</SelectItem>
                {UFS.map(uf => (
                  <SelectItem key={uf} value={uf}>
                    Somente {uf}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            disabled={invalido || salvar.isPending}
            onClick={() =>
              salvar.mutate(
                { id: form.id, data: form.data, nome: form.nome, uf: form.uf },
                { onSuccess: () => onOpenChange(false) }
              )
            }
          >
            {salvar.isPending ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function LinhaDeFeriado({ feriado }: { feriado: FeriadoRow }) {
  const excluir = useExcluirFeriado();
  return (
    <TableRow>
      <TableCell className="whitespace-nowrap">{formatarData(feriado.data)}</TableCell>
      <TableCell>{feriado.nome}</TableCell>
      <TableCell>
        {feriado.uf ? (
          <Badge variant="outline">Somente {feriado.uf}</Badge>
        ) : (
          <Badge variant="secondary">Nacional</Badge>
        )}
      </TableCell>
      <TableCell className="text-muted-foreground text-xs">{feriado.origem}</TableCell>
      <TableCell className="text-right">
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Remover ${feriado.nome}`}
          disabled={excluir.isPending}
          onClick={() => excluir.mutate(feriado.id)}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </TableCell>
    </TableRow>
  );
}

export default function AdminCalendarioFeriadosPage() {
  const anoAtual = useMemo(() => Number(toBusinessDate().slice(0, 4)), []);
  const [ano, setAno] = useState(anoAtual);
  const [dialogoAberto, setDialogoAberto] = useState(false);
  const [formInicial, setFormInicial] = useState<FormFeriado>(FORM_VAZIO);

  const feriados = useFeriadosDoAno(ano);
  const cobertura = useCoberturaDoCalendario();
  const importar = useImportarFeriadosNacionais();

  const linhas = feriados.data ?? [];
  const jaImportado = linhas.some(f => f.origem === ORIGEM_NACIONAL);

  /** Primeiro ano, a partir do atual, sem nenhum feriado cadastrado. */
  const primeiroAnoVazio = useMemo(() => {
    const mapa = cobertura.data;
    if (!mapa) return null;
    for (let a = anoAtual; a <= anoAtual + 10; a++) {
      if (!mapa[a]) return a;
    }
    return null;
  }, [cobertura.data, anoAtual]);

  function abrirNovo() {
    setFormInicial({ ...FORM_VAZIO, data: `${ano}-01-01` });
    setDialogoAberto(true);
  }

  return (
    <div className="container mx-auto px-4 py-6 space-y-6">
      <Helmet>
        <title>Calendário de feriados | Promo Champions</title>
      </Helmet>

      <div>
        <h1 className="text-2xl font-bold">Calendário de feriados</h1>
        <p className="text-sm text-muted-foreground">
          Base de dias não úteis usada no prazo do pedido e na pontualidade. Feriado que
          falta aqui é contado como dia útil e encurta o prazo prometido ao cliente.
        </p>
      </div>

      {primeiroAnoVazio !== null && (
        <Card role="alert" className="border-destructive/40">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-6">
            <p className="text-sm">
              O calendário não tem nenhum feriado cadastrado em{' '}
              <strong>{primeiroAnoVazio}</strong>. Até lá os prazos contam todos os dias
              de semana como úteis.
            </p>
            <Button
              size="sm"
              variant="outline"
              disabled={importar.isPending}
              onClick={() => {
                setAno(primeiroAnoVazio);
                importar.mutate(primeiroAnoVazio);
              }}
            >
              <Download className="mr-2 h-4 w-4" />
              Importar {primeiroAnoVazio}
            </Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
          <CardTitle className="flex items-center gap-2 text-base">
            <CalendarDays className="h-4 w-4" />
            Feriados de {ano}
            <span className="text-sm font-normal text-muted-foreground">
              ({linhas.length})
            </span>
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              aria-label="Ano anterior"
              onClick={() => setAno(a => a - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Próximo ano"
              onClick={() => setAno(a => a + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={importar.isPending}
              onClick={() => importar.mutate(ano)}
            >
              <Download className="mr-2 h-4 w-4" />
              {jaImportado
                ? `Reimportar nacionais de ${ano}`
                : `Importar nacionais de ${ano}`}
            </Button>
            <Button size="sm" onClick={abrirNovo}>
              <Plus className="mr-2 h-4 w-4" />
              Novo feriado
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {feriados.isLoading ? (
            <Skeleton className="h-32 w-full" />
          ) : feriados.isError ? (
            <div role="alert" className="space-y-2 py-8 text-center">
              <p className="text-sm text-destructive">
                Não foi possível carregar o calendário.
              </p>
              <Button variant="outline" size="sm" onClick={() => feriados.refetch()}>
                Tentar novamente
              </Button>
            </div>
          ) : linhas.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Nenhum feriado cadastrado em {ano}. Importe os nacionais e complemente com
              os feriados regionais e o recesso da empresa.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Nome</TableHead>
                  <TableHead>Abrangência</TableHead>
                  <TableHead>Origem</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {linhas.map(f => (
                  <LinhaDeFeriado key={f.id} feriado={f} />
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <DialogoDeFeriado
        aberto={dialogoAberto}
        onOpenChange={setDialogoAberto}
        inicial={formInicial}
      />
    </div>
  );
}
