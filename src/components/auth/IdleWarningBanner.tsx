import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { AlertTriangle } from 'lucide-react';

/** Aviso fixo exibido no último minuto antes do logout por inatividade. */
export function IdleWarningBanner() {
  const { idleWarning, stayActive, signOut } = useAuth();
  if (!idleWarning) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed bottom-4 left-1/2 z-[70] w-[min(92vw,26rem)] -translate-x-1/2 rounded-lg border border-destructive/40 bg-background p-4 shadow-lg"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle
          className="mt-0.5 h-5 w-5 shrink-0 text-destructive"
          aria-hidden="true"
        />
        <div className="flex-1 space-y-2">
          <p className="text-sm font-medium">Sua sessão vai expirar</p>
          <p className="text-sm text-muted-foreground">
            Sem atividade há quase 30 minutos. Em instantes você será desconectado por
            segurança.
          </p>
          <div className="flex gap-2">
            <Button size="sm" onClick={stayActive}>
              Continuar conectado
            </Button>
            <Button size="sm" variant="outline" onClick={() => void signOut()}>
              Sair agora
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
