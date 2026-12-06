import { useMemo, useState } from 'react';
import { AlertCircle, ShieldAlert } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  SEVERITIES,
  SEVERITY_LABELS,
  contarPorSeveridade,
  useSecurityEvents,
  type Severity,
} from '@/hooks/security/useSecurityEvents';

const SEVERITY_CLASSES: Record<Severity, string> = {
  critical: 'bg-destructive/15 text-destructive border-destructive/40',
  high: 'bg-status-warning/15 text-status-warning border-status-warning/40',
  medium: 'bg-primary/10 text-primary border-primary/30',
  low: 'bg-muted text-muted-foreground border-border',
};

const TODAS = 'todas';

export function SecurityEventsPanel() {
  const [severidade, setSeveridade] = useState<Severity | typeof TODAS>(TODAS);
  const [busca, setBusca] = useState('');
  const { data, isLoading, error } = useSecurityEvents(
    severidade === TODAS ? {} : { severity: severidade }
  );

  const eventos = useMemo(() => data ?? [], [data]);
  const contagem = useMemo(() => contarPorSeveridade(eventos), [eventos]);

  const filtrados = useMemo(() => {
    if (!busca.trim()) return eventos;
    const termo = busca.trim().toLowerCase();
    return eventos.filter(
      e =>
        e.event_type.toLowerCase().includes(termo) ||
        e.description.toLowerCase().includes(termo) ||
        (e.actor_name ?? '').toLowerCase().includes(termo)
    );
  }, [eventos, busca]);

  if (error) {
    return (
      <Card className="border-destructive/30">
        <CardContent className="p-6 text-center space-y-2">
          <AlertCircle className="h-10 w-10 mx-auto text-destructive" />
          <p className="text-sm text-muted-foreground">
            Erro ao carregar os eventos de segurança:{' '}
            {error instanceof Error ? error.message : 'falha desconhecida'}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="glass border-border/40">
      <CardHeader>
        <CardTitle className="text-section-title flex items-center gap-2">
          <ShieldAlert className="h-4 w-4" />
          Eventos de segurança
        </CardTitle>
        <CardDescription>
          Registrados pelo próprio banco: exclusão definitiva de dado, troca de papel de
          usuário e estouro de meta de disponibilidade.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col md:flex-row gap-3 md:items-center">
          <Select
            value={severidade}
            onValueChange={valor => setSeveridade(valor as Severity | typeof TODAS)}
          >
            <SelectTrigger className="w-48" aria-label="Severidade">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={TODAS}>Todas as severidades</SelectItem>
              {SEVERITIES.map(s => (
                <SelectItem key={s} value={s}>
                  {SEVERITY_LABELS[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            placeholder="Buscar por tipo, descrição ou pessoa..."
            aria-label="Buscar evento"
            value={busca}
            onChange={e => setBusca(e.target.value)}
            className="md:max-w-sm"
          />
          <div className="flex gap-2 flex-wrap">
            {SEVERITIES.map(s => (
              <Badge key={s} variant="outline" className={SEVERITY_CLASSES[s]}>
                {SEVERITY_LABELS[s]}: {contagem[s]}
              </Badge>
            ))}
          </div>
        </div>

        {isLoading ? (
          <Skeleton className="h-32 w-full" />
        ) : filtrados.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {eventos.length === 0
              ? 'Nenhum evento de segurança registrado.'
              : 'Nenhum evento corresponde ao filtro.'}
          </p>
        ) : (
          <div className="space-y-2">
            {filtrados.map(e => (
              <div
                key={e.id}
                className="rounded-md border border-border/40 p-3 space-y-1"
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge
                    variant="outline"
                    className={SEVERITY_CLASSES[e.severity as Severity] ?? ''}
                  >
                    {SEVERITY_LABELS[e.severity as Severity] ?? e.severity}
                  </Badge>
                  <span className="font-mono text-xs">{e.event_type}</span>
                  {e.created_at && (
                    <span className="text-xs text-muted-foreground">
                      {format(new Date(e.created_at), 'dd/MM/yyyy HH:mm', {
                        locale: ptBR,
                      })}
                    </span>
                  )}
                </div>
                <p className="text-sm">{e.description}</p>
                <div className="flex gap-3 flex-wrap text-xs text-muted-foreground">
                  <span>
                    {e.actor_name ?? (e.user_id ? 'Usuário sem cadastro' : 'Sistema')}
                  </span>
                  {e.ip_address && <span className="font-mono">{e.ip_address}</span>}
                </div>
                {e.metadata != null && (
                  <details>
                    <summary className="text-xs text-primary cursor-pointer hover:underline">
                      Ver detalhes
                    </summary>
                    <pre className="text-[10px] bg-muted/50 p-2 rounded mt-1 overflow-x-auto max-w-full">
                      {JSON.stringify(e.metadata, null, 2)}
                    </pre>
                  </details>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
