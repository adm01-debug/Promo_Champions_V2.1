import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { FileClock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { FilaDeExcecoes } from '@/components/comercial/FilaDeExcecoesDeFrete';
import { formatBRL } from '@/lib/money';
import { useUserRoles } from '@/hooks/useUserRoles';
import type { ParametroOrcamento } from '@/lib/quotes/regrasDoOrcamento';
import {
  useDefinirParametroOrcamento,
  useHistoricoParametroOrcamento,
  useParametroOrcamento,
} from '@/hooks/comercial/useParametroOrcamento';
import { PageHeader } from '@/components/shared/PageHeader';

/** Teto decidido pelo dono (14/12/2026); o banco recusa valor maior. */
const VALIDADE_TETO = 7;
/** Uma semana de trabalho; o banco recusa valor maior. */
const HORAS_TETO = 40;

const MODO_LABEL: Record<string, string> = {
  avisar: 'Só avisa o vendedor',
  bloquear: 'Só sai com exceção aprovada',
};

const MODO_DO_PRAZO: Record<string, string> = {
  avisar: 'Só cobra quem falta decidir',
  bloquear: 'A área não aprova mais',
};

function Formulario({ vigente }: { vigente: ParametroOrcamento }) {
  const definir = useDefinirParametroOrcamento();
  const [dias, setDias] = useState(String(vigente.validade_dias));
  const [minimo, setMinimo] = useState(String(vigente.pedido_minimo));
  const [modo, setModo] = useState(vigente.pedido_minimo_modo);
  const [horas, setHoras] = useState(String(vigente.alteracao_aprovacao_horas));
  const [modoPrazo, setModoPrazo] = useState(vigente.alteracao_aprovacao_modo);
  const [motivo, setMotivo] = useState('');

  const nDias = Number(dias);
  const nMinimo = Number(minimo);
  const diasOk = Number.isInteger(nDias) && nDias >= 1 && nDias <= VALIDADE_TETO;
  const nHoras = Number(horas);
  const horasOk = Number.isInteger(nHoras) && nHoras >= 1 && nHoras <= HORAS_TETO;
  const minimoOk = minimo.trim() !== '' && Number.isFinite(nMinimo) && nMinimo >= 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Regras em vigor</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="validade-dias">Validade da proposta (dias corridos)</Label>
          <Input
            id="validade-dias"
            type="number"
            min={1}
            max={VALIDADE_TETO}
            value={dias}
            onChange={e => setDias(e.target.value)}
          />
          <p
            className={
              diasOk ? 'text-xs text-muted-foreground' : 'text-xs text-destructive'
            }
          >
            De 1 a {VALIDADE_TETO}. O vendedor pode reduzir em cada proposta, nunca
            aumentar.
          </p>
        </div>
        <div className="space-y-1">
          <Label htmlFor="pedido-minimo">Pedido mínimo (R$)</Label>
          <Input
            id="pedido-minimo"
            type="number"
            min={0}
            step="0.01"
            value={minimo}
            onChange={e => setMinimo(e.target.value)}
          />
          {!minimoOk && (
            <p className="text-xs text-destructive">Informe um valor a partir de zero.</p>
          )}
        </div>
        <div className="space-y-1">
          <Label htmlFor="modo-minimo">Abaixo do pedido mínimo</Label>
          <Select value={modo} onValueChange={v => setModo(v as typeof modo)}>
            <SelectTrigger id="modo-minimo">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="avisar">{MODO_LABEL.avisar}</SelectItem>
              <SelectItem value="bloquear">{MODO_LABEL.bloquear}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="horas-aprovacao">
            Prazo de cada aprovação na alteração de pedido (horas úteis)
          </Label>
          <Input
            id="horas-aprovacao"
            type="number"
            min={1}
            max={HORAS_TETO}
            value={horas}
            onChange={e => setHoras(e.target.value)}
          />
          <p
            className={
              horasOk ? 'text-xs text-muted-foreground' : 'text-xs text-destructive'
            }
          >
            De 1 a {HORAS_TETO}, de segunda a sexta, das 8h às 18h, sem feriado.
          </p>
        </div>
        <div className="space-y-1">
          <Label htmlFor="modo-prazo">Passou do prazo da aprovação</Label>
          <Select
            value={modoPrazo}
            onValueChange={v => setModoPrazo(v as typeof modoPrazo)}
          >
            <SelectTrigger id="modo-prazo">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="avisar">{MODO_DO_PRAZO.avisar}</SelectItem>
              <SelectItem value="bloquear">{MODO_DO_PRAZO.bloquear}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="motivo-regra">Motivo da mudança</Label>
          <Input
            id="motivo-regra"
            value={motivo}
            onChange={e => setMotivo(e.target.value)}
          />
        </div>
        <div className="sm:col-span-2">
          <Button
            disabled={
              !diasOk || !minimoOk || !horasOk || !motivo.trim() || definir.isPending
            }
            onClick={() =>
              definir.mutate(
                {
                  validade_dias: nDias,
                  pedido_minimo: nMinimo,
                  pedido_minimo_modo: modo,
                  alteracao_aprovacao_horas: nHoras,
                  alteracao_aprovacao_modo: modoPrazo,
                  motivo,
                },
                { onSuccess: () => setMotivo('') }
              )
            }
          >
            {definir.isPending ? 'Salvando…' : 'Salvar regras'}
          </Button>
          <p className="mt-2 text-xs text-muted-foreground">
            Vale para o que for enviado ou confirmado a partir de agora. Pedido já
            confirmado não muda.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export default function RegrasDoOrcamento() {
  // A Coordenação do Financeiro entra aqui só para decidir a fila.
  const { canManageCommercialPolicy } = useUserRoles();
  const vigente = useParametroOrcamento();
  const historico = useHistoricoParametroOrcamento();

  return (
    <div className="space-y-6 p-6">
      <Helmet>
        <title>Regras do orçamento | Promo Champions</title>
      </Helmet>
      <PageHeader
        icon={<FileClock className="h-6 w-6 text-primary" />}
        title="Regras do orçamento"
        subtitle="Validade da proposta, pedido mínimo e prazo das aprovações, definidos pelo Coordenador Comercial."
      />

      {canManageCommercialPolicy && (
        <>
          {vigente.isLoading && <Skeleton className="h-56 w-full" />}
          {!vigente.isLoading && !vigente.data && (
            <Card>
              <CardContent className="space-y-3 pt-6" role="alert">
                <p className="text-sm text-destructive">
                  Não foi possível carregar as regras em vigor.
                </p>
                <Button size="sm" variant="outline" onClick={() => vigente.refetch()}>
                  Tentar de novo
                </Button>
              </CardContent>
            </Card>
          )}
          {vigente.data && (
            <Formulario key={JSON.stringify(vigente.data)} vigente={vigente.data} />
          )}
        </>
      )}

      <FilaDeExcecoes tipo="pedido_minimo" />

      {canManageCommercialPolicy && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Histórico (nada é apagado)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {historico.isLoading && <Skeleton className="h-10 w-full" />}
            {historico.isError && (
              <p role="alert" className="text-destructive">
                Não foi possível carregar o histórico.
              </p>
            )}
            {historico.data?.length === 0 && (
              <p className="text-muted-foreground">Sem mudanças registradas.</p>
            )}
            {historico.data?.map(h => (
              <div key={h.id} className="flex flex-wrap items-center gap-3 border-b pb-2">
                <span>{h.validade_dias} dias</span>
                <span>mínimo {formatBRL(Number(h.pedido_minimo), { decimals: 2 })}</span>
                <Badge variant="secondary">
                  {MODO_LABEL[h.pedido_minimo_modo] ?? h.pedido_minimo_modo}
                </Badge>
                <span>aprovação em {h.alteracao_aprovacao_horas} h úteis</span>
                <span className="text-muted-foreground">
                  {new Date(h.criado_em).toLocaleString('pt-BR')}
                  {h.motivo ? ` · ${h.motivo}` : ''}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
