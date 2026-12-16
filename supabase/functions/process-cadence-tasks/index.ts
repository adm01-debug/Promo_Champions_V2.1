import { getCorsHeaders } from "../_shared/cors.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import { withRequestId } from "../_shared/request-id.ts";
import { chunkedIn } from "../_shared/chunked-in.ts";
import { isInternalServiceRequest } from "../_shared/internal-service-auth.ts";
import { getUserClient, UnauthorizedError } from "../_shared/auth-client.ts";
import { isAuthorizedCronJob } from "../_shared/cron-job-auth.ts";
import { toBusinessDate } from "../_shared/business-date.ts";
import { lerConfigDp } from "../_shared/calendario-horas-uteis.ts";
import {
  agendarLote,
  andarDias,
  instanteDoToque,
  type LinhaSemAgenda,
  paraPassos,
} from "./agendamento.ts";
import { CALENDARIO_PADRAO } from "../_shared/calendario-horas-uteis.ts";
import {
  explicarBloqueio,
  horaLocalEmSaoPaulo,
  inicioDoDiaLocal,
  lerRegras,
  minutosDoDia,
  minutosParaProximaTentativa,
  motivoParaNaoEnviar,
} from "./frequencia.ts";

interface CadenceStep {
  action_type: string;
  title: string;
  template_content: string;
}

interface Client {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
}

interface Sale {
  id: string;
  client: Client | null;
  client_id: string | null;
  salesperson_id: string | null;
  salesperson: { auth_user_id: string | null } | null;
}

interface CadenceConfig {
  allowed_start: string | null;
  allowed_end: string | null;
  allowed_weekdays: number[] | null;
}

interface ProspectCadence {
  id: string;
  status: string;
  sale: Sale | null;
  cadence: CadenceConfig | null;
}

interface CadenceTask {
  id: string;
  cadence_step: CadenceStep | null;
  prospect_cadence: ProspectCadence | null;
}

const DIAS_PADRAO_MOTOR: readonly number[] = [1, 2, 3, 4, 5];

function diaDaSemanaIso(dataIso: string): number {
  const d = new Date(`${dataIso}T00:00:00Z`).getUTCDay();
  return d === 0 ? 7 : d;
}

/**
 * Janela de envio da cadência (`allowed_start`/`allowed_end`/`allowed_weekdays`).
 * Fora dela o toque volta para a fila com a abertura do próximo dia permitido.
 * A hora exata conta o feriado na rodada seguinte (o kit do DP está na agenda,
 * aqui só se evita mandar fora da janela).
 */
function proximoInstanteDaJanela(cfg: CadenceConfig | null, agora: Date): string | null {
  const dias = cfg?.allowed_weekdays?.length ? cfg.allowed_weekdays : DIAS_PADRAO_MOTOR;
  const abertura = (cfg?.allowed_start ?? "08:00").slice(0, 5);
  const fechamento = (cfg?.allowed_end ?? "18:00").slice(0, 5);
  const hoje = toBusinessDate(agora);
  const permitidoHoje = dias.includes(diaDaSemanaIso(hoje));
  const minutosAgora = minutosDoDia(horaLocalEmSaoPaulo(agora));
  const minutosAbertura = minutosDoDia(abertura);
  const minutosFechamento = minutosDoDia(fechamento);
  if (minutosAgora === null || minutosAbertura === null || minutosFechamento === null) return null;

  if (permitidoHoje && minutosAgora < minutosAbertura) {
    return instanteDoToque(hoje, abertura).toISOString();
  }
  const alvo = permitidoHoje
    ? andarDias(hoje, 1, CALENDARIO_PADRAO, dias)
    : andarDias(hoje, 0, CALENDARIO_PADRAO, dias);
  return alvo ? instanteDoToque(alvo, abertura).toISOString() : null;
}

function foraDaJanelaDaCadencia(cfg: CadenceConfig | null, agora: Date): boolean {
  if (!cfg) return false;
  const dias = cfg.allowed_weekdays?.length ? cfg.allowed_weekdays : DIAS_PADRAO_MOTOR;
  if (!dias.includes(diaDaSemanaIso(toBusinessDate(agora)))) return true;
  const minutosAgora = minutosDoDia(horaLocalEmSaoPaulo(agora));
  const minutosAbertura = minutosDoDia((cfg.allowed_start ?? "08:00").slice(0, 5));
  const minutosFechamento = minutosDoDia((cfg.allowed_end ?? "18:00").slice(0, 5));
  if (minutosAgora === null || minutosAbertura === null || minutosFechamento === null) return false;
  return minutosAgora < minutosAbertura || minutosAgora >= minutosFechamento;
}

Deno.serve(withRequestId("process-cadence-tasks", async (req, ctx) => {
  const responseCorsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: responseCorsHeaders });
  }
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ ok: false, error: "method_not_allowed" }), {
      status: 405, headers: { ...responseCorsHeaders, "Content-Type": "application/json" },
    });
  }
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    ctx.log("error", "environment_not_configured");
    return new Response(JSON.stringify({ ok: false, error: "service_not_configured" }), {
      status: 503, headers: { ...responseCorsHeaders, "Content-Type": "application/json" },
    });
  }

  if (
    !isInternalServiceRequest(req) &&
    !(await isAuthorizedCronJob(
      req,
      createClient(supabaseUrl, serviceRoleKey),
    ))
  ) {
    try {
      const caller = await getUserClient(req);
      const { data: isAdminOrManager, error } = await caller.client.rpc(
        "is_admin_or_manager" as never,
        { _user_id: caller.userId } as never,
      );
      if (error) throw error;
      if (!isAdminOrManager) {
        return new Response(JSON.stringify({ ok: false, error: "forbidden" }), {
          status: 403, headers: { ...responseCorsHeaders, "Content-Type": "application/json" },
        });
      }
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        return new Response(JSON.stringify({ ok: false, error: "unauthorized" }), {
          status: 401, headers: { ...responseCorsHeaders, "Content-Type": "application/json" },
        });
      }
      ctx.log("error", "authorization_failed", {
        error: error instanceof Error ? error.message : String(error),
      });
      return new Response(JSON.stringify({ ok: false, error: "authorization_unavailable" }), {
        status: 503, headers: { ...responseCorsHeaders, "Content-Type": "application/json" },
      });
    }
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);

  try {
    // ── RB-043: antes de reivindicar, para as cadências que venceram (RN-05)
    //    e agenda os passos em horas úteis. Falha aqui não derruba o envio.
    let encerradas = 0;
    const { data: puladas, error: encerrarErr } = await supabase.rpc(
      "encerrar_cadencias_no_prazo",
    );
    if (encerrarErr) {
      ctx.log("error", "encerrar_cadencias_falhou", { error: encerrarErr.message });
    } else {
      encerradas = Number(puladas ?? 0);
    }

    let agendadas = 0;
    try {
      const { data: semAgenda, error: semAgendaErr } = await supabase
        .from("cadence_tasks")
        .select(
          "id, cadence_step:cadence_steps!inner(offset_hours, day_number, ancora, dias_uteis, horas_uteis, step_order), " +
            "prospect_cadence:prospect_cadences!inner(id, started_at, status, " +
            "quote:quotes(valid_until), cadence:cadences(allowed_start, allowed_weekdays))",
        )
        .eq("status", "pending")
        .is("scheduled_at", null)
        .eq("prospect_cadence.status", "active")
        .limit(200);
      if (semAgendaErr) throw semAgendaErr;
      const passos = paraPassos((semAgenda ?? []) as unknown as LinhaSemAgenda[]);
      if (passos.length > 0) {
        const { agenda, fonte } = await agendarLote(passos, lerConfigDp((k) => Deno.env.get(k)));
        const gravados = await Promise.all(agenda.map((item) =>
          supabase.from("cadence_tasks")
            .update({ scheduled_at: item.scheduled_at, scheduled_date: item.scheduled_date })
            .eq("id", item.id)
            .is("scheduled_at", null)
            .select("id")
        ));
        for (const r of gravados) {
          if (r.error) ctx.log("error", "agendar_passo_falhou", { error: r.error.message });
          else agendadas += r.data?.length ?? 0;
        }
        ctx.log("info", "passos_agendados", { agendadas, fonte_calendario: fonte });
      }
    } catch (e) {
      // DP configurado e fora do ar: espera a próxima rodada em vez de agendar
      // ignorando feriado.
      ctx.log("error", "agendar_horas_uteis_falhou", {
        error: e instanceof Error ? e.message : String(e),
      });
    }

    const today = toBusinessDate();

    // ── Atomic claim: flip status → 'processing' in a single UPDATE, return
    //    only the rows WE changed. This prevents duplicate sends when two
    //    invocations race (CWE-362).
    //    The WHERE also filters by prospect_cadences.status = 'active'
    //    so paused/cancelled cadences are never executed (CRITICAL #5 fix).
    const { data: claimedRows, error: claimErr } = await supabase.rpc(
      "claim_pending_cadence_tasks",
      { p_today: today, p_limit: 20 },
    );

    if (claimErr) throw claimErr;

    // A RPC e RETURNS TABLE(task_id uuid): o PostgREST devolve [{ task_id }], nao
    // uma lista de uuid. chunkedIn espera string[] e `.in("id", [{...}])` montaria
    // `id=in.([object Object])`. Como `.rpc()` sem tipo gerado volta como any, o
    // deno check nao reclamava. Aceita as duas formas para nao depender do shape.
    const claimedIds: string[] =
      ((claimedRows ?? []) as Array<string | { task_id?: string }>)
        .map((row) => (typeof row === "string" ? row : row?.task_id))
        .filter((id): id is string => typeof id === "string" && id.length > 0);

    if (claimedIds.length === 0) {
      return new Response(
        JSON.stringify({ ok: true, processed: 0, results: [], agendadas, encerradas }),
        { headers: { ...responseCorsHeaders, "Content-Type": "application/json" }, status: 200 },
      );
    }

    // Fetch full task data for the claimed IDs only
    const tasks = await chunkedIn<CadenceTask>(
      claimedIds,
      (chunk) => supabase
        .from("cadence_tasks")
        .select(`
          *,
          cadence_step:cadence_steps(*),
          prospect_cadence:prospect_cadences(
            *,
            cadence:cadences(allowed_start, allowed_end, allowed_weekdays),
            sale:sales(*, client:clients(*), salesperson:salespeople!sales_salesperson_id_fkey(auth_user_id))
          )
        `)
        .in("id", chunk),
      { parallel: true, label: "process-cadence-tasks.tasks" },
    );

    const results = [];
    const now = new Date().toISOString();
    const agora = new Date(now);

    // ── Regras de frequência do vendedor (`salesperson_preferences.contact_rules`).
    //    A tela Cadências > Regras de Frequência salvava o campo, mas o motor nunca
    //    leu: janela silenciosa, teto diário e intervalo mínimo não valiam nada.
    //    Qualquer falha aqui libera o envio (fail-open) — a cadência não pode parar
    //    por causa de uma consulta de preferência.
    const horaLocal = horaLocalEmSaoPaulo(agora);
    const regrasPorVendedor = new Map<string, ReturnType<typeof lerRegras>>();
    const mensagensHojePorVendedor = new Map<string, number>();
    const ultimoEnvioPorCliente = new Map<string, string>();
    // Remetente do e-mail: o cliente tem de ver quem escreveu e responder para
    // ele. O e-mail do vendedor é o cadastro do colaborador (dado do DP), lido
    // aqui só para o cabeçalho; o envio continua no domínio verificado.
    const remetentePorVendedor = new Map<string, { email: string; nome: string }>();
    try {
      const vendedorIds = [
        ...new Set(
          (tasks || [])
            .map((t) => t.prospect_cadence?.sale?.salesperson_id)
            .filter((id): id is string => !!id),
        ),
      ];
      if (vendedorIds.length > 0) {
        try {
          const vendedores = await chunkedIn<{ id: string; name: string | null; email: string | null }>(
            vendedorIds,
            (chunk) => supabase
              .from("salespeople")
              .select("id, name, email")
              .in("id", chunk),
            { parallel: true, label: "process-cadence-tasks.remetentes" },
          );
          for (const v of vendedores) {
            const email = (v.email ?? "").trim();
            if (email) {
              remetentePorVendedor.set(v.id, { email, nome: (v.name ?? "").trim() });
            }
          }
        } catch (error) {
          // Sem o cadastro não se inventa remetente: o toque sai como antes,
          // mas a falha fica registrada.
          ctx.log("warn", "remetente_do_vendedor_indisponivel", {
            error: error instanceof Error ? error.message : String(error),
          });
        }
        const prefs = await chunkedIn<{ salesperson_id: string; contact_rules: unknown }>(
          vendedorIds,
          (chunk) => supabase
            .from("salesperson_preferences")
            .select("salesperson_id, contact_rules")
            .in("salesperson_id", chunk),
          { parallel: true, label: "process-cadence-tasks.prefs" },
        );
        for (const p of prefs) {
          regrasPorVendedor.set(p.salesperson_id, lerRegras(p.contact_rules));
        }

        // Sete dias cobrem o teto diário (hoje) e o intervalo mínimo entre envios
        // ao mesmo contato, com folga para quem configure um intervalo longo.
        const desde = new Date(inicioDoDiaLocal(agora).getTime() - 6 * 86_400_000).toISOString();
        const envios = await chunkedIn<{
          completed_at: string | null;
          prospect_cadence: Array<{ sale: Array<{ salesperson_id: string | null; client_id: string | null }> }> | null;
        }>(
          vendedorIds,
          (chunk) => supabase
            .from("cadence_tasks")
            .select(
              "completed_at, prospect_cadence:prospect_cadences!inner(sale:sales!inner(salesperson_id, client_id))",
            )
            .eq("status", "completed")
            .gte("completed_at", desde)
            .in("prospect_cadence.sale.salesperson_id", chunk)
            .limit(5000),
          { parallel: true, label: "process-cadence-tasks.envios" },
        );
        const inicioHoje = inicioDoDiaLocal(agora).toISOString();
        for (const envio of envios) {
          const quando = envio.completed_at;
          const sale = envio.prospect_cadence?.[0]?.sale?.[0];
          const vendedor = sale?.salesperson_id;
          const cliente = sale?.client_id;
          if (!quando) continue;
          if (vendedor && quando >= inicioHoje) {
            mensagensHojePorVendedor.set(vendedor, (mensagensHojePorVendedor.get(vendedor) ?? 0) + 1);
          }
          if (cliente) {
            const anterior = ultimoEnvioPorCliente.get(cliente);
            if (!anterior || quando > anterior) ultimoEnvioPorCliente.set(cliente, quando);
          }
        }
      }
    } catch (e) {
      console.warn("process-cadence-tasks: regras de frequência indisponíveis", e);
      regrasPorVendedor.clear();
    }

    interface FalhaDeEnvio {
      taskId: string;
      vendedorId: string | null;
      sale: Sale | null;
      client: Client;
      step: { title: string; action_type: string };
      erro: unknown;
    }

    /**
     * Falha de envio não pode morrer num `status='failed'` que ninguém abre:
     * abre uma tarefa para o vendedor resolver e devolve a nota gravada no toque.
     */
<<<<<<< HEAD
    async function registrarFalhaVisivel(falha: FalhaDeEnvio): Promise<string> {
=======
    const registrarFalhaVisivel = async (falha: FalhaDeEnvio): Promise<string> => {
>>>>>>> origin/main
      const erro = falha.erro instanceof Error ? falha.erro.message : String(falha.erro ?? "envio_falhou");
      const nota = `Falha ao enviar ${falha.step.action_type}: ${erro}`;
      if (!falha.vendedorId) return nota;

      try {
        const { data, error } = await supabase
          .from("tasks")
          .insert({
            title: `Cadência: falha ao enviar ${falha.step.action_type === "email" ? "e-mail" : "WhatsApp"}`,
            description:
              `O toque "${falha.step.title}" não saiu para ${falha.client.name ?? "o cliente"}.\n` +
              `Erro: ${erro}\n` +
              `Cliente ID: ${falha.client.id}`,
            salesperson_id: falha.vendedorId,
            sale_id: falha.sale?.id ?? null,
            client_id: falha.client.id,
            priority: "high",
            task_type: "follow_up",
            due_date: toBusinessDate(new Date()),
          })
          .select("id")
          .single();
        if (error) return `${nota} (não foi possível abrir tarefa: ${error.message})`;
        return `${nota} Tarefa aberta para o vendedor (${data?.id ?? "sem id"}).`;
      } catch (e) {
        return `${nota} (não foi possível abrir tarefa: ${e instanceof Error ? e.message : String(e)})`;
      }
<<<<<<< HEAD
    }
=======
    };
>>>>>>> origin/main

    interface TaskOutcome {
      id: string;
      status: "completed" | "failed" | "skipped" | "pending";
      notes: string;
      /** Quando o bloqueio e temporal: instante em que a tarefa pode rodar de novo. */
      nextAt?: string;
    }
    const taskOutcomes: TaskOutcome[] = [];

    // Phase 1: sequential external calls (email/whatsapp ordering + rate limits)
    for (const task of tasks || []) {
      const step = task.cadence_step;
      const prospectCadence = task.prospect_cadence;
      const sale = prospectCadence?.sale;
      const client = sale?.client;
      const ownerId = sale?.salesperson?.auth_user_id;

      // Guard: only proceed if the cadence is still active
      // (status could have changed between claim and fetch)
      if (prospectCadence?.status !== "active") {
        taskOutcomes.push({ id: task.id, status: "skipped", notes: "Cadence is not active." });
        results.push({ task_id: task.id, status: "skipped", reason: "cadence_inactive" });
        continue;
      }

      // Parada de negócio: ganhou/perdeu/descadastrou/pediu para parar.
      // A função também pausa a inscrição; aqui o toque é descartado com o motivo.
      try {
        const { data: motivoParada, error: motivoErr } = await supabase.rpc("cadencia_motivo_de_parada", {
          _prospect_cadence_id: prospectCadence.id,
        });
        if (motivoErr) {
          console.warn("process-cadence-tasks: motivo de parada indisponível", motivoErr.message);
        } else if (motivoParada) {
          if (["ganhou", "perdeu", "descadastrou"].includes(String(motivoParada))) {
            const { error: pararErr } = await supabase.rpc("cadencia_parar_por_motivo", {
              _prospect_cadence_id: prospectCadence.id,
              _motivo: String(motivoParada),
            });
            if (pararErr) {
              console.warn("process-cadence-tasks: falha ao encerrar inscrição", pararErr.message);
            }
          }
          taskOutcomes.push({
            id: task.id,
            status: "skipped",
            notes: `Cadência encerrada: ${String(motivoParada)}.`,
          });
          results.push({ task_id: task.id, status: "skipped", reason: String(motivoParada) });
          continue;
        }
      } catch (e) {
        console.warn("process-cadence-tasks: motivo de parada falhou", e);
      }

      if (foraDaJanelaDaCadencia(prospectCadence.cadence, agora)) {
        const quando = proximoInstanteDaJanela(prospectCadence.cadence, agora);
        if (quando) {
          taskOutcomes.push({
            id: task.id,
            status: "pending",
            notes: `Fora da janela de envio da cadência. Reagendada para ${quando}.`,
            nextAt: quando,
          });
          results.push({ task_id: task.id, status: "reagendado", reason: "fora_da_janela_da_cadencia" });
          continue;
        }
      }

      if (!client || !step) {
        taskOutcomes.push({ id: task.id, status: "failed", notes: "Missing client or step info." });
        results.push({ task_id: task.id, status: "error", error: "Missing client or step info" });
        continue;
      }

      const vendedorId = sale?.salesperson_id ?? null;
      const regras = vendedorId ? regrasPorVendedor.get(vendedorId) : undefined;
      if (regras && vendedorId) {
        const ultimo = sale.client_id ? ultimoEnvioPorCliente.get(sale.client_id) : undefined;
        const minutosDesdeUltimoEnvio = ultimo
          ? Math.floor((agora.getTime() - new Date(ultimo).getTime()) / 60_000)
          : null;
        const motivo = motivoParaNaoEnviar({
          regras,
          horaLocal,
          mensagensHoje: mensagensHojePorVendedor.get(vendedorId) ?? 0,
          minutosDesdeUltimoEnvio,
        });
        if (motivo) {
          // D059: janela silenciosa, teto do dia e intervalo minimo sao bloqueios
          // temporais. Marcar `skipped` descartava a mensagem para sempre, porque
          // o claim so enxerga `pending`. Volta para `pending` com a hora em que
          // o envio passa a ser permitido.
          const esperaMin = minutosParaProximaTentativa(motivo, {
            regras,
            horaLocal,
            minutosDesdeUltimoEnvio,
          });
          const reagendadaPara = new Date(agora.getTime() + esperaMin * 60_000).toISOString();
          taskOutcomes.push({
            id: task.id,
            status: "pending",
            notes: `${explicarBloqueio(motivo, regras)} Reagendada para ${reagendadaPara}.`,
            nextAt: reagendadaPara,
          });
          results.push({
            task_id: task.id,
            status: "reagendado",
            reason: motivo,
            retry_em_minutos: esperaMin,
          });
          continue;
        }
      }

      try {
        let sent = false;
        let sendError: unknown = null;

        if (step.action_type === "email" && client.email && step.template_content.trim()) {
          const remetente = vendedorId ? remetentePorVendedor.get(vendedorId) : undefined;
          const { data: emailData, error: emailErr } = await supabase.functions.invoke("send-transactional-email", {
            body: {
              to: client.email,
              subject: step.title,
              text: step.template_content,
              purpose: "outreach",
              ...(remetente ? { replyTo: remetente.email } : {}),
              ...(remetente?.nome ? { fromName: remetente.nome } : {}),
            },
          });
          const result = emailData as { ok?: boolean; error?: string } | null;
          if (!emailErr && result?.ok) sent = true;
          else sendError = emailErr ?? new Error(result?.error ?? "transactional_email_failed");
        } else if (step.action_type === "whatsapp" && client.phone && ownerId) {
          const { data: waData, error: waErr } = await supabase.functions.invoke("send-multichannel-message", {
            body: {
              ownerId,
              channel: "whatsapp",
              to: client.phone,
              body: step.template_content,
            },
          });
          const result = waData as { ok?: boolean; error?: string } | null;
          if (!waErr && result?.ok) sent = true;
          else sendError = waErr ?? new Error(result?.error ?? "multichannel_send_failed");
        } else {
          // No action for this step type / missing phone — mark as skipped
          taskOutcomes.push({ id: task.id, status: "skipped", notes: "No eligible action for step type." });
          results.push({ task_id: task.id, status: "skipped" });
          continue;
        }

        if (sent) {
          // O próximo passo do mesmo lote já enxerga este envio (teto e intervalo).
          if (vendedorId) {
            mensagensHojePorVendedor.set(vendedorId, (mensagensHojePorVendedor.get(vendedorId) ?? 0) + 1);
          }
          if (sale.client_id) ultimoEnvioPorCliente.set(sale.client_id, new Date().toISOString());
          taskOutcomes.push({ id: task.id, status: "completed", notes: "Executado automaticamente pelo motor de cadência." });
          results.push({ task_id: task.id, status: "success" });
        } else {
          taskOutcomes.push({
            id: task.id,
            status: "failed",
            notes: await registrarFalhaVisivel({
              taskId: task.id,
              vendedorId,
              sale,
              client,
              step,
              erro: sendError,
            }),
          });
          results.push({
            task_id: task.id,
            status: "failed",
            error: sendError instanceof Error ? sendError.message : "Send failed",
          });
        }
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        taskOutcomes.push({ id: task.id, status: "failed", notes: msg });
        results.push({ task_id: task.id, status: "error", error: msg });
      }
    }

    // Phase 2: batch DB updates — parallelize all task status writes
    const completedIds = taskOutcomes.filter(o => o.status === "completed").map(o => o.id);
    const nonCompletedOps = taskOutcomes.filter(o => o.status !== "completed");
    await Promise.all([
      completedIds.length > 0
        ? chunkedIn<{ id: string }>(
            completedIds,
            (chunk) => supabase.from("cadence_tasks").update({
              status: "completed",
              completed_at: now,
              notes: "Executado automaticamente pelo motor de cadência.",
            }).in("id", chunk).select("id"),
            { parallel: false, label: "process-cadence-tasks.update-completed" },
          )
        : Promise.resolve([]),
      ...nonCompletedOps.map(o =>
        supabase.from("cadence_tasks").update({
          status: o.status,
          notes: o.notes,
          ...(o.nextAt ? { scheduled_at: o.nextAt } : {}),
        }).eq("id", o.id)
      ),
    ]);

    return new Response(
      JSON.stringify({ ok: true, processed: tasks.length, results, agendadas, encerradas }),
      { headers: { ...responseCorsHeaders, "Content-Type": "application/json" }, status: 200 },
    );
  } catch (error) {
    console.error('process-cadence-tasks error:', error);
    const msg = error instanceof Error ? error.message : String(error);
    return new Response(
      JSON.stringify({ ok: false, error: msg }),
      { headers: { ...responseCorsHeaders, "Content-Type": "application/json" }, status: 500 },
    );
  }
}));
