import { useMemo } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Activity, KeyRound, MonitorCheck, MonitorX } from 'lucide-react';

import { EstadoConsulta } from '@/components/security/EstadoConsulta';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import {
  useEsteDispositivo,
  useMeuHistoricoDeSenha,
  useMeusAcessosADados,
  useMinhasSessoes,
  useMinhasTentativasMfa,
} from '@/hooks/security/useMinhaAtividadeSeguranca';
import { knownDeviceService } from '@/services/knownDeviceService';
import { useQuery } from '@tanstack/react-query';

function dataHora(valor: string | null): string {
  if (!valor) return '—';
  const d = new Date(valor);
  return Number.isNaN(d.getTime())
    ? '—'
    : format(d, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
}

/** Resumo curto do user agent ("Chrome em Windows"), sem despejar a string inteira. */
function resumirUserAgent(ua: string | null): string {
  if (!ua) return '—';
  const navegador = /Edg\//.test(ua)
    ? 'Edge'
    : /OPR\//.test(ua)
      ? 'Opera'
      : /Chrome\//.test(ua)
        ? 'Chrome'
        : /Firefox\//.test(ua)
          ? 'Firefox'
          : /Safari\//.test(ua)
            ? 'Safari'
            : 'Navegador';
  const so = /Windows/.test(ua)
    ? 'Windows'
    : /Android/.test(ua)
      ? 'Android'
      : /iPhone|iPad|iOS/.test(ua)
        ? 'iOS'
        : /Mac OS X|Macintosh/.test(ua)
          ? 'macOS'
          : /Linux/.test(ua)
            ? 'Linux'
            : 'sistema desconhecido';
  return `${navegador} em ${so}`;
}

const METODOS_MFA: Record<string, string> = {
  totp: 'App autenticador',
  sms: 'SMS',
  backup: 'Código de recuperação',
  webauthn: 'Passkey',
};

function CartaoDispositivo({ userId }: { userId: string | undefined }) {
  const dispositivos = useQuery({
    queryKey: ['minha-atividade', 'dispositivos-ips', userId],
    enabled: Boolean(userId),
    queryFn: () => knownDeviceService.listForUser(userId as string),
  });
  const ips = useMemo(
    () =>
      (dispositivos.data ?? [])
        .map(d => d.ip_address)
        .filter((ip): ip is string => Boolean(ip)),
    [dispositivos.data]
  );
  const status = useEsteDispositivo(userId, ips);

  if (dispositivos.isLoading || status.isLoading) {
    return <Skeleton className="h-14 w-full" aria-label="Verificando dispositivo" />;
  }
  if (dispositivos.error || status.error) {
    return (
      <p role="alert" className="text-sm text-destructive">
        Não foi possível verificar se este dispositivo é conhecido.
      </p>
    );
  }
  const conhecido = status.data?.reconhecido === true;
  const Icone = conhecido ? MonitorCheck : MonitorX;
  return (
    <div className="flex items-start gap-3 rounded-lg border p-3">
      <Icone
        className={`mt-0.5 h-5 w-5 ${conhecido ? 'text-success' : 'text-warning'}`}
      />
      <div className="space-y-0.5 text-sm">
        <p className="font-medium">
          {conhecido
            ? 'Este dispositivo é conhecido'
            : 'Este dispositivo não está na sua lista'}
        </p>
        <p className="text-xs text-muted-foreground">
          {conhecido
            ? 'Já foi usado antes para acessar a sua conta.'
            : 'Se você não reconhece o acesso, troque a senha e revise os dispositivos acima.'}
        </p>
      </div>
    </div>
  );
}

function CartaoSenha({ userId }: { userId: string | undefined }) {
  const { data, isLoading, error } = useMeuHistoricoDeSenha(userId);
  if (isLoading)
    return <Skeleton className="h-14 w-full" aria-label="Carregando senha" />;
  if (error) {
    return (
      <p role="alert" className="text-sm text-destructive">
        Não foi possível carregar o histórico de trocas de senha.
      </p>
    );
  }
  return (
    <div className="flex items-start gap-3 rounded-lg border p-3">
      <KeyRound className="mt-0.5 h-5 w-5 text-muted-foreground" />
      <div className="space-y-0.5 text-sm">
        <p className="font-medium">
          {data && data.total > 0
            ? `${data.total} troca${data.total === 1 ? '' : 's'} de senha registrada${data.total === 1 ? '' : 's'}`
            : 'Nenhuma troca de senha registrada'}
        </p>
        <p className="text-xs text-muted-foreground">
          {data?.ultima
            ? `Última em ${dataHora(data.ultima)}. A senha em si nunca é exibida.`
            : 'A senha em si nunca é exibida.'}
        </p>
      </div>
    </div>
  );
}

export function MinhaAtividadeSeguranca() {
  const { user } = useAuth();
  const userId = user?.id;
  const sessoes = useMinhasSessoes(userId);
  const acessos = useMeusAcessosADados(userId);
  const mfa = useMinhasTentativasMfa(userId);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-primary" />
          Minha atividade de segurança
        </CardTitle>
        <CardDescription>
          O que o sistema registrou sobre o uso da sua conta. Só você vê estes dados.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-3 md:grid-cols-2">
          <CartaoDispositivo userId={userId} />
          <CartaoSenha userId={userId} />
        </div>

        <Tabs defaultValue="sessoes">
          <TabsList>
            <TabsTrigger value="sessoes">Sessões</TabsTrigger>
            <TabsTrigger value="acessos">Acessos a dados</TabsTrigger>
            <TabsTrigger value="mfa">Verificações de 2º fator</TabsTrigger>
          </TabsList>

          <TabsContent value="sessoes" className="mt-4">
            <EstadoConsulta
              isLoading={sessoes.isLoading}
              error={sessoes.error}
              vazio={(sessoes.data ?? []).length === 0}
              textoVazio="Nenhuma atividade de sessão registrada para a sua conta."
              textoErro="Falha ao ler a atividade de sessão. Tente recarregar a página."
            >
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Quando</TableHead>
                    <TableHead>Ação</TableHead>
                    <TableHead>Dispositivo</TableHead>
                    <TableHead>IP</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(sessoes.data ?? []).map(s => (
                    <TableRow key={s.id}>
                      <TableCell>{dataHora(s.created_at)}</TableCell>
                      <TableCell>{s.action}</TableCell>
                      <TableCell>{resumirUserAgent(s.user_agent)}</TableCell>
                      <TableCell>{s.ip_address ?? '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </EstadoConsulta>
          </TabsContent>

          <TabsContent value="acessos" className="mt-4">
            <EstadoConsulta
              isLoading={acessos.isLoading}
              error={acessos.error}
              vazio={(acessos.data ?? []).length === 0}
              textoVazio="Nenhum acesso a dados sensíveis registrado para a sua conta."
              textoErro="Falha ao ler os acessos a dados. Tente recarregar a página."
            >
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Quando</TableHead>
                    <TableHead>Tabela</TableHead>
                    <TableHead>Ação</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(acessos.data ?? []).map(a => (
                    <TableRow key={a.id}>
                      <TableCell>{dataHora(a.created_at)}</TableCell>
                      <TableCell>{a.table_name}</TableCell>
                      <TableCell>{a.action}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </EstadoConsulta>
          </TabsContent>

          <TabsContent value="mfa" className="mt-4">
            <EstadoConsulta
              isLoading={mfa.isLoading}
              error={mfa.error}
              vazio={(mfa.data ?? []).length === 0}
              textoVazio="Nenhuma verificação de segundo fator registrada para a sua conta."
              textoErro="Falha ao ler as verificações de 2º fator. Tente recarregar a página."
            >
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Quando</TableHead>
                    <TableHead>Método</TableHead>
                    <TableHead>Resultado</TableHead>
                    <TableHead>IP</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(mfa.data ?? []).map(t => (
                    <TableRow key={t.id}>
                      <TableCell>{dataHora(t.created_at)}</TableCell>
                      <TableCell>{METODOS_MFA[t.method] ?? t.method}</TableCell>
                      <TableCell>
                        <Badge variant={t.success ? 'success' : 'destructive'}>
                          {t.success ? 'Aprovada' : 'Recusada'}
                        </Badge>
                      </TableCell>
                      <TableCell>{t.ip_address ?? '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </EstadoConsulta>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
