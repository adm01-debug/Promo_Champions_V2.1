import { useState } from 'react';
import { History } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { useUserRoles } from '@/hooks/useUserRoles';
import {
  useHistoricoDeEstoque,
  useLancarAjusteDeEstoque,
} from '@/hooks/products/useProductStockLog';

interface ProductStockHistoryDialogProps {
  product: { id: string; name: string; stock_quantity?: number | null } | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const TIPO_MOVIMENTACAO: Record<string, string> = {
  entry: 'Entrada',
  exit: 'Saída',
  adjustment: 'Ajuste',
};

const formatarData = (iso: string) =>
  iso
    ? new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
    : '—';

/** Histórico de estoque do produto (product_stock_log + stock_movements) e lançamento de ajuste. */
export function ProductStockHistoryDialog({
  product,
  open,
  onOpenChange,
}: ProductStockHistoryDialogProps) {
  const historico = useHistoricoDeEstoque(product?.id);
  const lancar = useLancarAjusteDeEstoque(product?.id);
  const { isAdminOrManager } = useUserRoles();
  const [sentido, setSentido] = useState<'entrada' | 'saida'>('entrada');
  const [quantidade, setQuantidade] = useState('');
  const [motivo, setMotivo] = useState('');

  const saldo = Number(product?.stock_quantity ?? 0);
  const qtd = Number(quantidade);
  const variacao = sentido === 'entrada' ? qtd : -qtd;
  const saldoFinal = saldo + variacao;
  const quantidadeValida = Number.isInteger(qtd) && qtd > 0;
  const semSaldo = quantidadeValida && saldoFinal < 0;
  const podeLancar = quantidadeValida && !semSaldo && motivo.trim().length > 0;

  const confirmar = () => {
    if (!podeLancar) return;
    lancar.mutate(
      { variacao, motivo: motivo.trim() },
      {
        onSuccess: () => {
          setQuantidade('');
          setMotivo('');
        },
      }
    );
  };

  const eventos = historico.data ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="h-4 w-4 text-primary" />
            Histórico de estoque
          </DialogTitle>
          <DialogDescription>
            {product?.name} — saldo atual: <strong>{saldo}</strong> un.
          </DialogDescription>
        </DialogHeader>

        {isAdminOrManager && (
          <div className="rounded-lg border border-border/50 bg-muted/30 p-4 space-y-3">
            <p className="text-sm font-medium">Lançar ajuste</p>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="ajuste-sentido">Tipo</Label>
                <Select
                  value={sentido}
                  onValueChange={v => setSentido(v as 'entrada' | 'saida')}
                >
                  <SelectTrigger id="ajuste-sentido">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="entrada">Entrada (+)</SelectItem>
                    <SelectItem value="saida">Saída (−)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="ajuste-qtd">Quantidade</Label>
                <Input
                  id="ajuste-qtd"
                  type="number"
                  min={1}
                  step={1}
                  value={quantidade}
                  onChange={e => setQuantidade(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="ajuste-motivo">Motivo</Label>
                <Input
                  id="ajuste-motivo"
                  value={motivo}
                  onChange={e => setMotivo(e.target.value)}
                  placeholder="Ex.: contagem, avaria"
                />
              </div>
            </div>
            {semSaldo && (
              <p role="alert" className="text-xs text-destructive">
                A saída é maior que o saldo atual ({saldo} un.).
              </p>
            )}
            <Button
              size="sm"
              onClick={confirmar}
              disabled={!podeLancar || lancar.isPending}
            >
              {lancar.isPending ? 'Lançando...' : 'Lançar ajuste'}
            </Button>
          </div>
        )}

        {historico.isLoading ? (
          <Skeleton className="h-32 w-full" />
        ) : historico.isError ? (
          <div role="alert" className="text-center py-6 space-y-2">
            <p className="text-sm text-destructive">
              Não foi possível carregar o histórico.
            </p>
            <Button variant="outline" size="sm" onClick={() => historico.refetch()}>
              Tentar novamente
            </Button>
          </div>
        ) : eventos.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">
            Nenhum lançamento de estoque para este produto.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Origem</TableHead>
                <TableHead className="text-right">Variação</TableHead>
                <TableHead>Motivo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {eventos.map(e => (
                <TableRow key={e.id}>
                  <TableCell className="whitespace-nowrap">
                    {formatarData(e.criadoEm)}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {e.origem === 'ajuste'
                        ? 'Ajuste'
                        : `Movimentação · ${TIPO_MOVIMENTACAO[e.tipo ?? ''] ?? e.tipo}`}
                    </Badge>
                  </TableCell>
                  <TableCell
                    className={`text-right tabular-nums ${
                      e.variacao > 0
                        ? 'text-status-success'
                        : e.variacao < 0
                          ? 'text-destructive'
                          : ''
                    }`}
                  >
                    {e.variacao > 0
                      ? `+${e.variacao}`
                      : e.variacao === 0
                        ? `${e.quantidade} (ajuste)`
                        : e.variacao}
                  </TableCell>
                  <TableCell>{e.motivo ?? '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </DialogContent>
    </Dialog>
  );
}
