import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { AlertTriangle, Loader2, MessageSquareDashed } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useWhatsAppConversations } from '@/hooks/useWhatsAppConversations';

interface WhatsAppConversationTimelineProps {
  saleId: string;
  /** Só consulta quando o diálogo está aberto. */
  enabled?: boolean;
}

function formatarEnvio(sentAt: string | null): string {
  if (!sentAt) return 'sem data';
  const data = new Date(sentAt);
  if (Number.isNaN(data.getTime())) return 'sem data';
  return format(data, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
}

export function WhatsAppConversationTimeline({
  saleId,
  enabled = true,
}: WhatsAppConversationTimelineProps) {
  const { data, isLoading, isError, error, refetch, isRefetching } =
    useWhatsAppConversations(saleId, { enabled });

  return (
    <div className="space-y-2">
      <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 block">
        Histórico da conversa
      </span>

      {isLoading && (
        <div className="flex items-center gap-2 p-4 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Carregando histórico...
        </div>
      )}

      {isError && (
        <div className="p-4 rounded-2xl bg-destructive/5 border border-destructive/20 space-y-2">
          <p className="flex items-center gap-2 text-xs text-destructive">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            Não foi possível carregar o histórico
            {error instanceof Error && error.message ? `: ${error.message}` : '.'}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isRefetching}
            className="h-7 text-[10px] font-black uppercase tracking-widest"
          >
            Tentar de novo
          </Button>
        </div>
      )}

      {!isLoading && !isError && data?.length === 0 && (
        <p className="flex items-center gap-2 p-4 rounded-2xl bg-muted/30 text-xs text-muted-foreground">
          <MessageSquareDashed className="h-4 w-4 shrink-0" />
          Nenhuma mensagem registrada nesta venda.
        </p>
      )}

      {!isError && data && data.length > 0 && (
        <ScrollArea className="max-h-56 pr-3">
          <ul className="space-y-2">
            {data.map(message => (
              <li
                key={message.id}
                className={
                  message.direction === 'inbound'
                    ? 'p-3 rounded-2xl bg-muted/40 border border-border/40'
                    : 'p-3 rounded-2xl bg-emerald-500/5 border border-emerald-500/10'
                }
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/70">
                    {message.direction === 'inbound' ? 'Cliente' : 'Enviada'}
                  </span>
                  <span className="text-[10px] text-muted-foreground/60">
                    {formatarEnvio(message.sentAt)}
                  </span>
                </div>
                <p className="text-xs whitespace-pre-wrap break-words">
                  {message.body || 'Mensagem sem conteúdo registrado.'}
                </p>
              </li>
            ))}
          </ul>
        </ScrollArea>
      )}
    </div>
  );
}
