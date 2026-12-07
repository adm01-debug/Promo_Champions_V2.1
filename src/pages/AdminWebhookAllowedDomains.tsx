import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { toast } from 'sonner';
import { AlertTriangle, Globe, Plus, RefreshCw, Trash2 } from 'lucide-react';

import { PageTransition } from '@/components/transitions/PageTransition';
import { QueryErrorState } from '@/components/QueryErrorState';
import { DeleteConfirmDialog } from '@/components/shared/DeleteConfirmDialog';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

import {
  useAddWebhookAllowedDomain,
  useRemoveWebhookAllowedDomain,
  useWebhookAllowedDomains,
  validarPadraoDeDominio,
} from '@/hooks/win-loss/useWebhookAllowedDomains';

/**
 * Etapa 095 do docs/qa/04-PLANO.md — achado A-119.
 *
 * A allowlist de webhook de saída nasceu fail-CLOSED e sem tela: a tabela vazia
 * desligava todo envio e a única saída era SQL manual. Esta tela é a porta de
 * entrada que faltava.
 */
export default function AdminWebhookAllowedDomains() {
  const { data, isLoading, isError, error, refetch, isFetching } =
    useWebhookAllowedDomains();
  const adicionar = useAddWebhookAllowedDomain();
  const remover = useRemoveWebhookAllowedDomain();

  const [padrao, setPadrao] = useState('');
  const [descricao, setDescricao] = useState('');
  const [paraRemover, setParaRemover] = useState<{ id: string; pattern: string } | null>(
    null
  );

  const lista = data ?? [];
  const erroDeFormulario = padrao.trim() ? validarPadraoDeDominio(padrao) : null;

  const enviar = () => {
    const invalido = validarPadraoDeDominio(padrao);
    if (invalido) {
      toast.error(invalido);
      return;
    }
    adicionar.mutate(
      { pattern: padrao, description: descricao },
      {
        onSuccess: () => {
          toast.success('Domínio liberado para envio de webhook.');
          setPadrao('');
          setDescricao('');
        },
        onError: (e: Error) => toast.error(e.message),
      }
    );
  };

  const confirmarRemocao = () => {
    if (!paraRemover) return;
    remover.mutate(paraRemover.id, {
      onSuccess: () => {
        toast.success('Domínio removido. Envios para ele passam a ser bloqueados.');
        setParaRemover(null);
      },
      onError: (e: Error) => {
        toast.error(e.message);
        setParaRemover(null);
      },
    });
  };

  return (
    <PageTransition>
      <Helmet>
        <title>Domínios de Webhook | Promo Champions</title>
      </Helmet>

      <div className="container mx-auto p-6 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Domínios de Webhook</h1>
            <p className="text-muted-foreground text-sm">
              Endereços para onde o sistema pode enviar webhook. Fora desta lista, nada é
              enviado.
            </p>
          </div>
          <Button variant="outline" onClick={() => void refetch()} disabled={isFetching}>
            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        </div>

        {lista.length === 0 && !isLoading && !isError && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Nenhum domínio liberado</AlertTitle>
            <AlertDescription>
              A lista funciona como trava de segurança: enquanto estiver vazia, nenhum
              webhook de saída é entregue. Cadastre abaixo os domínios autorizados.
            </AlertDescription>
          </Alert>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Plus className="h-4 w-4" />
              Liberar domínio
            </CardTitle>
            <CardDescription>
              Informe o domínio (ex.: <code>api.acme.com</code>) ou o domínio com
              subdomínios (<code>*.acme.com</code>). Pode colar a URL completa — ela é
              reduzida ao domínio.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              className="grid gap-4 md:grid-cols-[2fr_2fr_auto] md:items-end"
              onSubmit={e => {
                e.preventDefault();
                enviar();
              }}
            >
              <div className="space-y-2">
                <Label htmlFor="padrao">Domínio</Label>
                <Input
                  id="padrao"
                  value={padrao}
                  onChange={e => setPadrao(e.target.value)}
                  placeholder="*.acme.com"
                  autoComplete="off"
                  aria-invalid={Boolean(erroDeFormulario)}
                  aria-describedby={erroDeFormulario ? 'padrao-erro' : undefined}
                />
                {erroDeFormulario && (
                  <p id="padrao-erro" className="text-xs text-destructive">
                    {erroDeFormulario}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="descricao">Motivo (opcional)</Label>
                <Input
                  id="descricao"
                  value={descricao}
                  onChange={e => setDescricao(e.target.value)}
                  placeholder="Integração de Win/Loss com o BI"
                  autoComplete="off"
                />
              </div>
              <Button type="submit" disabled={adicionar.isPending || !padrao.trim()}>
                {adicionar.isPending ? 'Liberando…' : 'Liberar'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Globe className="h-4 w-4" />
              Domínios liberados ({lista.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading && (
              <div className="space-y-2">
                {[0, 1, 2].map(i => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            )}

            {isError && (
              <QueryErrorState
                message="Não foi possível carregar os domínios"
                error={error}
                onRetry={() => void refetch()}
              />
            )}

            {!isLoading && !isError && lista.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Nenhum domínio cadastrado. Use o formulário acima para liberar o primeiro.
              </p>
            )}

            {!isLoading && !isError && lista.length > 0 && (
              <ul className="divide-y">
                {lista.map(d => (
                  <li key={d.id} className="flex items-center justify-between gap-4 py-3">
                    <div className="min-w-0">
                      <p className="font-mono text-sm font-medium truncate">
                        {d.pattern}
                      </p>
                      {d.description && (
                        <p className="text-xs text-muted-foreground truncate">
                          {d.description}
                        </p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setParaRemover({ id: d.id, pattern: d.pattern })}
                      aria-label={`Remover ${d.pattern}`}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <DeleteConfirmDialog
        open={Boolean(paraRemover)}
        onOpenChange={aberto => {
          if (!aberto) setParaRemover(null);
        }}
        onConfirm={confirmarRemocao}
        title="Remover domínio da lista?"
        description={`Envios de webhook para ${paraRemover?.pattern ?? 'este domínio'} passam a ser bloqueados imediatamente.`}
        isDeleting={remover.isPending}
      />
    </PageTransition>
  );
}
