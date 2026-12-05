import { useMemo } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { AlertTriangle, CheckCircle, Clock, Loader2, Radio } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  proximoPasso,
  resumirFila,
  useWebhookOutbox,
  type EventoDaFila,
} from '@/hooks/useWebhookOutbox';

/**
 * Fila de eventos de saída: o que ainda vai ser entregue, o que já saiu e o
 * que morreu depois de 5 tentativas.
 *
 * Antes da migration 20261202130000 esta aba não teria o que mostrar: os nove
 * eventos de negócio da tela não tinham produtor nenhum, e só o "test.ping"
 * do botão de teste era entregue. Sem a visão do que morreu, uma URL que
 * passou a recusar os eventos ficaria falhando em silêncio.
 */

const ICONE: Record<EventoDaFila['status'], typeof CheckCircle> = {
  delivered: CheckCircle,
  dead: AlertTriangle,
  processing: Loader2,
  pending: Clock,
};

const COR: Record<EventoDaFila['status'], string> = {
  delivered: 'text-status-success',
  dead: 'text-destructive',
  processing: 'text-primary',
  pending: 'text-muted-foreground',
};

export const FilaDeEventos = () => {
  const { data: eventos, isLoading, isError, error } = useWebhookOutbox();
  const resumo = useMemo(() => resumirFila(eventos ?? []), [eventos]);

  if (isLoading) {
    return (
      <Card className="p-8 text-center glass border-border/40">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground mx-auto" />
        <p className="text-sm text-muted-foreground mt-2">Carregando a fila…</p>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card className="p-8 text-center glass border-border/40">
        <AlertTriangle className="h-10 w-10 text-destructive/70 mx-auto mb-3" />
        <p className="font-display font-semibold">Não foi possível ler a fila</p>
        <p className="text-sm text-muted-foreground">
          {error instanceof Error ? error.message : 'Tente novamente em instantes.'}
        </p>
      </Card>
    );
  }

  if (!eventos?.length) {
    return (
      <Card className="p-8 text-center glass border-border/40">
        <Radio className="h-12 w-12 text-muted-foreground/50 mx-auto mb-3" />
        <p className="font-display font-semibold">Fila vazia</p>
        <p className="text-sm text-muted-foreground">
          Nenhum evento de negócio foi enfileirado ainda. A fila só recebe eventos que
          algum webhook ativo esteja assinando — e a entrega roda a cada 5 minutos.
        </p>
      </Card>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <Card className="glass border-border/40 p-3">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
            Na fila
          </p>
          <p className="text-xl font-bold">{resumo.pending}</p>
        </Card>
        <Card className="glass border-border/40 p-3">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
            Entregando
          </p>
          <p className="text-xl font-bold">{resumo.processing}</p>
        </Card>
        <Card className="glass border-border/40 p-3">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
            Entregues
          </p>
          <p className="text-xl font-bold text-status-success">{resumo.delivered}</p>
        </Card>
        <Card className="glass border-border/40 p-3">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
            Desistiu
          </p>
          <p className="text-xl font-bold text-destructive">{resumo.dead}</p>
        </Card>
      </div>

      {eventos.map(e => {
        const Icone = ICONE[e.status];
        return (
          <Card key={e.id} className="glass border-border/40">
            <CardContent className="p-3 flex items-center gap-3">
              <Icone
                className={`h-5 w-5 shrink-0 ${COR[e.status]} ${
                  e.status === 'processing' ? 'animate-spin' : ''
                }`}
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <code className="text-xs bg-muted px-1.5 py-0.5 rounded">
                    {e.event}
                  </code>
                  <Badge variant="outline" className="text-[10px]">
                    {proximoPasso(e)}
                  </Badge>
                  {e.attempts > 1 && e.status !== 'dead' && (
                    <span className="text-[10px] text-muted-foreground">
                      {e.attempts} tentativa(s)
                    </span>
                  )}
                </div>
                {e.last_error && (
                  <p className="text-xs text-destructive mt-1 truncate">{e.last_error}</p>
                )}
              </div>
              <span className="text-[10px] text-muted-foreground shrink-0">
                {formatDistanceToNow(new Date(e.created_at), {
                  addSuffix: true,
                  locale: ptBR,
                })}
              </span>
            </CardContent>
          </Card>
        );
      })}
    </>
  );
};
