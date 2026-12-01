import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertTriangle, CheckCircle2, ShieldAlert, FileStack } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  listarProblemas,
  useQuoteToSaleInvariants,
} from '@/hooks/admin/useQuoteToSaleInvariants';

/**
 * Integridade do fluxo cotacao -> pedido.
 *
 * A view v_quote_to_sale_invariants existia e ninguem a lia (o unico lugar em
 * src/ que citava o nome era o types.ts gerado). Cotacao virando pedido errado
 * nao aparecia em tela nenhuma. Este cartao coloca o `all_ok` e os quatro
 * contadores no painel /admin, que ja e guardado por <Admin>.
 */
export function QuoteToSaleInvariantsCard() {
  const { data, isLoading, isError } = useQuoteToSaleInvariants();
  const problemas = data ? listarProblemas(data) : [];

  return (
    <Card className="border-border/40">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm font-display font-black uppercase tracking-widest italic">
          <FileStack className="h-4 w-4 text-primary" />
          Integridade cotação → pedido
          {data && (
            <Badge
              variant="outline"
              className={
                data.all_ok
                  ? 'ml-auto border-success/30 bg-success/10 text-success text-[10px] font-black'
                  : 'ml-auto border-destructive/30 bg-destructive/10 text-destructive text-[10px] font-black'
              }
            >
              {data.all_ok ? 'TUDO OK' : `${problemas.length} PROBLEMA(S)`}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading ? (
          <div className="space-y-2" aria-busy="true">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        ) : isError ? (
          <p role="alert" className="text-xs text-destructive">
            Não foi possível ler as invariantes do fluxo de conversão.
          </p>
        ) : !data ? (
          <p className="text-xs text-muted-foreground italic">
            Sem leitura disponível para o seu perfil.
          </p>
        ) : data.all_ok ? (
          <div className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-success mt-0.5 shrink-0" />
            <div className="text-xs text-muted-foreground">
              Nenhuma divergência: sem número de pedido duplicado, sem venda órfã de
              cotação, sem cotação com pedido repetido e a sequence em dia.
            </div>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {problemas.map(p => (
              <li key={p.chave} className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold">
                    {p.rotulo}
                    <span className="ml-1.5 font-mono tabular-nums text-destructive">
                      {p.valor}
                    </span>
                  </p>
                  <p className="text-[10px] text-muted-foreground leading-relaxed">
                    {p.detalhe}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}

        {data && (
          <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/40 text-[10px] text-muted-foreground">
            <span className="flex items-center gap-1">
              <ShieldAlert className="h-3 w-3" />
              sequence {data.orders_conversion_seq_last} · maior ORC-{' '}
              {data.max_orc_suffix}
            </span>
            {data.checked_at && (
              <span className="font-mono tabular-nums">
                {format(new Date(data.checked_at), 'dd/MM HH:mm', { locale: ptBR })}
              </span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
