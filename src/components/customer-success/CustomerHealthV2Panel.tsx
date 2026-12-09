import { mensagemDeErro } from '@/lib/mensagemDeErro';
import { useState } from 'react';
import { HeartPulse } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useCustomerHealthV2 } from '@/hooks/customer-success/useCustomerHealthV2';
import {
  ROTULO_DA_FAIXA,
  faixaDeSaude,
  fatoresDaSaude,
} from '@/lib/customerSuccess/saudeDoClienteV2';

interface ContaResumida {
  id: string;
  name: string;
}

const COR_DA_FAIXA = {
  critica: 'bg-destructive/15 text-destructive border-destructive/30',
  risco: 'bg-warning/15 text-warning border-warning/30',
  estavel: 'bg-muted text-foreground border-border',
  excelente: 'bg-success/15 text-success border-success/30',
} as const;

/** Detalhe do health score v2 de uma conta (compute_customer_health_v2): fatores e ação recomendada. */
export function CustomerHealthV2Panel({ accounts }: { accounts: ContaResumida[] }) {
  const [contaId, setContaId] = useState<string | null>(null);
  const { data, isLoading, error } = useCustomerHealthV2(contaId);

  return (
    <Card className="glass border-border/50">
      <CardHeader className="space-y-0">
        <CardTitle className="flex items-center gap-2 text-section-title text-sm">
          <HeartPulse className="h-4 w-4 text-primary" />
          Detalhe do health v2 por conta
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {accounts.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            Nenhuma conta disponível para calcular o health v2.
          </p>
        ) : (
          <Select value={contaId ?? ''} onValueChange={setContaId}>
            <SelectTrigger className="max-w-md" aria-label="Escolher conta">
              <SelectValue placeholder="Escolha uma conta para ver os fatores" />
            </SelectTrigger>
            <SelectContent>
              {accounts.map(a => (
                <SelectItem key={a.id} value={a.id}>
                  {a.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {contaId && isLoading && (
          <Skeleton className="h-28 w-full" data-testid="health-carregando" />
        )}
        {contaId && error && (
          <div
            role="alert"
            className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm"
          >
            Não foi possível calcular o health v2: {mensagemDeErro(error)}
          </div>
        )}
        {contaId && data && (
          <div className="space-y-3" data-testid="health-resultado">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-3xl font-bold">{data.health_score}</span>
                <Badge
                  variant="outline"
                  className={COR_DA_FAIXA[faixaDeSaude(data.health_score)]}
                >
                  {ROTULO_DA_FAIXA[faixaDeSaude(data.health_score)]}
                </Badge>
              </div>
              <p className="max-w-md text-right text-sm font-medium">
                {data.recommended_action}
              </p>
            </div>
            <ul className="space-y-2">
              {fatoresDaSaude(data).map(f => (
                <li key={f.chave} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span>
                      {f.rotulo}{' '}
                      <span className="text-muted-foreground">
                        (peso {Math.round(f.peso * 100)}%)
                      </span>
                    </span>
                    <span className="font-semibold">{f.valor}</span>
                  </div>
                  <Progress value={f.valor} className="h-1.5" />
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
