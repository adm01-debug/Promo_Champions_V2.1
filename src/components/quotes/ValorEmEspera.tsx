import type { AprovacaoEmEspera } from '@/hooks/useQuotes';

const MOTIVO: Record<string, string> = {
  sem_valor: 'sem valor, aguardando Compras',
  falta_confirmar: 'aguardando Compras confirmar o valor',
  custo_subiu: 'o custo subiu: o vendedor precisa rever o preço no Promo Gifts',
};

/** O cliente aprovou, mas o pedido ainda não nasceu: diz qual item falta e com quem está. */
export function ValorEmEspera({ espera }: { espera: AprovacaoEmEspera }) {
  return (
    <div className="mt-1 space-y-0.5 text-xs text-status-warning">
      <p className="font-medium">
        Aprovado pelo cliente. O pedido espera a confirmação do valor:
      </p>
      <ul className="list-disc pl-4">
        {espera.itens.map((i, n) => (
          <li key={n}>
            {i.item ?? 'Item'}: {i.texto ?? MOTIVO[i.motivo] ?? 'valor a confirmar'}
          </li>
        ))}
      </ul>
    </div>
  );
}
