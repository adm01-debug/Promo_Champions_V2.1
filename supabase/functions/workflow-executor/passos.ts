/**
 * Passos do builder visual de workflows (`public.workflows`): como se descobre
 * o tipo de um nó, como uma condição é avaliada e o que cada ação grava.
 *
 * POR QUE ISSO EXISTE
 *
 * 1. Nó de ação era SEMPRE marcado `status: "ok"` com o detalhe
 *    `Ação X executada (simulado)`, e a execução terminava `success`, sem nada
 *    ter sido gravado. A tela (src/pages/WorkflowsPage.tsx) pinta uma bolinha
 *    verde por passo — o dono via automação verde que nunca aconteceu.
 * 2. O tipo do nó era lido de `node.type`, mas a tela salva todo nó como
 *    `type: 'default'` (exigência do @xyflow/react) — então
 *    `nodes.find(n => n.type === "trigger")` nunca achava o trigger e TODA
 *    execução estourava 500 "Workflow sem nó trigger".
 * 3. Condição sem campo configurado caía em `"" === ""` e passava como
 *    verdadeira, sem nunca ter olhado o payload.
 *
 * Módulo puro (sem Deno, sem Supabase) porque o index.ts chama `Deno.serve` no
 * carregamento: importá-lo num teste subiria um servidor.
 *
 * O vocabulário de ação e a montagem das linhas são os mesmos do executor de
 * automações já existente (`../execute-workflow/actions.ts`), de propósito:
 * dois módulos do mesmo sistema não devem gravar tarefa/atividade de formas
 * diferentes. O espelho desta tabela no front é `src/lib/workflows/nos.ts`.
 */

import { buildActivityRow, buildTaskRow } from "../execute-workflow/actions.ts";

export const ACOES_SUPORTADAS = ["create_task", "log_activity", "update_stage"] as const;
export type TipoDeAcao = (typeof ACOES_SUPORTADAS)[number];

export type TipoDeNo = "trigger" | "condition" | "action";

export interface DadosDoNo {
  label?: string;
  /** Escrito pela tela a partir de 20261202 — fonte preferida do tipo. */
  kind?: string;
  actionType?: string;
  conditionField?: string;
  conditionOp?: string;
  conditionValue?: string;
  config?: Record<string, unknown>;
}

export interface NoDeWorkflow {
  id: string;
  /** `'default'` em tudo que a tela salva — serve só ao @xyflow/react. */
  type?: string;
  data: DadosDoNo;
}

/**
 * Tipo de negócio do nó, com as três fontes em ordem de confiança:
 * `data.kind` (escrito pela tela nova), `node.type` (quando não é o
 * `'default'` do @xyflow) e o prefixo do id (`action-1764...`), que é o único
 * sinal nos workflows salvos antes desta mudança.
 */
export function tipoDoNo(no: NoDeWorkflow): TipoDeNo | null {
  const candidatos = [
    no.data?.kind,
    no.type && no.type !== "default" ? no.type : undefined,
    no.id?.split("-")[0],
  ];
  for (const c of candidatos) {
    if (c === "trigger" || c === "condition" || c === "action") return c;
  }
  return null;
}

/** Comparação de condição — mesma semântica de antes (string e número). */
export function comparar(op: string, esquerda: unknown, direita: string): boolean {
  const l = String(esquerda ?? "").toLowerCase();
  const r = String(direita ?? "").toLowerCase();
  const ln = Number(esquerda);
  const rn = Number(direita);
  switch (op) {
    case "eq": return l === r;
    case "neq": return l !== r;
    case "contains": return l.includes(r);
    case "gt": return !Number.isNaN(ln) && !Number.isNaN(rn) && ln > rn;
    case "lt": return !Number.isNaN(ln) && !Number.isNaN(rn) && ln < rn;
    default: return false;
  }
}

export interface ResultadoDaCondicao {
  status: "ok" | "skipped";
  passou: boolean;
  detalhe: string;
}

export function avaliarCondicao(
  dados: DadosDoNo,
  payload: Record<string, unknown>,
): ResultadoDaCondicao {
  const campo = (dados.conditionField ?? "").trim();
  if (!campo) {
    return {
      status: "skipped",
      passou: false,
      detalhe: "Condição sem campo configurado — o ramo não foi seguido",
    };
  }
  if (!(campo in payload)) {
    return {
      status: "skipped",
      passou: false,
      detalhe: `Campo "${campo}" não veio no payload da execução — o ramo não foi seguido`,
    };
  }
  const op = dados.conditionOp ?? "eq";
  const valor = dados.conditionValue ?? "";
  const passou = comparar(op, payload[campo], valor);
  return {
    status: passou ? "ok" : "skipped",
    passou,
    detalhe: `${campo} ${op} "${valor}" → ${passou ? "verdadeiro" : "falso"} (valor: ${String(payload[campo])})`,
  };
}

export type PlanoDeAcao =
  | {
      tipo: "insert";
      tabela: "agenda_events" | "activities";
      linha: Record<string, unknown>;
      detalhe: string;
    }
  | { tipo: "update_stage"; stage: string; saleId: string; detalhe: string }
  | { tipo: "nao_executado"; status: "skipped" | "error"; detalhe: string };

export interface EntradaDoPlano {
  dados: DadosDoNo;
  payload: Record<string, unknown>;
  /** `salespeople.id` do chamador, resolvido pelo JWT — nunca pelo payload. */
  salespersonId: string | null;
  agora: number;
}

/**
 * O que o nó de ação vai gravar — ou por que não vai gravar nada. Nunca
 * devolve sucesso sem uma linha para escrever: é essa a regressão que esta
 * função existe para impedir.
 */
export function planejarAcao({ dados, payload, salespersonId, agora }: EntradaDoPlano): PlanoDeAcao {
  const actionType = dados.actionType;
  if (!actionType) {
    return {
      tipo: "nao_executado",
      status: "skipped",
      detalhe: "Ação sem tipo configurado — nada foi executado",
    };
  }
  if (!(ACOES_SUPORTADAS as readonly string[]).includes(actionType)) {
    return {
      tipo: "nao_executado",
      status: "skipped",
      detalhe: `Tipo de ação "${actionType}" não é suportado — nada foi executado`,
    };
  }

  const config = dados.config ?? {};
  const saleId = typeof payload.sale_id === "string" && payload.sale_id ? payload.sale_id : null;

  if (actionType === "create_task" || actionType === "log_activity") {
    if (!salespersonId) {
      return {
        tipo: "nao_executado",
        status: "error",
        detalhe:
          "Nada executado: o usuário que disparou não tem vendedor em salespeople.auth_user_id",
      };
    }
    if (actionType === "create_task") {
      const linha = buildTaskRow(config, salespersonId, saleId, agora);
      return {
        tipo: "insert",
        tabela: "agenda_events",
        linha,
        detalhe: `Tarefa "${String(linha.title)}" agendada para ${String(linha.scheduled_at)}`,
      };
    }
    const linha = buildActivityRow(config, salespersonId, saleId);
    return {
      tipo: "insert",
      tabela: "activities",
      linha,
      detalhe: `Atividade ${String(linha.activity_type)} registrada`,
    };
  }

  const stage = typeof config.stage === "string" ? config.stage.trim() : "";
  if (!stage) {
    return {
      tipo: "nao_executado",
      status: "error",
      detalhe: "Nada executado: a ação Mover estágio está sem estágio configurado",
    };
  }
  if (!saleId) {
    return {
      tipo: "nao_executado",
      status: "error",
      detalhe: "Nada executado: Mover estágio exige sale_id no payload da execução",
    };
  }
  return {
    tipo: "update_stage",
    stage,
    saleId,
    detalhe: `Venda movida para o estágio ${stage}`,
  };
}
