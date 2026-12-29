import { Button } from '@/components/ui/button';
import {
  useDefinirQuemGrava,
  useQuemGrava,
  type QuemGravaDoItem,
} from '@/hooks/orders/useQuemGrava';

const TEXTO: Record<QuemGravaDoItem['quem'], string> = {
  fornecedor: 'Gravação: o fornecedor entrega gravado',
  interna: 'Gravação: a Promo grava',
  misto: 'Gravação: parte vem gravada do fornecedor, parte a Promo grava',
  nenhuma: 'Sem gravação',
  nao_informado: 'Quem grava: não informado. Compras confere antes de comprar.',
};

/** Quem grava o item, e a escolha para quem pode definir antes da compra. */
export function QuemGrava({ pedidoId, itemId }: { pedidoId: string; itemId: string }) {
  const lista = useQuemGrava(pedidoId);
  const definir = useDefinirQuemGrava(pedidoId);
  const item = lista.data?.find(i => i.item_id === itemId);

  if (lista.isError) {
    return (
      <p role="alert" className="mt-0.5 text-xs text-destructive">
        Não foi possível saber quem grava este item.
      </p>
    );
  }
  if (!item) return null;

  const opcao = (externa: boolean, texto: string) => {
    const marcada = item.quem === (externa ? 'fornecedor' : 'interna');
    return (
      <Button
        size="sm"
        variant={marcada ? 'secondary' : 'outline'}
        aria-pressed={marcada}
        disabled={marcada || definir.isPending}
        onClick={() => definir.mutate({ itemId, externa })}
      >
        {texto}
      </Button>
    );
  };

  return (
    <div className="mt-1 space-y-1.5">
      <p
        className={
          item.quem === 'nao_informado'
            ? 'text-xs text-status-warning'
            : 'text-xs text-muted-foreground'
        }
      >
        {TEXTO[item.quem]}
      </p>
      {item.pode_definir && item.quem !== 'nenhuma' && (
        <div className="flex flex-wrap gap-2">
          {opcao(true, 'Fornecedor entrega gravado')}
          {opcao(false, 'A Promo grava')}
        </div>
      )}
    </div>
  );
}
