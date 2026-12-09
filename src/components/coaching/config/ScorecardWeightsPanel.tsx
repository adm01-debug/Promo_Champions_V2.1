import { useEffect, useMemo, useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { DIMENSOES_DO_SCORECARD } from '@/components/conversational/coaching/coachingHelpers';
import {
  normalizarPesos,
  rotuloDaDimensao,
  validarPesos,
  type LinhaDePeso,
} from '@/components/conversational/coaching/coachingConfig';
import {
  useCoachingScorecardConfig,
  useSalvarScorecardConfig,
} from '@/hooks/coaching/useCoachingConfig';

interface LinhaEditavel extends LinhaDePeso {
  id?: string;
}

export function ScorecardWeightsPanel() {
  const { data, isLoading, isError, error } = useCoachingScorecardConfig();
  const salvar = useSalvarScorecardConfig();
  const [linhas, setLinhas] = useState<LinhaEditavel[]>([]);

  useEffect(() => {
    if (!data) return;
    setLinhas(
      DIMENSOES_DO_SCORECARD.map(dim => {
        const existente = data.find(d => d.dimension_name === dim);
        return {
          id: existente?.id,
          nome: dim,
          peso: existente?.weight ?? 0,
          ativo: existente ? existente.is_active !== false : false,
        };
      })
    );
  }, [data]);

  const validacao = useMemo(() => validarPesos(linhas), [linhas]);

  if (isLoading) return <Skeleton className="h-64" />;
  if (isError) {
    return (
      <Card className="border-destructive/40">
        <CardContent className="p-6 text-sm text-destructive">
          Não foi possível carregar os pesos:{' '}
          {error instanceof Error ? error.message : 'erro desconhecido'}
        </CardContent>
      </Card>
    );
  }

  const atualizar = (nome: string, campos: Partial<LinhaEditavel>) =>
    setLinhas(prev => prev.map(l => (l.nome === nome ? { ...l, ...campos } : l)));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Dimensões e pesos do scorecard</CardTitle>
        <CardDescription>
          O peso define quanto cada dimensão conta na nota geral exibida nas chamadas. A
          soma das dimensões ativas precisa fechar 100.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {!data?.length && (
          <p className="text-xs text-muted-foreground">
            Nenhum peso configurado ainda. Defina os pesos abaixo e salve; enquanto isso
            as telas de chamada usam a nota padrão do cálculo automático.
          </p>
        )}
        {linhas.map(l => (
          <div key={l.nome} className="flex items-center gap-3">
            <Switch
              checked={l.ativo}
              onCheckedChange={v => atualizar(l.nome, { ativo: v })}
              aria-label={`Ativar ${rotuloDaDimensao(l.nome)}`}
            />
            <span className="w-32 text-sm">{rotuloDaDimensao(l.nome)}</span>
            <Input
              type="number"
              min={0}
              max={100}
              step={1}
              value={l.peso}
              disabled={!l.ativo}
              onChange={e => atualizar(l.nome, { peso: Number(e.target.value) })}
              className="w-24"
              aria-label={`Peso de ${rotuloDaDimensao(l.nome)}`}
            />
            <span className="text-xs text-muted-foreground">%</span>
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Badge variant={validacao.valido ? 'secondary' : 'destructive'}>
            Soma: {validacao.soma}
          </Badge>
          {validacao.mensagem && (
            <span className="text-xs text-destructive">{validacao.mensagem}</span>
          )}
          <div className="ml-auto flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setLinhas(normalizarPesos(linhas))}
            >
              Normalizar para 100
            </Button>
            <Button
              size="sm"
              disabled={!validacao.valido || salvar.isPending}
              onClick={() =>
                salvar.mutate(
                  linhas.map(l => ({
                    id: l.id,
                    dimension_name: l.nome,
                    weight: l.peso,
                    is_active: l.ativo,
                  }))
                )
              }
            >
              {salvar.isPending ? 'Salvando…' : 'Salvar pesos'}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
