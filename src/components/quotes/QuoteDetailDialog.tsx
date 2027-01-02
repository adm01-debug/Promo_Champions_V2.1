import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  Quote,
  parseQuoteItems,
  QUOTE_STATUSES,
  useConvertQuoteToSale,
} from '@/hooks/useQuotes';
import {
  FileDown,
  Building2,
  User,
  Clock,
  Link2,
  Package,
  ShoppingCart,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import { format, differenceInCalendarDays } from 'date-fns';
import { dataDaValidade } from '@/lib/quotes/regrasDoOrcamento';
import { ExcecaoDePedidoMinimo } from './ExcecaoDePedidoMinimo';
import { useSituacaoDoPedidoMinimo } from '@/hooks/comercial/useSituacaoDoPedidoMinimo';
import { ESPERANDO_AUTORIZACAO } from '@/lib/quotes/regrasDoOrcamento';
import { CadenciaDoOrcamento } from './CadenciaDoOrcamento';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { generateQuotePDF } from '@/lib/quotePdfExporter';

import { formatBRL } from '@/lib/money';
import { AvaliacaoDaAlcadaDoDesconto } from './AvaliacaoDaAlcadaDoDesconto';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
interface QuoteDetailDialogProps {
  quote: Quote | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function QuoteDetailDialog({ quote, open, onOpenChange }: QuoteDetailDialogProps) {
  const convertToSale = useConvertQuoteToSale();
  const situacaoNoMinimo = useSituacaoDoPedidoMinimo();
  const [pedindoAutorizacao, setPedindoAutorizacao] = useState(false);
  if (!quote) return null;

  const converter = async () => {
    const situacao = await situacaoNoMinimo(quote);
    if (situacao === 'pedir') setPedindoAutorizacao(true);
    else if (situacao === 'esperando') toast.info(ESPERANDO_AUTORIZACAO);
    else {
      convertToSale.mutate(quote.id, {
        onSuccess: r => {
          if (!r.aguardando_autorizacao) onOpenChange(false);
        },
      });
    }
  };

  const items = parseQuoteItems(quote.items);
  const statusConfig =
    QUOTE_STATUSES.find(s => s.value === quote.status) || QUOTE_STATUSES[0];
  const canConvert =
    ['approved', 'accepted', 'won'].includes(quote.status) && !quote.sale_id;
  const alreadyConverted = Boolean(quote.sale_id);

  const personalizationTotal = items.reduce(
    (sum, item) => sum + item.personalizations.reduce((ps, p) => ps + p.total_cost, 0),
    0
  );
  const productSubtotal = items.reduce(
    (sum, item) => sum + item.quantity * item.unit_price,
    0
  );
  const discountAmount = quote.discount_amount || 0;
  const discountPercent =
    productSubtotal > 0
      ? ((discountAmount / (productSubtotal + personalizationTotal)) * 100).toFixed(0)
      : '0';
  // A alcada e conferida no banco contra `quotes.discount_percent` (o mesmo
  // numero que `useQuotes.ts:212` le ao abrir o pedido automatico). O percentual
  // calculado na tela NAO serve de reserva: o gatilho
  // `quotes_trava_desconto_acima_da_alcada` sai sem avaliar nada quando a coluna
  // esta vazia ou zerada (supabase/schema.sql:23986), entao usar o numero da tela
  // nesse caso anunciaria um pedido de aprovacao que o envio nao abre.
  const percentualParaAlcada = Number(quote.discount_percent ?? 0);
  // O mesmo gatilho libera rascunho (supabase/schema.sql:23982) e so trava na
  // saida dele — que e quando o aviso ainda muda a decisao do vendedor. Fora do
  // rascunho o orcamento ja passou pela trava, e dizer que "o envio abre um
  // pedido" seria falso.
  const avaliarAlcadaDoDesconto = quote.status === 'draft' && percentualParaAlcada > 0;

  const expirationDays =
    quote.valid_until && (quote.status === 'sent' || quote.status === 'draft')
      ? differenceInCalendarDays(dataDaValidade(quote.valid_until), new Date())
      : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <DialogTitle className="text-section-title flex items-center gap-2">
                {quote.quote_number ? `Orçamento ${quote.quote_number}` : quote.title}
                <Badge className={cn('text-xs', statusConfig.color)} variant="outline">
                  {statusConfig.label}
                </Badge>
              </DialogTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Criado em{' '}
                {format(new Date(quote.created_at), "dd 'de' MMMM 'de' yyyy", {
                  locale: ptBR,
                })}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {expirationDays !== null && (
                <Badge
                  variant="outline"
                  className={cn(
                    'gap-1',
                    expirationDays < 0
                      ? 'text-destructive border-destructive/30'
                      : expirationDays <= 3
                        ? 'text-coins border-coins/30'
                        : 'text-muted-foreground'
                  )}
                >
                  <Clock className="h-3 w-3" />
                  {expirationDays < 0 ? 'Expirado' : `Expira em ${expirationDays}d`}
                </Badge>
              )}
              {quote.pdf_url ? (
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-1"
                  onClick={async () => {
                    // Bucket privado: pdf_url guarda o path — assina na hora.
                    // Quando o padrão não casa, NÃO abra o valor cru: `pdf_url`
                    // aceita string vinda de payload externo (edge
                    // receive-quote-sync), e abrir levava o usuário do CRM para
                    // um endereço de terceiro.
                    const match = quote.pdf_url!.match(/\/quote-pdfs\/(.+)$/);
                    const path = match?.[1] ? decodeURIComponent(match[1]) : null;
                    if (!path) {
                      toast.error('Link do PDF inválido nesta cotação');
                      return;
                    }
                    const { data, error } = await supabase.storage
                      .from('quote-pdfs')
                      .createSignedUrl(path, 3600);
                    if (error || !data?.signedUrl) {
                      toast.error('Sem acesso ao PDF desta cotação');
                      return;
                    }
                    window.open(data.signedUrl, '_blank', 'noopener');
                  }}
                >
                  <FileDown className="h-4 w-4" />
                  PDF Original
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-1"
                  onClick={() => generateQuotePDF(quote, items)}
                >
                  <FileDown className="h-4 w-4" />
                  Gerar PDF
                </Button>
              )}
              {alreadyConverted && (
                <Badge
                  variant="outline"
                  className="gap-1 text-status-success border-status-success/30"
                >
                  <CheckCircle2 className="h-3 w-3" />
                  Convertido em venda
                </Badge>
              )}
              {canConvert && (
                <Button
                  size="sm"
                  className="gap-1"
                  disabled={convertToSale.isPending}
                  onClick={converter}
                >
                  {convertToSale.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ShoppingCart className="h-4 w-4" />
                  )}
                  Converter em venda
                </Button>
              )}
            </div>
          </div>
        </DialogHeader>

        {/* Company & Contact */}
        <div className="grid grid-cols-2 gap-4 mt-2">
          <Card className="p-4 space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              <Building2 className="h-3.5 w-3.5" />
              Cliente
            </div>
            <p className="font-semibold">{quote.client_name}</p>
            {quote.external_reference && (
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Link2 className="h-3 w-3" />
                Ref: {quote.external_reference}
              </p>
            )}
          </Card>
          <Card className="p-4 space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              <User className="h-3.5 w-3.5" />
              Vendedor
            </div>
            <p className="font-semibold">{quote.salespeople?.name || '—'}</p>
            {quote.valid_until && (
              <p className="text-xs text-muted-foreground">
                Válido até {format(dataDaValidade(quote.valid_until), 'dd/MM/yyyy')}
              </p>
            )}
            {quote.data_evento && (
              <p className="text-xs text-muted-foreground">
                Evento do cliente {format(new Date(quote.data_evento), 'dd/MM/yyyy')}
              </p>
            )}
          </Card>
        </div>

        {quote.description && (
          <p className="text-sm text-muted-foreground">{quote.description}</p>
        )}

        {/* Items Table */}
        {items.length > 0 && (
          <div className="space-y-2">
            <h3 className="font-semibold flex items-center gap-2">
              <Package className="h-4 w-4" />
              Itens do Orçamento
            </h3>
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/30">
                      <th className="text-left p-3 text-primary font-semibold">
                        Produto
                      </th>
                      <th className="text-left p-3 text-primary font-semibold">
                        Personalização
                      </th>
                      <th className="text-right p-3 text-primary font-semibold">Qtd</th>
                      <th className="text-right p-3 text-primary font-semibold">
                        Unitário
                      </th>
                      <th className="text-right p-3 text-primary font-semibold">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, idx) => (
                      <tr key={idx} className="border-b last:border-0">
                        <td className="p-3">
                          <div>
                            {item.product_sku && (
                              <span className="text-xs bg-muted rounded px-1.5 py-0.5 mr-1">
                                {item.product_sku}
                              </span>
                            )}
                            {item.color_name && (
                              <span className="text-xs text-muted-foreground">
                                • {item.color_name}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5">{item.product_name}</p>
                        </td>
                        <td className="p-3">
                          {item.personalizations.length > 0 ? (
                            <div className="space-y-1">
                              {item.personalizations.map((p, pi) => (
                                <div key={pi} className="text-xs">
                                  <span className="font-medium text-primary">
                                    ✦ {p.technique_name}
                                  </span>
                                  <br />
                                  <span className="text-muted-foreground">
                                    {p.colors_count} cor{p.colors_count > 1 ? 'es' : ''} ·{' '}
                                    {p.positions_count} posição
                                  </span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span className="text-muted-foreground text-xs">—</span>
                          )}
                        </td>
                        <td className="p-3 text-right font-medium">{item.quantity}</td>
                        <td className="p-3 text-right">
                          {formatBRL(item.unit_price, { decimals: 2 })}
                        </td>
                        <td className="p-3 text-right font-semibold">
                          {formatBRL(item.subtotal, { decimals: 2 })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )}

        {/* Summary */}
        <Card className="p-4 ml-auto max-w-sm w-full space-y-1 text-sm">
          {items.length > 0 && (
            <>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal produtos:</span>
                <span>{formatBRL(productSubtotal, { decimals: 2 })}</span>
              </div>
              {personalizationTotal > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Personalização:</span>
                  <span>{formatBRL(personalizationTotal, { decimals: 2 })}</span>
                </div>
              )}
              {discountAmount > 0 && (
                <div className="flex justify-between text-destructive">
                  <span>Desconto ({discountPercent}%):</span>
                  <span>-{formatBRL(discountAmount, { decimals: 2 })}</span>
                </div>
              )}
              <Separator className="my-2" />
            </>
          )}
          <div className="flex justify-between font-bold text-base">
            <span>Total:</span>
            <span className="text-primary">
              {formatBRL(Number(quote.total_value), { decimals: 2 })}
            </span>
          </div>
          {avaliarAlcadaDoDesconto && (
            <AvaliacaoDaAlcadaDoDesconto
              quoteId={quote.id}
              percentual={percentualParaAlcada}
              ativo={open}
            />
          )}
        </Card>

        <ExcecaoDePedidoMinimo
          quote={quote}
          pedindo={pedindoAutorizacao}
          onPedindoChange={setPedindoAutorizacao}
        />

        {quote.status === 'draft' && <CadenciaDoOrcamento key={quote.id} quote={quote} />}

        {/* Notes */}
        {quote.notes && (
          <div className="text-sm">
            <p className="font-semibold mb-1">Observações</p>
            <p className="text-muted-foreground">{quote.notes}</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
