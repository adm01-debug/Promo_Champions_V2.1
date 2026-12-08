import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { Settings2, Filter, Trash2 } from 'lucide-react';
import {
  useRoutingRules,
  useToggleRoutingRule,
  useDeleteRoutingRule,
} from '@/hooks/useLeadRoutingEngine';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { DeleteConfirmDialog } from '@/components/shared/DeleteConfirmDialog';
import { formatStrategy, strategyTone } from './routingHelpers';

import { formatBRL } from '@/lib/money';
export function RoutingRulesPanel() {
  const { data: rules, isLoading } = useRoutingRules();
  const toggle = useToggleRoutingRule();
  const excluir = useDeleteRoutingRule();
  const [paraExcluir, setParaExcluir] = useState<{ id: string; name: string } | null>(
    null
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-section-title flex items-center gap-2">
          <Settings2 className="h-4 w-4 text-primary" />
          Regras de Roteamento
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading ? (
          [...Array(3)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)
        ) : !rules || rules.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Filter className="h-10 w-10 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Nenhuma regra configurada</p>
          </div>
        ) : (
          rules.map(rule => (
            <div
              key={rule.id}
              className="flex items-center justify-between gap-3 rounded-lg border bg-card/50 p-3 hover:bg-card transition-colors"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-sm">{rule.name}</span>
                  <Badge variant="outline" className="text-xs">
                    Prioridade {rule.priority}
                  </Badge>
                  <Badge
                    variant="outline"
                    className={`text-xs ${strategyTone(rule.strategy)}`}
                  >
                    {formatStrategy(rule.strategy)}
                  </Badge>
                </div>
                {rule.description && (
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
                    {rule.description}
                  </p>
                )}
                <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
                  {rule.filter_min_value && (
                    <span>Min: {formatBRL(rule.filter_min_value)}</span>
                  )}
                  {rule.filter_state && (
                    <span
                      className="text-destructive"
                      title="O filtro de UF não é aplicado: o sistema não guarda estado/UF do cliente. A regra com UF preenchida não casa com nenhuma venda."
                    >
                      UF: {rule.filter_state} (não aplicado)
                    </span>
                  )}
                  {rule.filter_source && <span>Origem: {rule.filter_source}</span>}
                </div>
              </div>
              <Switch
                checked={rule.is_active}
                onCheckedChange={v => toggle.mutate({ id: rule.id, is_active: v })}
                disabled={toggle.isPending}
              />
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0"
                aria-label={`Excluir regra ${rule.name}`}
                onClick={() => setParaExcluir({ id: rule.id, name: rule.name })}
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          ))
        )}
      </CardContent>

      <DeleteConfirmDialog
        open={!!paraExcluir}
        onOpenChange={aberto => !aberto && setParaExcluir(null)}
        onConfirm={() => {
          if (!paraExcluir) return;
          excluir.mutate(paraExcluir.id, {
            onSuccess: () => setParaExcluir(null),
          });
        }}
        title="Excluir esta regra de roteamento?"
        description={
          paraExcluir
            ? `A regra "${paraExcluir.name}" deixa de distribuir novos leads. O histórico de atribuições já feitas é mantido.`
            : ''
        }
        isDeleting={excluir.isPending}
      />
    </Card>
  );
}
