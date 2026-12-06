import { useState } from 'react';
import { Pencil } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { textoValido, useUpdateOwnSale } from '@/hooks/sales/useUpdateOwnSale';

interface CorrigirNegocioDialogProps {
  saleId: string;
  cliente?: string | null;
  produto?: string | null;
}

/**
 * Correção de cliente e produto de um negócio da própria carteira. Grava pela
 * RPC update_own_sale, que recusa negócio de outro vendedor.
 */
export function CorrigirNegocioDialog({
  saleId,
  cliente: clienteProp,
  produto: produtoProp,
}: CorrigirNegocioDialogProps) {
  const clienteAtual = clienteProp ?? '';
  const produtoAtual = produtoProp ?? '';
  const [aberto, setAberto] = useState(false);
  const [cliente, setCliente] = useState(clienteAtual);
  const [produto, setProduto] = useState(produtoAtual);
  const { mutate, isPending } = useUpdateOwnSale();

  const clienteOk = textoValido(cliente);
  const produtoOk = textoValido(produto);
  const mudou =
    cliente.trim() !== clienteAtual.trim() || produto.trim() !== produtoAtual.trim();

  const salvar = () => {
    mutate(
      { saleId, clientName: cliente, productName: produto },
      { onSuccess: () => setAberto(false) }
    );
  };

  const abrir = (valor: boolean) => {
    setAberto(valor);
    if (valor) {
      setCliente(clienteAtual);
      setProduto(produtoAtual);
    }
  };

  return (
    <Dialog open={aberto} onOpenChange={abrir}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          aria-label={`Corrigir negócio de ${clienteAtual}`}
        >
          <Pencil className="h-4 w-4" /> Corrigir
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Corrigir negócio</DialogTitle>
          <DialogDescription>
            Ajuste o nome do cliente e do produto. Só funciona em negócio da sua carteira.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="correcao-cliente">Cliente</Label>
            <Input
              id="correcao-cliente"
              value={cliente}
              onChange={evento => setCliente(evento.target.value)}
            />
            {!clienteOk && (
              <p className="text-xs text-destructive">Use entre 2 e 200 caracteres.</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="correcao-produto">Produto</Label>
            <Input
              id="correcao-produto"
              value={produto}
              onChange={evento => setProduto(evento.target.value)}
            />
            {!produtoOk && (
              <p className="text-xs text-destructive">Use entre 2 e 200 caracteres.</p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button
            onClick={salvar}
            disabled={!clienteOk || !produtoOk || !mudou || isPending}
          >
            {isPending ? 'Salvando…' : 'Salvar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
