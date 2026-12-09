import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { History, ShieldOff } from 'lucide-react';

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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { useDesativarLegacy2FA, useLegacy2FA } from '@/hooks/security/useLegacy2FA';

function dataCurta(valor: string | null): string {
  if (!valor) return '—';
  const d = new Date(valor);
  return Number.isNaN(d.getTime()) ? '—' : format(d, 'dd/MM/yyyy', { locale: ptBR });
}

/**
 * Estado do 2FA caseiro antigo (`user_2fa`). O login usa o MFA nativo; aqui o
 * usuário só vê o que sobrou do sistema antigo e pode desligá-lo. Nunca exibe
 * segredo nem código de recuperação.
 */
export function Legacy2FACard() {
  const { user } = useAuth();
  const userId = user?.id;
  const { data, isLoading, error } = useLegacy2FA(userId);
  const desativar = useDesativarLegacy2FA(userId);

  if (isLoading)
    return <Skeleton className="h-32 w-full" aria-label="Carregando 2FA antigo" />;

  // Quem nunca usou o 2FA antigo não precisa ver nada.
  if (!error && !data?.existe) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <History className="h-5 w-5 text-muted-foreground" />
          2FA antigo (descontinuado)
        </CardTitle>
        <CardDescription>
          O sistema agora usa o autenticador acima (MFA nativo). Este era o segundo fator
          da versão anterior e não é mais exigido no login.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            Não foi possível ler o estado do 2FA antigo. Tente recarregar a página.
          </p>
        ) : (
          data && (
            <>
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted-foreground">Situação</dt>
                  <dd>
                    <Badge variant={data.ativo ? 'warning' : 'secondary'}>
                      {data.ativo ? 'Ainda ativo' : 'Desativado'}
                    </Badge>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Configurado em</dt>
                  <dd>{dataCurta(data.criadoEm)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">
                    Códigos de recuperação antigos ainda válidos
                  </dt>
                  <dd>{data.codigosDisponiveis}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">
                    Falhas de 2FA nos últimos 15 minutos
                  </dt>
                  <dd>{data.falhasRecentes ?? '—'}</dd>
                </div>
              </dl>

              <p className="text-xs text-muted-foreground">
                Para migrar: configure o autenticador na seção acima e depois desative o
                2FA antigo. O segredo e os códigos antigos nunca são exibidos.
              </p>

              {(data.ativo || data.codigosDisponiveis > 0) && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" size="sm" disabled={desativar.isPending}>
                      <ShieldOff className="mr-2 h-4 w-4" />
                      Desativar 2FA antigo
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Desativar o 2FA antigo?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Os códigos de recuperação antigos deixam de valer. Isso não afeta
                        o seu login nem o autenticador atual.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction onClick={() => desativar.mutate()}>
                        Desativar
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </>
          )
        )}
      </CardContent>
    </Card>
  );
}
