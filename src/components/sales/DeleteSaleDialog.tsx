import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2 } from 'lucide-react';
import { useDeleteSale } from '@/hooks/sales/useSalesData';

interface DeleteSaleDialogProps {
  saleId: string;
  cliente?: string | null;
  produto?: string | null;
}

/**
 * Exclusao logica de venda. A linha sai das telas (a view sales_with_markup
 * filtra deleted_at) e fica na Lixeira do admin para restauracao.
 */
export function DeleteSaleDialog({ saleId, cliente, produto }: DeleteSaleDialogProps) {
  const [aberto, setAberto] = useState(false);
  const [motivo, setMotivo] = useState('');
  const { mutate, isPending } = useDeleteSale();

  const confirmar = (evento?: { preventDefault?: () => void }) => {
    evento?.preventDefault?.();
    mutate(
      { id: saleId, reason: motivo },
      {
        onSuccess: () => {
          setAberto(false);
          setMotivo('');
        },
      }
    );
  };

  const abrir = (valor: boolean) => {
    if (!valor && isPending) return;
    setAberto(valor);
    if (!valor) setMotivo('');
  };

  const alvo = [cliente, produto].filter(Boolean).join(' - ');

  return (
    <AlertDialog open={aberto} onOpenChange={abrir}>
      <AlertDialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-10 w-10 rounded-xl bg-destructive/10 border border-destructive/20 hover:bg-destructive/20 group-hover:scale-110 transition-all"
          title="Excluir venda"
          aria-label={alvo ? `Excluir venda de ${alvo}` : 'Excluir venda'}
        >
          <Trash2 className="h-4 w-4 text-destructive" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="glass border-border/50">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-section-title text-destructive">
            Excluir venda
          </AlertDialogTitle>
          <AlertDialogDescription>
            {alvo
              ? `"${alvo}" sai das telas e vai para a Lixeira, onde o admin pode restaurar.`
              : 'A venda sai das telas e vai para a Lixeira, onde o admin pode restaurar.'}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-2">
          <Label htmlFor="motivo-exclusao-venda">Motivo (opcional)</Label>
          <Textarea
            id="motivo-exclusao-venda"
            value={motivo}
            onChange={e => setMotivo(e.target.value)}
            placeholder="Ex.: duplicidade, teste, negocio cancelado"
            maxLength={280}
            className="min-h-[70px]"
            disabled={isPending}
          />
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={confirmar}
            disabled={isPending}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Excluindo...
              </>
            ) : (
              'Excluir'
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
