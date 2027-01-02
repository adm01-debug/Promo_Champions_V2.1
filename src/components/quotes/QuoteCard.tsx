import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Send, Clock, Trash2, Link2, Eye } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { QUOTE_STATUSES, type Quote } from '@/hooks/useQuotes';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useSituacaoDoPedidoMinimo } from '@/hooks/comercial/useSituacaoDoPedidoMinimo';
import { chaveDaExcecaoDoPedido } from '@/hooks/comercial/usePedirExcecaoComercial';
import { ESPERANDO_AUTORIZACAO } from '@/lib/quotes/regrasDoOrcamento';
import { toast } from 'sonner';
import { differenceInCalendarDays } from 'date-fns';
import { dataDaValidade } from '@/lib/quotes/regrasDoOrcamento';
import { EnrollQuoteCadenceDialog } from '@/components/cadences/quote/EnrollQuoteCadenceDialog';
import { RejeitarOrcamentoDialog } from './RejeitarOrcamentoDialog';
import { RegistrarAprovacaoDialog } from './RegistrarAprovacaoDialog';
import { RegistrarMudancaDialog } from './RegistrarMudancaDialog';
import type { MudancaPedida } from '@/hooks/quotes/useMudancasPedidas';
import { ValorEmEspera } from './ValorEmEspera';

import { formatBRL } from '@/lib/money';
interface QuoteCardProps {
  quote: Quote;
  onView: (quote: Quote) => void;
  onUpdateStatus: (params: {
    id: string;
    status: string;
    version?: number;
    rejection_reason?: string;
  }) => void;
  onDelete: (id: string) => void;
  /** Mudança que o cliente pediu e ainda não voltou para ele. */
  mudanca?: MudancaPedida | null;
}

const getStatusConfig = (status: string) =>
  QUOTE_STATUSES.find(s => s.value === status) || QUOTE_STATUSES[0];

const getExpirationInfo = (validUntil: string | null, status: string) => {
  if (!validUntil || (status !== 'sent' && status !== 'draft')) return null;
  const days = differenceInCalendarDays(dataDaValidade(validUntil), new Date());
  if (days < 0) return { label: 'Expirado', color: 'text-destructive', urgent: true };
  if (days <= 3)
    return { label: `Expira em ${days}d`, color: 'text-status-warning', urgent: true };
  return { label: `Válido por ${days}d`, color: 'text-muted-foreground', urgent: false };
};

export const QuoteCard = React.memo(function QuoteCard({
  quote,
  onView,
  onUpdateStatus,
  onDelete,
  mudanca,
}: QuoteCardProps) {
  const queryClient = useQueryClient();
  const [sending, setSending] = useState(false);
  const situacaoNoMinimo = useSituacaoDoPedidoMinimo();
  const statusConfig = getStatusConfig(quote.status);

  const handleSend = async () => {
    setSending(true);
    try {
      const situacao = await situacaoNoMinimo(quote);
      if (situacao === 'esperando') {
        toast.info(ESPERANDO_AUTORIZACAO);
        return;
      }
      if (situacao === 'pedir') {
        toast.info('Abaixo do pedido mínimo: peça a autorização antes de enviar.');
        onView(quote);
        return;
      }
      const { data, error } = await supabase.functions.invoke('send-quote-to-client', {
        body: { quote_id: quote.id, channels: ['email'] },
      });
      if (error) throw error;
      const res = data as {
        success?: boolean;
        /** Recusa pela regra do orçamento (pedido mínimo), antes de tentar os canais. */
        motivo?: string;
        channels?: Record<string, { ok?: boolean; error?: string; skipped?: string }>;
        // A function não aborta o envio quando não consegue anexar o PDF, porque a
        // mensagem ainda tem valor — mas então o vendedor PRECISA saber, senão o
        // toast verde esconde que o cliente recebeu proposta sem PDF.
        pdf_attached?: boolean;
        pdf_error?: string | null;
      } | null;
      if (!res?.success) {
        // Função responde 200 mesmo sem enviar — detalha por canal.
        const detail = Object.entries(res?.channels ?? {})
          .map(([ch, r]) => `${ch}: ${r?.error ?? r?.skipped ?? 'falhou'}`)
          .join(' · ');
        toast.error(
          `Orçamento não enviado — ${res?.motivo || detail || 'sem canal de contato'}`
        );
        // Barrado pelo mínimo: o banco já abriu a solicitação.
        if (res?.motivo?.startsWith('abaixo do pedido mínimo')) {
          toast.info(ESPERANDO_AUTORIZACAO);
          queryClient.invalidateQueries({
            queryKey: chaveDaExcecaoDoPedido('pedido_minimo', quote.id),
          });
        }
        return;
      }
      const sent = Object.entries(res?.channels ?? {})
        .filter(([, r]) => r?.ok)
        .map(([ch]) => ch);
      const destino = sent.length ? ` via ${sent.join(' + ')}` : '';
      if (res?.pdf_attached === false) {
        toast.warning(
          `Orçamento enviado${destino}, mas SEM o PDF anexado. Gere o PDF novamente ou envie o arquivo manualmente.`
        );
      } else {
        toast.success(`Orçamento enviado ao cliente${destino}.`);
      }
      queryClient.invalidateQueries({ queryKey: ['quotes'] });
      queryClient.invalidateQueries({ queryKey: ['quotes-summary'] });
    } catch (e) {
      toast.error(
        `Falha ao enviar orçamento: ${e instanceof Error ? e.message : 'erro'}`
      );
    } finally {
      setSending(false);
    }
  };
  const expiration = getExpirationInfo(quote.valid_until, quote.status);

  return (
    <Card className="p-4 hover:bg-muted/20 transition-colors">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-semibold truncate">{quote.title}</h3>
            <Badge className={cn('text-xs', statusConfig.color)} variant="outline">
              {statusConfig.label}
            </Badge>
            {expiration?.urgent && (
              <span
                className={cn(
                  'text-xs font-medium flex items-center gap-1',
                  expiration.color
                )}
              >
                <Clock className="h-3 w-3" />
                {expiration.label}
              </span>
            )}
          </div>
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span>{quote.client_name}</span>
            <span className="font-semibold text-foreground">
              {formatBRL(Number(quote.total_value), { decimals: 2 })}
            </span>
            {quote.external_reference && (
              <span className="flex items-center gap-1 text-xs">
                <Link2 className="h-3 w-3" />
                {quote.external_reference}
              </span>
            )}
            {quote.valid_until && (
              <span className="text-xs">
                Validade: {format(dataDaValidade(quote.valid_until), 'dd/MM/yyyy')}
              </span>
            )}
          </div>
          {mudanca ? (
            <p
              className="text-xs font-medium text-status-warning mt-1 line-clamp-1"
              title={mudanca.texto}
            >
              Cliente pediu mudança em {format(new Date(mudanca.registrado_em), 'dd/MM')}:{' '}
              {mudanca.texto}
            </p>
          ) : (
            quote.description && (
              <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
                {quote.description}
              </p>
            )
          )}
          {quote.aprovacao_em_espera && (
            <ValorEmEspera espera={quote.aprovacao_em_espera} />
          )}
          <p className="text-xs text-muted-foreground/60 mt-1">
            Criado em{' '}
            {format(new Date(quote.created_at), 'dd MMM yyyy', { locale: ptBR })}
            {quote.salespeople?.name && ` por ${quote.salespeople.name}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-1">
          <Button
            size="sm"
            variant="outline"
            className="gap-1 text-xs"
            onClick={() => onView(quote)}
          >
            <Eye className="h-3 w-3" />
            Detalhes
          </Button>
          {quote.status === 'sent' && (
            <>
              {/* O envio nasce no Gifts, com canal e cadência escolhidos lá; o Champions só
                  registra e, aqui, reenvia o que já foi registrado (decisão do dono, 14/12). */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1 text-xs"
                    disabled={sending}
                  >
                    <Send className="h-3 w-3" />
                    {sending ? 'Reenviando…' : 'Reenviar'}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => void handleSend()}>
                    Por e-mail, com o PDF anexado
                  </DropdownMenuItem>
                  {/* Quem manda WhatsApp ao cliente é o Zapp, nunca o Champions direto. */}
                  <DropdownMenuItem disabled>
                    Por WhatsApp: disponível quando o Zapp estiver ligado
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <EnrollQuoteCadenceDialog
                quoteId={quote.id}
                clientName={quote.client_name}
              />
              {/* RN-24: aprovação só com prova por e-mail corporativo do cliente.
                  O antigo "Aprovar" (onUpdateStatus status 'approved') agora é
                  recusado pela guarda do banco sem prova; o fluxo passa pelo
                  diálogo, que chama register_quote_client_approval. */}
              {!quote.aprovacao_em_espera && (
                <RegistrarAprovacaoDialog quoteId={quote.id} titulo={quote.title} />
              )}
              <RegistrarMudancaDialog quoteId={quote.id} titulo={quote.title} />
              <RejeitarOrcamentoDialog
                titulo={quote.title}
                onRejeitar={motivo =>
                  onUpdateStatus({
                    id: quote.id,
                    status: 'rejected',
                    version: quote.version,
                    rejection_reason: motivo,
                  })
                }
              />
            </>
          )}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                aria-label="Excluir orçamento"
                size="sm"
                variant="ghost"
                className="text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Excluir orçamento?</AlertDialogTitle>
                <AlertDialogDescription>
                  Esta ação não pode ser desfeita. O orçamento "{quote.title}" será
                  removido permanentemente.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={() => onDelete(quote.id)}>
                  Excluir
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </Card>
  );
});
