import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Ban, Copy, Eye, Plus } from 'lucide-react';
import { toast } from 'sonner';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useCustomReports } from '@/hooks/reporting/useCustomReports';
import {
  useCriarLinkInterno,
  useLinksInternosDeRelatorio,
  useRevogarLinkInterno,
  type LinkInternoDeRelatorio,
} from '@/hooks/reporting/useLinksInternosDeRelatorio';
import {
  montarLinkInterno,
  normalizarDominios,
  situacaoDoLink,
} from './reportSchedulePure';

const VALIDADES = [
  { valor: '7', rotulo: '7 dias' },
  { valor: '30', rotulo: '30 dias' },
  { valor: '90', rotulo: '90 dias' },
  { valor: 'nunca', rotulo: 'Sem expiração' },
];

const quando = (iso: string | null) =>
  iso ? format(new Date(iso), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR }) : '—';

export function ReportLinksPanel() {
  const links = useLinksInternosDeRelatorio();
  const relatorios = useCustomReports();
  const criar = useCriarLinkInterno();
  const revogar = useRevogarLinkInterno();

  const [aberto, setAberto] = useState(false);
  const [reportId, setReportId] = useState('');
  const [validade, setValidade] = useState('30');
  const [dominios, setDominios] = useState('');
  const [paraRevogar, setParaRevogar] = useState<LinkInternoDeRelatorio | null>(null);

  const nomeDe = useMemo(() => {
    const m = new Map((relatorios.data ?? []).map(r => [r.id, r.name]));
    return (id: string) => m.get(id) ?? 'Relatório removido';
  }, [relatorios.data]);

  const copiar = async (token: string) => {
    try {
      await navigator.clipboard.writeText(
        montarLinkInterno(window.location.origin, token)
      );
      toast.success('Link copiado');
    } catch {
      toast.error('Não foi possível copiar o link');
    }
  };

  const gerar = () => {
    if (!reportId) {
      toast.error('Escolha o relatório.');
      return;
    }
    const expires =
      validade === 'nunca'
        ? null
        : new Date(Date.now() + Number(validade) * 24 * 60 * 60 * 1000).toISOString();
    criar.mutate(
      {
        report_id: reportId,
        expires_at: expires,
        allowed_domains: normalizarDominios(dominios),
      },
      {
        onSuccess: token => {
          setAberto(false);
          setReportId('');
          setDominios('');
          void copiar(token);
        },
      }
    );
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
        <div className="space-y-1">
          <CardTitle className="text-base">Links de relatório</CardTitle>
          <CardDescription>
            Link com expiração e contagem de visualizações. Abre para usuários logados no
            sistema; para compartilhar fora, use o embed público do relatório (botão
            "Embed" no editor).
          </CardDescription>
        </div>
        <Button size="sm" className="gap-1" onClick={() => setAberto(true)}>
          <Plus className="h-4 w-4" /> Novo link
        </Button>
      </CardHeader>
      <CardContent>
        {links.isLoading ? (
          <Skeleton className="h-32" />
        ) : links.isError ? (
          <p className="text-sm text-destructive">
            Não foi possível carregar os links:{' '}
            {links.error instanceof Error ? links.error.message : 'erro desconhecido'}
          </p>
        ) : !links.data?.length ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Nenhum link criado.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Relatório</TableHead>
                <TableHead>Situação</TableHead>
                <TableHead>Expira em</TableHead>
                <TableHead>Domínios</TableHead>
                <TableHead className="text-right">Visualizações</TableHead>
                <TableHead>Última</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {links.data.map(l => {
                const sit = situacaoDoLink(l);
                return (
                  <TableRow key={l.id}>
                    <TableCell className="font-medium">{nomeDe(l.report_id)}</TableCell>
                    <TableCell>
                      <Badge variant={sit === 'ativo' ? 'secondary' : 'destructive'}>
                        {sit === 'ativo'
                          ? 'Ativo'
                          : sit === 'expirado'
                            ? 'Expirado'
                            : 'Revogado'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {l.expires_at ? quando(l.expires_at) : 'Sem expiração'}
                    </TableCell>
                    <TableCell
                      className="max-w-40 truncate"
                      title={(l.allowed_domains ?? []).join(', ')}
                    >
                      {(l.allowed_domains ?? []).join(', ') || 'Qualquer'}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Eye className="h-3 w-3" />
                        {l.view_count}
                      </span>
                    </TableCell>
                    <TableCell>{quando(l.last_viewed_at)}</TableCell>
                    <TableCell className="text-right space-x-1 whitespace-nowrap">
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1"
                        onClick={() => copiar(l.public_token)}
                      >
                        <Copy className="h-3 w-3" /> Copiar link
                      </Button>
                      {l.is_active && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="gap-1 text-destructive"
                          onClick={() => setParaRevogar(l)}
                        >
                          <Ban className="h-3 w-3" /> Revogar
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>

      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Novo link de relatório</DialogTitle>
            <DialogDescription>O link é copiado assim que for criado.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Relatório</Label>
              <Select value={reportId} onValueChange={setReportId}>
                <SelectTrigger aria-label="Relatório do link">
                  <SelectValue placeholder="Escolha o relatório" />
                </SelectTrigger>
                <SelectContent>
                  {(relatorios.data ?? []).map(r => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Validade</Label>
              <Select value={validade} onValueChange={setValidade}>
                <SelectTrigger aria-label="Validade">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {VALIDADES.map(v => (
                    <SelectItem key={v.valor} value={v.valor}>
                      {v.rotulo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="dominios-permitidos">Domínios permitidos (iframe)</Label>
              <Input
                id="dominios-permitidos"
                placeholder="intranet.empresa.com, portal.empresa.com"
                value={dominios}
                onChange={e => setDominios(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Vazio = qualquer origem. A restrição vale quando o link é aberto dentro de
                um iframe.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button onClick={gerar} disabled={criar.isPending}>
              {criar.isPending ? 'Criando…' : 'Gerar link'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!paraRevogar} onOpenChange={o => !o && setParaRevogar(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revogar este link?</AlertDialogTitle>
            <AlertDialogDescription>
              Quem tiver o link deixa de conseguir abrir o relatório imediatamente. Para
              voltar a compartilhar é preciso gerar outro link.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={revogar.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={revogar.isPending}
              onClick={() => {
                if (!paraRevogar) return;
                revogar.mutate(paraRevogar.id, { onSuccess: () => setParaRevogar(null) });
              }}
            >
              Revogar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
