import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import type { Deal } from '@/hooks/usePipeline';
import { useSalespeopleList } from '@/hooks/sales/useSalespeopleList';

/** Grava quem vendeu, só se a venda ainda estiver sem vendedor, e devolve a versão nova. */
async function definirVendedor(dealId: string, vendedorId: string) {
  const { data, error } = await supabase
    .from('sales')
    .update({ salesperson_id: vendedorId })
    .eq('id', dealId)
    .is('salesperson_id', null)
    .select('id, version');
  if (error) throw error;
  // A RLS filtra a linha sem devolver erro: zero linhas é falta de permissão, ou outra pessoa definiu antes.
  const gravada = data?.[0];
  if (!gravada) throw new Error('NAO_GRAVOU');
  return gravada.version;
}

interface Props {
  /** Venda sem vendedor solta em "ganha"; `null` fecha a pergunta. */
  negocio: Deal | null;
  onFechar: () => void;
  /** Vendedor gravado: segue com a mudança de etapa, na versão nova da venda. */
  onDefinido: (dealId: string, versao: number) => void;
}

function Pergunta({ negocio, onFechar, onDefinido }: Props & { negocio: Deal }) {
  const vendedores = useSalespeopleList();
  const [vendedor, setVendedor] = useState('');
  const definir = useMutation({
    mutationFn: () => definirVendedor(negocio.id, vendedor),
    onSuccess: versao => {
      onDefinido(negocio.id, versao);
      onFechar();
    },
    onError: (e: Error) =>
      toast.error(
        e.message === 'NAO_GRAVOU'
          ? 'Não foi possível definir o vendedor. Peça ao gestor, ou atualize a tela: outra pessoa pode já ter definido.'
          : 'Não foi possível definir o vendedor. Tente de novo.'
      ),
  });

  return (
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Quem vendeu?</DialogTitle>
        <DialogDescription>
          A venda de {negocio.client_name || negocio.product_name} está sem vendedor.
          Escolha quem vendeu para ela ser ganha e entrar na meta e na comissão certa.
        </DialogDescription>
      </DialogHeader>
      <div className="space-y-1">
        <Label htmlFor="vendedor-da-venda">Vendedor</Label>
        <Select value={vendedor} onValueChange={setVendedor}>
          <SelectTrigger id="vendedor-da-venda" disabled={!vendedores.data}>
            <SelectValue
              placeholder={vendedores.isLoading ? 'Carregando' : 'Escolha o vendedor'}
            />
          </SelectTrigger>
          <SelectContent>
            {(vendedores.data ?? []).map(v => (
              <SelectItem key={v.id} value={v.id}>
                {v.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {vendedores.isError && (
          <p role="alert" className="text-sm text-destructive">
            Não foi possível carregar os vendedores.{' '}
            <button
              type="button"
              className="underline"
              onClick={() => void vendedores.refetch()}
            >
              Tentar de novo
            </button>
          </p>
        )}
        {vendedores.data?.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Nenhum vendedor ativo. Cadastre um antes de ganhar a venda.
          </p>
        )}
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onFechar}>
          Agora não
        </Button>
        <Button
          disabled={!vendedor || definir.isPending}
          onClick={() => definir.mutate()}
        >
          {definir.isPending ? 'Gravando' : 'Ganhar a venda'}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

/** Venda sem vendedor não pode ser ganha: a tela pergunta quem vendeu antes de mudar a etapa. */
export const VendedorDaVendaDialog = (props: Props) => (
  <Dialog open={!!props.negocio} onOpenChange={aberto => !aberto && props.onFechar()}>
    {props.negocio && (
      <Pergunta key={props.negocio.id} {...props} negocio={props.negocio} />
    )}
  </Dialog>
);
