import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import {
  useDecidirTeste,
  useRegistrarTeste,
  useRegistroDeDecisoes,
  type TesteRegistrado,
} from '@/hooks/experiments/useRegistroDeDecisoes';
import {
  DECISOES,
  ROTULO_DA_DECISAO,
  situacaoDoTeste,
} from '@/lib/experiments/registroDeDecisao';

function TesteItem({ teste }: { teste: TesteRegistrado }) {
  const decidir = useDecidirTeste();
  const [decisao, setDecisao] = useState('');
  const [aprendizado, setAprendizado] = useState('');
  const situacao = situacaoDoTeste(teste);

  return (
    <li className="rounded border p-3 space-y-2 text-sm">
      <div className="flex items-center gap-2">
        <span className="font-medium">
          {teste.title ?? '(sem título — registro antigo)'}
        </span>
        <Badge
          variant={situacao === 'aberto' ? 'outline' : 'secondary'}
          className="ml-auto"
        >
          {situacao === 'aberto' ? 'Em aberto' : ROTULO_DA_DECISAO[situacao]}
        </Badge>
      </div>
      {teste.hypothesis && <p className="text-muted-foreground">{teste.hypothesis}</p>}
      {teste.primary_metric && (
        <p className="text-xs text-muted-foreground">Métrica: {teste.primary_metric}</p>
      )}
      {situacao !== 'aberto' ? (
        <p className="text-xs">
          <strong>Aprendizado:</strong> {teste.learnings}
        </p>
      ) : (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Decisão">
            {DECISOES.map(d => (
              <Button
                key={d}
                type="button"
                size="sm"
                variant={decisao === d ? 'default' : 'outline'}
                onClick={() => setDecisao(d)}
              >
                {ROTULO_DA_DECISAO[d]}
              </Button>
            ))}
          </div>
          <Textarea
            aria-label="Aprendizado"
            placeholder="O que o teste mostrou e por que decidiu assim"
            value={aprendizado}
            onChange={e => setAprendizado(e.target.value)}
          />
          <Button
            size="sm"
            disabled={decidir.isPending}
            onClick={() =>
              decidir.mutate({ id: teste.id, decision: decisao, learnings: aprendizado })
            }
          >
            Registrar decisão
          </Button>
        </div>
      )}
    </li>
  );
}

export function RegistroDeDecisoesCard({
  experimentos,
}: {
  experimentos: { id: string; name: string }[];
}) {
  const lista = useRegistroDeDecisoes();
  const registrar = useRegistrarTeste();
  const [title, setTitle] = useState('');
  const [hypothesis, setHypothesis] = useState('');
  const [metric, setMetric] = useState('');
  const [experimentId, setExperimentId] = useState('');

  const enviar = () =>
    registrar.mutate(
      {
        title,
        hypothesis,
        primary_metric: metric,
        experiment_id: experimentId || null,
      },
      {
        onSuccess: () => {
          setTitle('');
          setHypothesis('');
          setMetric('');
          setExperimentId('');
        },
      }
    );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Registro de decisões de testes</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <p className="text-xs text-muted-foreground">
          Anote a hipótese antes do teste e o aprendizado depois: o que foi decidido não
          se perde quando o experimento acaba.
        </p>
        <div className="grid gap-2 md:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="rt-titulo">Título</Label>
            <Input
              id="rt-titulo"
              value={title}
              onChange={e => setTitle(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="rt-metrica">Métrica principal</Label>
            <Input
              id="rt-metrica"
              value={metric}
              onChange={e => setMetric(e.target.value)}
            />
          </div>
          <div className="space-y-1 md:col-span-2">
            <Label htmlFor="rt-hipotese">Hipótese</Label>
            <Textarea
              id="rt-hipotese"
              value={hypothesis}
              onChange={e => setHypothesis(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="rt-experimento">Experimento (opcional)</Label>
            <select
              id="rt-experimento"
              className="h-9 w-full rounded-md border bg-background px-2"
              value={experimentId}
              onChange={e => setExperimentId(e.target.value)}
            >
              <option value="">— nenhum —</option>
              {experimentos.map(e => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <Button onClick={enviar} disabled={registrar.isPending}>
              Registrar teste
            </Button>
          </div>
        </div>

        {lista.isLoading ? (
          <Skeleton className="h-16 w-full" />
        ) : lista.isError ? (
          <p role="alert" className="text-destructive">
            Não foi possível carregar o registro de testes.
          </p>
        ) : (lista.data ?? []).length === 0 ? (
          <p className="text-muted-foreground">Nenhum teste registrado ainda.</p>
        ) : (
          <ul className="space-y-2">
            {(lista.data ?? []).map(t => (
              <TesteItem key={t.id} teste={t} />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
