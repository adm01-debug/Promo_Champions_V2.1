import { Helmet } from 'react-helmet-async';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, RefreshCw, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { PageTransition } from '@/components/transitions/PageTransition';

interface SecretStatus {
  name: string;
  usado_por: string;
  presente: boolean;
  tamanho: number | null;
}

interface SecretsHealthResponse {
  ok: boolean;
  checado_em: string;
  secrets: SecretStatus[];
  faltando: string[];
}

/**
 * Diagnóstico dos secrets de IA/integrações (F1113).
 *
 * Responde "a feature de IA parou porque o provedor caiu ou porque a chave
 * sumiu do cofre?" sem nunca exibir o valor da chave — a edge function
 * `secrets-health` devolve só presença e tamanho, e exige admin.
 */
export default function AdminSaudeSecrets() {
  const { data, isLoading, isError, error, refetch, isFetching } =
    useQuery<SecretsHealthResponse>({
      queryKey: ['secrets-health'],
      queryFn: async () => {
        const { data, error } = await supabase.functions.invoke('secrets-health', {
          method: 'GET',
        });
        if (error) throw error;
        return data as SecretsHealthResponse;
      },
      staleTime: 60_000,
      refetchOnWindowFocus: false,
    });

  return (
    <PageTransition>
      <Helmet>
        <title>Saúde dos secrets · Promo Champions</title>
      </Helmet>
      <div className="container mx-auto space-y-6 py-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">Saúde dos secrets</h1>
            <p className="text-sm text-muted-foreground">
              Presença das chaves de IA e integrações. O valor nunca é exposto.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw className={isFetching ? 'mr-2 h-4 w-4 animate-spin' : 'mr-2 h-4 w-4'} />
            Verificar agora
          </Button>
        </header>

        {isLoading && (
          <Card>
            <CardContent className="py-8 text-sm text-muted-foreground">
              Consultando o cofre…
            </CardContent>
          </Card>
        )}

        {isError && (
          <Card className="border-destructive/50">
            <CardContent className="flex items-start gap-3 py-6 text-sm">
              <AlertTriangle className="mt-0.5 h-4 w-4 text-destructive" />
              <div>
                <p className="font-medium">Não foi possível consultar.</p>
                <p className="text-muted-foreground">
                  {error instanceof Error ? error.message : 'Erro desconhecido'}
                </p>
                <p className="text-muted-foreground">
                  A rota exige perfil administrador e a function precisa estar publicada.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {data && (
          <>
            <Card className={data.ok ? 'border-emerald-500/40' : 'border-amber-500/40'}>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  {data.ok ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                  )}
                  {data.ok
                    ? 'Todas as chaves configuradas'
                    : `${data.faltando.length} chave(s) ausente(s)`}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                Verificado em {new Date(data.checado_em).toLocaleString('pt-BR')}
                {!data.ok && (
                  <span className="ml-2">
                    Ausentes: {data.faltando.join(', ')}
                  </span>
                )}
              </CardContent>
            </Card>

            <div className="grid gap-3 md:grid-cols-2">
              {data.secrets.map((s) => (
                <Card key={s.name}>
                  <CardContent className="flex items-start justify-between gap-3 py-4">
                    <div className="min-w-0">
                      <p className="truncate font-mono text-sm">{s.name}</p>
                      <p className="text-xs text-muted-foreground">{s.usado_por}</p>
                      {s.presente && s.tamanho !== null && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {s.tamanho} caracteres
                        </p>
                      )}
                    </div>
                    <Badge variant={s.presente ? 'secondary' : 'destructive'}>
                      {s.presente ? (
                        <>
                          <CheckCircle2 className="mr-1 h-3 w-3" /> presente
                        </>
                      ) : (
                        <>
                          <XCircle className="mr-1 h-3 w-3" /> ausente
                        </>
                      )}
                    </Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        )}
      </div>
    </PageTransition>
  );
}