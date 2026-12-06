import { useState, type FC } from 'react';
import { AlertTriangle, Globe, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { DeleteConfirmDialog } from '@/components/shared/DeleteConfirmDialog';
import { usePermissions } from '@/hooks/usePermissions';
import {
  mensagemDeErro,
  useCreateWebhookAllowedDomain,
  useDeleteWebhookAllowedDomain,
  useWebhookAllowedDomains,
  validarPadrao,
  type DominioLiberado,
} from '@/hooks/webhooks/useWebhookAllowedDomains';

const LinhaDominio: FC<{
  dominio: DominioLiberado;
  podeEditar: boolean;
  onRemover: () => void;
}> = ({ dominio, podeEditar, onRemover }) => (
  <Card className="glass border-border/40">
    <CardContent className="p-3 flex items-center gap-3">
      <Globe className="h-4 w-4 text-primary shrink-0" />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <code className="text-xs bg-muted px-1.5 py-0.5 rounded">
            {dominio.pattern}
          </code>
          {dominio.pattern.startsWith('*.') && (
            <Badge variant="outline" className="text-[9px]">
              subdomínios
            </Badge>
          )}
        </div>
        {dominio.description && (
          <p className="text-xs text-muted-foreground mt-1 truncate">
            {dominio.description}
          </p>
        )}
      </div>
      {podeEditar && (
        <Button
          size="sm"
          variant="ghost"
          className="h-7 gap-1 text-destructive shrink-0"
          onClick={onRemover}
        >
          <Trash2 className="h-3 w-3" /> Remover
        </Button>
      )}
    </CardContent>
  </Card>
);

const ListaVazia: FC = () => (
  <Card className="p-6 text-center glass border-destructive/40">
    <AlertTriangle className="h-10 w-10 text-destructive/70 mx-auto mb-3" />
    <p className="font-display font-semibold">Nenhum domínio liberado</p>
    <p className="text-sm text-muted-foreground">
      Com a lista vazia, nenhum webhook de saída é entregue: todo destino é recusado.
      Libere o domínio do cliente para a entrega voltar a sair.
    </p>
  </Card>
);

export const DominiosLiberadosPanel: FC = () => {
  const { isAdmin } = usePermissions();
  const lista = useWebhookAllowedDomains();
  const criar = useCreateWebhookAllowedDomain();
  const remover = useDeleteWebhookAllowedDomain();
  const [padrao, setPadrao] = useState('');
  const [descricao, setDescricao] = useState('');
  const [aRemover, setARemover] = useState<DominioLiberado | null>(null);

  const problemaDoPadrao = padrao ? validarPadrao(padrao) : null;

  const enviar = () => {
    criar.mutate(
      { pattern: padrao, description: descricao },
      {
        onSuccess: () => {
          setPadrao('');
          setDescricao('');
        },
      }
    );
  };

  const dominios = lista.data ?? [];

  return (
    <div className="space-y-4">
      <Card className="glass border-border/40">
        <CardContent className="p-4 space-y-3">
          <div className="flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <p className="text-sm text-muted-foreground">
              Só os domínios desta lista recebem webhook de saída. Use o host exato (
              <code className="text-xs">api.cliente.com</code>) ou um nível de subdomínio
              (<code className="text-xs">*.cliente.com</code>). Endereço de IP, rede
              interna e localhost são sempre recusados.
            </p>
          </div>

          {isAdmin && (
            <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-3 items-end">
              <div className="space-y-1">
                <Label htmlFor="padrao-dominio">Domínio</Label>
                <Input
                  id="padrao-dominio"
                  value={padrao}
                  onChange={e => setPadrao(e.target.value)}
                  placeholder="api.cliente.com"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="descricao-dominio">Descrição (opcional)</Label>
                <Input
                  id="descricao-dominio"
                  value={descricao}
                  onChange={e => setDescricao(e.target.value)}
                  placeholder="Ex: ERP do cliente Acme"
                />
              </div>
              <Button
                className="gap-2"
                onClick={enviar}
                disabled={!padrao || !!problemaDoPadrao || criar.isPending}
              >
                <Plus className="h-4 w-4" />
                {criar.isPending ? 'Liberando…' : 'Liberar'}
              </Button>
            </div>
          )}
          {isAdmin && problemaDoPadrao && (
            <p className="text-xs text-destructive">{problemaDoPadrao}</p>
          )}
          {!isAdmin && (
            <p className="text-xs text-muted-foreground">
              Somente administradores podem liberar ou remover domínios.
            </p>
          )}
        </CardContent>
      </Card>

      {lista.isLoading && (
        <div className="space-y-2">
          <Skeleton className="h-14 rounded-xl" />
          <Skeleton className="h-14 rounded-xl" />
        </div>
      )}
      {!lista.isLoading && lista.error && (
        <p className="text-sm text-destructive">{mensagemDeErro(lista.error)}</p>
      )}
      {!lista.isLoading && !lista.error && dominios.length === 0 && <ListaVazia />}
      {!lista.isLoading && !lista.error && dominios.length > 0 && (
        <div className="space-y-2">
          {dominios.map(dominio => (
            <LinhaDominio
              key={dominio.id}
              dominio={dominio}
              podeEditar={isAdmin}
              onRemover={() => setARemover(dominio)}
            />
          ))}
        </div>
      )}

      <DeleteConfirmDialog
        open={!!aRemover}
        onOpenChange={aberto => !aberto && setARemover(null)}
        onConfirm={() => {
          if (!aRemover) return;
          remover.mutate(aRemover.id, { onSuccess: () => setARemover(null) });
        }}
        title="Remover este domínio?"
        description={
          aRemover
            ? `Webhooks para "${aRemover.pattern}" param de ser entregues imediatamente.`
            : ''
        }
        isDeleting={remover.isPending}
      />
    </div>
  );
};
