import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { OrderRow } from '@/hooks/orders/useOrder';
import { creditStatusLabel, formatBRL, formatDateTime } from './orderHelpers';

const MODO_FISCAL: Record<string, string> = {
  remessa_e_venda_apos_entrega: 'Remessa agora, nota de venda depois da entrega',
  venda_na_saida: 'Nota de venda na saída',
};
const MOTIVO_DA_RECUSA: Record<string, string> = {
  credito: 'Crédito',
  margem: 'Margem',
  outro: 'Outro motivo',
};

/** Só leitura: quem define é o Financeiro, e o banco não aceita mudança feita daqui. */
export function CondicoesDoFinanceiroCard({ pedido }: { pedido: OrderRow }) {
  const credito = pedido.credit_status;
  if (!credito || credito === 'nao_aplicavel') return null;

  const sinal = [
    pedido.sinal_percentual != null &&
      `${Number(pedido.sinal_percentual).toLocaleString('pt-BR')}%`,
    pedido.sinal_valor != null && formatBRL(Number(pedido.sinal_valor)),
  ].filter(Boolean);
  // Valor ou percentual: o barramento do Financeiro só leva o percentual (mesma regra do banco).
  const exigeSinal =
    Number(pedido.sinal_valor ?? 0) > 0 || Number(pedido.sinal_percentual ?? 0) > 0;
  const semDecisao = credito === 'reprovado' ? null : 'Sem decisão do Financeiro';
  const linhas: [string, string | null][] = [
    ['Análise', creditStatusLabel(credito)],
    ['Sinal', sinal.length > 0 ? sinal.join(' · ') : semDecisao],
    [
      'Sinal pago',
      exigeSinal
        ? pedido.sinal_pago_em
          ? `Confirmado em ${formatDateTime(pedido.sinal_pago_em)}`
          : 'Ainda nao confirmado pelo Financeiro'
        : null,
    ],
    [
      'Modo fiscal',
      pedido.modo_fiscal
        ? (MODO_FISCAL[pedido.modo_fiscal] ?? pedido.modo_fiscal)
        : semDecisao,
    ],
    [
      'Motivo da recusa',
      pedido.credit_refusal_reason
        ? (MOTIVO_DA_RECUSA[pedido.credit_refusal_reason] ?? pedido.credit_refusal_reason)
        : null,
    ],
    ['Parecer', pedido.credit_notes || null],
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Definido pelo Financeiro</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <dl className="space-y-2">
          {linhas.map(
            ([rotulo, valor]) =>
              valor && (
                <div key={rotulo} className="flex items-start justify-between gap-4">
                  <dt className="text-muted-foreground">{rotulo}</dt>
                  <dd className="text-right break-words">{valor}</dd>
                </div>
              )
          )}
        </dl>
        {pedido.modo_fiscal_motivo && pedido.modo_fiscal_em && (
          <p className="text-muted-foreground">
            Modo fiscal mudado em {formatDateTime(pedido.modo_fiscal_em)}:{' '}
            {pedido.modo_fiscal_motivo}
          </p>
        )}
        {pedido.modo_fiscal_a_conferir && (
          <p className="text-status-warning">
            Modo fiscal a conferir com o Financeiro: veio como "
            {pedido.modo_fiscal_a_conferir}".
          </p>
        )}
        {(!pedido.modo_fiscal || (exigeSinal && !pedido.sinal_pago_em)) && (
          <p className="text-status-warning">
            Este pedido nao vai para producao enquanto o que falta aqui nao for resolvido.
          </p>
        )}
        {credito === 'aprovado' && !pedido.modo_fiscal && sinal.length === 0 && (
          <p className="text-muted-foreground">
            O Financeiro aprovou sem informar sinal nem modo fiscal.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
