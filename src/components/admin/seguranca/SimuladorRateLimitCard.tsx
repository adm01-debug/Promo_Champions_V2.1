import { useState, type FormEvent } from 'react';
import { Gauge } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  useAcoesRateLimit,
  useSimularRateLimit,
} from '@/hooks/security/useAdminSeguranca';

export function SimuladorRateLimitCard() {
  const acoes = useAcoesRateLimit();
  const simular = useSimularRateLimit();
  const [acao, setAcao] = useState('');
  const [identificador, setIdentificador] = useState('');
  const [erro, setErro] = useState<string | null>(null);

  function enviar(e: FormEvent) {
    e.preventDefault();
    if (!acao || !identificador.trim()) {
      setErro('Escolha a ação e informe o identificador (e-mail, IP ou id de usuário).');
      return;
    }
    setErro(null);
    simular.mutate({ acao, identificador: identificador.trim() });
  }

  const lista = acoes.data ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Gauge className="h-5 w-5 text-primary" />
          Simular rate limit
        </CardTitle>
        <CardDescription>
          Confere se um identificador seria barrado numa ação. A consulta só conta as
          requisições da janela; não registra nada nem bloqueia ninguém.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {acoes.error ? (
          <p role="alert" className="text-sm text-destructive">
            Falha ao ler as ações com rate limit. Tente recarregar a página.
          </p>
        ) : !acoes.isLoading && lista.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nenhuma ação com rate limit ativo. Sem regra ativa, toda requisição é
            permitida.
          </p>
        ) : (
          <form onSubmit={enviar} className="flex flex-wrap items-end gap-3">
            <div className="space-y-1">
              <Label htmlFor="rate-acao">Ação</Label>
              <Select value={acao} onValueChange={setAcao}>
                <SelectTrigger id="rate-acao" className="w-56">
                  <SelectValue placeholder="Escolha a ação" />
                </SelectTrigger>
                <SelectContent>
                  {lista.map(a => (
                    <SelectItem key={a.action} value={a.action}>
                      {a.action} ({a.max_requests}/{a.window_seconds}s)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="rate-identificador">Identificador</Label>
              <Input
                id="rate-identificador"
                className="w-64"
                value={identificador}
                onChange={e => setIdentificador(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={simular.isPending || acoes.isLoading}>
              Simular
            </Button>
          </form>
        )}
        {erro && (
          <p role="alert" className="text-sm text-destructive">
            {erro}
          </p>
        )}
        {simular.data && (
          <div
            className="flex flex-wrap items-center gap-3 text-sm"
            data-testid="resultado-rate"
          >
            <Badge variant={simular.data.allowed ? 'success' : 'destructive'}>
              {simular.data.allowed ? 'Permitido' : 'Barrado'}
            </Badge>
            <span>Restantes na janela: {simular.data.remaining}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
