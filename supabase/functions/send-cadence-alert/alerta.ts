// Regra do alerta de cadência: quem recebe, quando pode sair e o que vai escrito.
// Sem I/O próprio (clientes e envios chegam por parâmetro) para rodar no `deno test`.

import { escapeHtml } from "../_shared/html-escape.ts";
import { validateNotificationBatch } from "../_shared/notification-categories.ts";

export interface Janela {
  start_time: string | null;
  end_time: string | null;
  days_of_week: string[] | null;
  timezone: string | null;
}

interface Template extends Janela {
  id: string;
  name: string;
  type: string;
  subject: string | null;
  content: string;
}

export type StatusCanal =
  | "enviado"
  | "sem_inscricao"
  | "suprimido"
  | "fora_da_janela"
  | "sem_email"
  | "falhou";

export interface ResultadoAlerta {
  enviado: boolean;
  motivo?:
    | "sem_desfecho"
    | "sem_alerta_configurado"
    | "fora_da_janela"
    | "sem_destinatario"
    | "ja_enviado";
  canais?: { push?: StatusCanal; email?: StatusCanal };
}

export interface Dependencias {
  /** Client com o JWT do chamador: a RLS decide quais tarefas ele alcança. */
  // deno-lint-ignore no-explicit-any
  usuario: any;
  /** service_role: lê o destinatário e grava a notificação dele. */
  // deno-lint-ignore no-explicit-any
  servico: any;
  enviarPush: (
    userId: string,
    titulo: string,
    texto: string,
    tag: string,
  ) => Promise<StatusCanal>;
  enviarEmail: (
    para: string,
    assunto: string,
    html: string,
  ) => Promise<StatusCanal>;
  agora?: Date;
}

const DIAS_PADRAO = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

/** Dia e horário (no fuso do template) dentro da janela configurada. */
export function dentroDaJanela(janela: Janela, agora: Date): boolean {
  let partes: Intl.DateTimeFormatPart[];
  try {
    partes = new Intl.DateTimeFormat("en-US", {
      timeZone: janela.timezone || "America/Sao_Paulo",
      weekday: "long",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(agora);
  } catch {
    // Fuso inválido: não há como saber a hora local, então não dispara.
    return false;
  }
  const parte = (tipo: string) =>
    partes.find((p) => p.type === tipo)?.value ?? "";
  if (!(janela.days_of_week ?? DIAS_PADRAO).includes(parte("weekday"))) {
    return false;
  }

  const hora = `${parte("hour")}:${parte("minute")}`;
  const inicio = (janela.start_time || "09:00").slice(0, 5);
  const fim = (janela.end_time || "18:00").slice(0, 5);
  // Início depois do fim = janela que atravessa a meia-noite.
  return inicio <= fim
    ? hora >= inicio && hora <= fim
    : hora >= inicio || hora <= fim;
}

const DESFECHOS: Record<string, string> = {
  atendeu: "Atendeu",
  nao_atendeu: "Não Atendeu",
  interessado: "Interessado",
  agendado: "Agendado",
  rejeitado: "Rejeitado/Lixo",
};

const ETAPAS: Record<string, string> = {
  new: "Novo",
  high_interest: "Interesse Alto",
  waiting_approval: "Aguardando Aprovação",
  scheduled: "Agendado",
};

/** Id fixo por tarefa: a PK de `notifications` barra o segundo disparo. */
export async function idDoAlerta(taskId: string): Promise<string> {
  const bytes = new Uint8Array(
    await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(`cadence-alert:${taskId}`),
    ),
  ).slice(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x80;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${
    hex.slice(16, 20)
  }-${hex.slice(20)}`;
}

async function ler<T>(
  consulta: PromiseLike<{ data: T; error: { message?: string } | null }>,
): Promise<T> {
  const { data, error } = await consulta;
  if (error) throw new Error(error.message ?? "consulta_falhou");
  return data;
}

/**
 * Envia o alerta da regra de desfecho da tarefa. O chamador só informa a tarefa:
 * desfecho, regra, texto e destinatário saem do banco.
 * Devolve `null` quando a tarefa não existe ou o chamador não a enxerga.
 */
export async function enviarAlerta(
  deps: Dependencias,
  taskId: string,
): Promise<ResultadoAlerta | null> {
  const { usuario, servico } = deps;
  const agora = deps.agora ?? new Date();

  const tarefa = await ler<
    { prospect_cadence_id: string; call_result: string | null } | null
  >(
    usuario.from("cadence_tasks").select("prospect_cadence_id, call_result")
      .eq("id", taskId).maybeSingle(),
  );
  if (!tarefa) return null;
  const desfecho = tarefa.call_result;
  if (!desfecho) return { enviado: false, motivo: "sem_desfecho" };

  // Mesma escolha da RPC cadencia_reagendar_tentativa: a regra mais antiga do desfecho.
  const regras = await ler<
    {
      to_stage: string | null;
      push_template_id: string | null;
      email_template_id: string | null;
    }[]
  >(
    usuario.from("cadence_outcome_rules")
      .select("to_stage, push_template_id, email_template_id")
      .eq("outcome", desfecho).order("created_at").limit(1),
  );
  const regra = regras?.[0];
  if (!regra?.push_template_id && !regra?.email_template_id) {
    return { enviado: false, motivo: "sem_alerta_configurado" };
  }

  const templates = await ler<Template[]>(
    usuario.from("cadence_alert_templates")
      .select(
        "id, name, type, subject, content, start_time, end_time, days_of_week, timezone",
      )
      .in(
        "id",
        [regra.push_template_id, regra.email_template_id].filter(Boolean),
      ),
  );
  const doCanal = (id: string | null, tipo: string) =>
    templates?.find((t) => t.id === id && t.type === tipo);
  const push = doCanal(regra.push_template_id, "push");
  const email = doCanal(regra.email_template_id, "email");
  if (!push && !email) {
    return { enviado: false, motivo: "sem_alerta_configurado" };
  }

  const pushAgora = push && dentroDaJanela(push, agora) ? push : undefined;
  const emailAgora = email && dentroDaJanela(email, agora) ? email : undefined;
  const principal = pushAgora ?? emailAgora;
  if (!principal) return { enviado: false, motivo: "fora_da_janela" };

  const inscricao = await ler<
    {
      salesperson_id: string | null;
      sale_id: string | null;
      funnel_stage: string | null;
    } | null
  >(
    usuario.from("prospect_cadences").select(
      "salesperson_id, sale_id, funnel_stage",
    )
      .eq("id", tarefa.prospect_cadence_id).maybeSingle(),
  );
  const venda = inscricao?.sale_id
    ? await ler<
      {
        client_name: string;
        product_name: string;
        salesperson_id: string | null;
      } | null
    >(
      usuario.from("sales").select("client_name, product_name, salesperson_id")
        .eq("id", inscricao.sale_id).maybeSingle(),
    )
    : null;

  const vendedorId = inscricao?.salesperson_id ?? venda?.salesperson_id;
  const vendedor = vendedorId
    ? await ler<
      | {
        auth_user_id: string | null;
        email: string | null;
        is_active: boolean;
      }
      | null
    >(
      servico.from("salespeople").select("auth_user_id, email, is_active")
        .eq("id", vendedorId).maybeSingle(),
    )
    : null;
  if (!vendedor?.auth_user_id || !vendedor.is_active) {
    return { enviado: false, motivo: "sem_destinatario" };
  }

  const etapa = regra.to_stage || inscricao?.funnel_stage || "";
  const variaveis: Record<string, string> = {
    singu_lead_name: venda?.client_name ?? "Cliente",
    funnel_stage: ETAPAS[etapa] ?? etapa,
    trigger_name: DESFECHOS[desfecho] ?? desfecho,
    singu_preferred_service: venda?.product_name ?? "",
  };
  const preencher = (texto: string) =>
    texto.replace(
      /{{(\w+)}}/g,
      (original, nome) => variaveis[nome] ?? original,
    );
  const umaLinha = (texto: string) =>
    preencher(texto).replace(/\s+/g, " ").trim().slice(0, 200);
  // O assunto pode ser só uma variável sem valor; título vazio não passa na validação.
  const titulo = (t: Template) =>
    umaLinha((t.type === "email" && t.subject) || t.name) ||
    "Alerta de cadência";

  const [notificacao] = validateNotificationBatch([{
    id: await idDoAlerta(taskId),
    user_id: vendedor.auth_user_id,
    type: "cadence_alert",
    category: "sales",
    priority: "medium",
    title: titulo(principal),
    message: preencher(principal.content).slice(0, 2000),
    action_url: "/cadencias",
    metadata: {
      cadence_task_id: taskId,
      template_id: principal.id,
      outcome: desfecho,
    },
  }]);
  const { error: erroRegistro } = await servico.from("notifications")
    .insert(notificacao);
  if (erroRegistro) {
    if (erroRegistro.code === "23505") {
      return { enviado: false, motivo: "ja_enviado" };
    }
    throw new Error(erroRegistro.message ?? "notificacao_falhou");
  }

  const canais: NonNullable<ResultadoAlerta["canais"]> = {};
  if (push) {
    canais.push = pushAgora
      ? await deps.enviarPush(
        vendedor.auth_user_id,
        titulo(push),
        preencher(push.content),
        `cadence-alert-${taskId}`,
      )
      : "fora_da_janela";
  }
  if (email) {
    if (!emailAgora) canais.email = "fora_da_janela";
    else if (!vendedor.email) canais.email = "sem_email";
    else {
      canais.email = await deps.enviarEmail(
        vendedor.email,
        titulo(email),
        `<p>${escapeHtml(preencher(email.content)).replace(/\n/g, "<br>")}</p>`,
      );
    }
  }
  return { enviado: true, canais };
}
