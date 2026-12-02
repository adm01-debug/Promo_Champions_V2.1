/**
 * Painel de configuração do nó selecionado no builder de workflows.
 *
 * POR QUE ISSO EXISTE: a paleta criava nós só com um rótulo ("⚙️ Ação"), sem
 * nenhum campo para dizer o que a ação faz nem o que a condição compara — não
 * havia como montar uma automação de verdade na tela. Os nomes dos campos aqui
 * são exatamente os que `supabase/functions/workflow-executor` lê.
 *
 * Dividido em um componente por tipo de nó (e um por tipo de ação) para o
 * gate de complexidade do CI (`npm run lint:complexity`, máximo 20).
 */

import type { ReactElement } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import {
  ESTAGIOS_DE_VENDA,
  OPERADORES,
  ROTULO_DA_ACAO,
  TIPOS_DE_ACAO,
  TIPOS_DE_ATIVIDADE,
  noEstaConfigurado,
  tipoDoNo,
  type DadosDoNo,
  type TipoDeAcao,
} from '@/lib/workflows/nos';

export interface NoSelecionado {
  id: string;
  type?: string;
  data?: DadosDoNo;
}

/** Recebe só o que mudou; a página recalcula o rótulo do nó. */
type AoAtualizar = (id: string, mudanca: Partial<DadosDoNo>) => void;

interface CamposProps {
  id: string;
  dados: DadosDoNo;
  aoAtualizar: AoAtualizar;
}

function CamposDaCondicao({ id, dados, aoAtualizar }: CamposProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <div>
        <Label htmlFor="cond-campo">Campo do payload</Label>
        <Input
          id="cond-campo"
          placeholder="ex.: stage"
          value={dados.conditionField ?? ''}
          onChange={e => aoAtualizar(id, { conditionField: e.target.value })}
        />
      </div>
      <div>
        <Label htmlFor="cond-op">Operador</Label>
        <Select
          value={dados.conditionOp ?? 'eq'}
          onValueChange={v => aoAtualizar(id, { conditionOp: v })}
        >
          <SelectTrigger id="cond-op">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {OPERADORES.map(o => (
              <SelectItem key={o.valor} value={o.valor}>
                {o.rotulo}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label htmlFor="cond-valor">Valor</Label>
        <Input
          id="cond-valor"
          placeholder="ex.: won"
          value={dados.conditionValue ?? ''}
          onChange={e => aoAtualizar(id, { conditionValue: e.target.value })}
        />
      </div>
    </div>
  );
}

interface CamposDeAcaoProps {
  config: Record<string, unknown>;
  mudarConfig: (chave: string, valor: unknown) => void;
}

function CamposCriarTarefa({ config, mudarConfig }: CamposDeAcaoProps) {
  return (
    <div className="grid gap-3">
      <div>
        <Label htmlFor="acao-titulo">Título da tarefa</Label>
        <Input
          id="acao-titulo"
          placeholder="Tarefa automatizada"
          value={String(config.title ?? '')}
          onChange={e => mudarConfig('title', e.target.value)}
        />
      </div>
      <div>
        <Label htmlFor="acao-desc">Descrição</Label>
        <Textarea
          id="acao-desc"
          rows={2}
          value={String(config.description ?? '')}
          onChange={e => mudarConfig('description', e.target.value)}
        />
      </div>
      <div>
        <Label htmlFor="acao-prazo">Agendar em (horas)</Label>
        <Input
          id="acao-prazo"
          type="number"
          min={0}
          value={String(config.delay_hours ?? 24)}
          onChange={e => mudarConfig('delay_hours', Number(e.target.value))}
        />
      </div>
    </div>
  );
}

function CamposRegistrarAtividade({ config, mudarConfig }: CamposDeAcaoProps) {
  return (
    <div className="grid gap-3">
      <div>
        <Label htmlFor="acao-atividade">Tipo de atividade</Label>
        <Select
          value={String(config.activity_type ?? 'note')}
          onValueChange={v => mudarConfig('activity_type', v)}
        >
          <SelectTrigger id="acao-atividade">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TIPOS_DE_ATIVIDADE.map(t => (
              <SelectItem key={t} value={t}>
                {t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label htmlFor="acao-notas">Anotação</Label>
        <Textarea
          id="acao-notas"
          rows={2}
          placeholder="Automação executada"
          value={String(config.notes ?? '')}
          onChange={e => mudarConfig('notes', e.target.value)}
        />
      </div>
    </div>
  );
}

function CamposMoverEstagio({ config, mudarConfig }: CamposDeAcaoProps) {
  return (
    <div className="grid gap-3">
      <div>
        <Label htmlFor="acao-estagio">Mover para o estágio</Label>
        <Select
          value={String(config.stage ?? '')}
          onValueChange={v => mudarConfig('stage', v)}
        >
          <SelectTrigger id="acao-estagio">
            <SelectValue placeholder="Escolha o estágio" />
          </SelectTrigger>
          <SelectContent>
            {ESTAGIOS_DE_VENDA.map(s => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <p className="text-xs text-muted-foreground">
        Move a venda que vier em <code>sale_id</code> no payload da execução.
      </p>
    </div>
  );
}

const CAMPOS_POR_ACAO: Record<TipoDeAcao, (p: CamposDeAcaoProps) => ReactElement> = {
  create_task: CamposCriarTarefa,
  log_activity: CamposRegistrarAtividade,
  update_stage: CamposMoverEstagio,
};

function CamposDaAcao({ id, dados, aoAtualizar }: CamposProps) {
  const config = dados.config ?? {};
  const mudarConfig = (chave: string, valor: unknown) =>
    aoAtualizar(id, { config: { ...config, [chave]: valor } });
  const acao = dados.actionType as TipoDeAcao | undefined;
  const Campos = acao ? CAMPOS_POR_ACAO[acao] : undefined;

  return (
    <div className="space-y-3">
      <div>
        <Label htmlFor="acao-tipo">O que esta ação faz</Label>
        <Select
          value={dados.actionType ?? ''}
          onValueChange={v => aoAtualizar(id, { actionType: v })}
        >
          <SelectTrigger id="acao-tipo">
            <SelectValue placeholder="Escolha a ação" />
          </SelectTrigger>
          <SelectContent>
            {TIPOS_DE_ACAO.map(t => (
              <SelectItem key={t} value={t}>
                {ROTULO_DA_ACAO[t]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {Campos && <Campos config={config} mudarConfig={mudarConfig} />}
    </div>
  );
}

interface Props {
  no: NoSelecionado | null;
  aoAtualizar: AoAtualizar;
}

export default function InspetorDeNo({ no, aoAtualizar }: Props) {
  if (!no) {
    return (
      <p className="text-xs text-muted-foreground">
        Clique em um nó do diagrama para configurar o que ele faz.
      </p>
    );
  }

  const tipo = tipoDoNo(no);
  if (!tipo) {
    return (
      <p className="text-xs text-destructive">
        Nó sem tipo reconhecível ({no.id}) — remova-o e crie outro pela paleta.
      </p>
    );
  }

  const dados = no.data ?? {};

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Badge variant={noEstaConfigurado(tipo, dados) ? 'default' : 'secondary'}>
          {noEstaConfigurado(tipo, dados)
            ? 'Configurado'
            : 'Sem configurar — não executa'}
        </Badge>
        <span className="text-xs text-muted-foreground">{no.id}</span>
      </div>

      {tipo === 'trigger' && (
        <p className="text-xs text-muted-foreground">
          O disparo é manual: o botão <strong>Executar agora</strong> roda este workflow.
        </p>
      )}
      {tipo === 'condition' && (
        <CamposDaCondicao id={no.id} dados={dados} aoAtualizar={aoAtualizar} />
      )}
      {tipo === 'action' && (
        <CamposDaAcao id={no.id} dados={dados} aoAtualizar={aoAtualizar} />
      )}
    </div>
  );
}
