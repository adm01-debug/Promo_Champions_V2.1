import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useSequenceEnrollments } from '@/hooks/sequences/useSequenceEnrollments';
import { statusBadgeVariant, STATUS_LABEL } from './sequenceHelpers';
import { formatOptimizedFor } from './sendTimeHelpers';
import { Clock } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { EngagementBadgeForContact } from './EngagementBadgeForContact';
import { BestSendWindowCard } from './BestSendWindowCard';
import { AutoPausedBadge } from './AutoPausedBadge';
import { ResumeEnrollmentButton } from './ResumeEnrollmentButton';
import { OutboundMessageLog } from '@/components/multichannel/OutboundMessageLog';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  sequenceId: string | null;
}

export function SequenceEnrollmentsDrawer({ open, onOpenChange, sequenceId }: Props) {
  const { data, isLoading, isError, refetch } = useSequenceEnrollments(
    sequenceId ?? undefined
  );
  const falhou = isError && !data;

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[85vh]">
        <DrawerHeader>
          <DrawerTitle>
            Contatos inscritos{falhou ? '' : ` (${data?.length ?? 0})`}
          </DrawerTitle>
        </DrawerHeader>
        <ScrollArea className="px-4 pb-4 max-h-[70vh]">
          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map(i => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : falhou ? (
            <div role="alert" className="space-y-2 text-center py-8">
              <p className="text-sm text-destructive">
                Não foi possível carregar os inscritos.
              </p>
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                Tentar novamente
              </Button>
            </div>
          ) : (data?.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              Nenhum contato inscrito ainda
            </p>
          ) : (
            <div className="space-y-2">
              {data?.map(e => (
                <div
                  key={e.id}
                  className="border rounded-lg p-3 hover:bg-accent/5 transition-colors"
                >
                  <div className="flex items-center justify-between mb-2 gap-2">
                    <code className="text-xs font-mono text-muted-foreground truncate flex-1">
                      {e.contact_id}
                    </code>
                    <EngagementBadgeForContact
                      contactId={e.contact_id}
                      contactType={e.contact_type as 'lead' | 'client'}
                    />
                    <Badge variant={statusBadgeVariant(e.status)}>
                      {STATUS_LABEL[e.status] ?? e.status}
                    </Badge>
                  </div>
                  {/* Melhores janelas de envio DESTE contato. O dado ja era
                      agregado pela view contact_best_send_window e nao chegava
                      a nenhuma tela por contato. */}
                  <div className="mb-2">
                    <BestSendWindowCard
                      contactId={e.contact_id}
                      contactType={e.contact_type as 'lead' | 'client'}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span>Passo {e.current_step}</span>
                    <span>•</span>
                    <span>
                      Iniciado{' '}
                      {format(new Date(e.started_at), 'dd MMM HH:mm', { locale: ptBR })}
                    </span>
                    {e.next_action_at && (
                      <>
                        <span>•</span>
                        <span>
                          Próximo:{' '}
                          {format(new Date(e.next_action_at), 'dd MMM HH:mm', {
                            locale: ptBR,
                          })}
                        </span>
                      </>
                    )}
                    {e.optimized_for_at && (
                      <Badge variant="outline" className="gap-1 text-[10px] py-0 h-4">
                        <Clock className="h-2.5 w-2.5" />
                        Otimizado para {formatOptimizedFor(e.optimized_for_at)}
                      </Badge>
                    )}
                    <AutoPausedBadge
                      reason={e.auto_pause_reason}
                      pausedAt={e.auto_paused_at}
                    />
                  </div>
                  {e.auto_paused_at && (
                    <div className="mt-2 flex justify-end">
                      <ResumeEnrollmentButton
                        enrollmentId={e.id}
                        sequenceId={e.sequence_id}
                      />
                    </div>
                  )}
                  <div className="mt-2 pt-2 border-t border-border/50">
                    <OutboundMessageLog enrollmentId={e.id} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </DrawerContent>
    </Drawer>
  );
}
