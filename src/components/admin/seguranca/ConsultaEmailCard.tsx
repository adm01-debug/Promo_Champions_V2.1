import { useState, type FormEvent } from 'react';
import { Mail } from 'lucide-react';

import { EstadoConsulta } from '@/components/security/EstadoConsulta';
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
  useConsultaEmail,
  type ParametrosConsultaEmail,
} from '@/hooks/security/useAdminSeguranca';
import { POLITICA_LOGIN_PADRAO, avaliarTentativas } from '@/lib/security/lockoutPolicy';
import { normalizarEmail } from '@/lib/security/securityEvent';

export function ConsultaEmailCard() {
  const [email, setEmail] = useState('');
  const [ip, setIp] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [parametros, setParametros] = useState<ParametrosConsultaEmail | null>(null);
  const { data, isLoading, error } = useConsultaEmail(parametros);

  function consultar(e: FormEvent) {
    e.preventDefault();
    const normalizado = normalizarEmail(email);
    if (!normalizado) {
      setErro('Informe um e-mail válido.');
      return;
    }
    setErro(null);
    setParametros({
      email: normalizado,
      ip: ip.trim() || undefined,
      janelaMinutos: POLITICA_LOGIN_PADRAO.janelaMinutos,
    });
  }

  const avaliacao = data ? avaliarTentativas(data.falhasPorEmail) : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mail className="h-5 w-5 text-primary" />
          Consultar um e-mail
        </CardTitle>
        <CardDescription>
          Falhas de login e pedidos de redefinição de senha de um e-mail específico
          (janela de {POLITICA_LOGIN_PADRAO.janelaMinutos} minutos para login, 24 horas
          para redefinição).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={consultar} className="flex flex-wrap items-end gap-3" noValidate>
          <div className="space-y-1">
            <Label htmlFor="consulta-email">E-mail</Label>
            <Input
              id="consulta-email"
              type="email"
              className="w-72"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="consulta-ip">IP de origem (opcional)</Label>
            <Input
              id="consulta-ip"
              className="w-48"
              value={ip}
              onChange={e => setIp(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={isLoading}>
            Consultar
          </Button>
        </form>
        {erro && (
          <p role="alert" className="text-sm text-destructive">
            {erro}
          </p>
        )}

        {parametros && (
          <EstadoConsulta
            isLoading={isLoading}
            error={error}
            vazio={false}
            textoVazio=""
            textoErro="Falha ao consultar o e-mail. Tente novamente."
          >
            {data && avaliacao && (
              <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <dt className="text-xs text-muted-foreground">Falhas por e-mail</dt>
                  <dd className="flex items-center gap-2">
                    {data.falhasPorEmail}
                    {avaliacao.bloqueado && (
                      <Badge variant="destructive">Acima do limiar</Badge>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">
                    Falhas por e-mail ou IP
                  </dt>
                  <dd>{data.falhasPorEmailOuIp}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Redefinições em 24h</dt>
                  <dd>{data.resets24h}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Redefinição pendente</dt>
                  <dd>
                    <Badge variant={data.resetPendente ? 'warning' : 'secondary'}>
                      {data.resetPendente ? 'Sim' : 'Não'}
                    </Badge>
                  </dd>
                </div>
              </dl>
            )}
          </EstadoConsulta>
        )}
      </CardContent>
    </Card>
  );
}
