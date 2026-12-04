import { getCorsHeaders } from "../_shared/cors.ts";
import { isAuthorizedCronRequest } from "../_shared/cron-request-auth.ts";
import { withRequestId } from "../_shared/request-id.ts";
import { chunkedIn } from "../_shared/chunked-in.ts";
import { partitionNotificationBatch } from "../_shared/notification-categories.ts";
import { toBusinessDate, toBusinessMonth } from "../_shared/business-date.ts";
import {
  getServiceClient,
  getUserClient,
  UnauthorizedError,
} from "../_shared/auth-client.ts";
import { buildQbrAgendaEvent, QBR_EVENT_TYPE, QBR_TITLE_PREFIX } from "./agenda-event.ts";


Deno.serve(withRequestId("qbr-scheduler", async (req, _ctx) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    // Agenda QBRs e cria eventos/notificações de todos os vendedores —
    // exige JWT de usuário com papel admin/manager.
    // SEC: job interno do pg_cron (service_role ou X-Cron-Secret) roda sem
    // usuario logado. Antes desta checagem o cron so poderia rodar com JWT
    // de admin, o que nenhum agendador fornece.
    let authorizedByCron = false;
    try {
      authorizedByCron = await isAuthorizedCronRequest(req, async () => {
        const { data, error } = await getServiceClient(
          "le o segredo de cron em _internal_secrets",
        )
          .from("_internal_secrets")
          .select("value")
          .eq("key", "coaching_cron_secret")
          .maybeSingle();
        if (error) throw error;
        return (data as { value?: string | null } | null)?.value;
      });
    } catch (authError) {
      console.error("qbr-scheduler cron authorization unavailable:", authError);
      return new Response(JSON.stringify({ error: "authorization_unavailable" }), {
        status: 503,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!authorizedByCron) {
      let caller;
      try {
        caller = await getUserClient(req);
      } catch (error) {
        if (error instanceof UnauthorizedError) {
          return new Response(JSON.stringify({ error: "unauthorized" }), {
            status: 401,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        throw error;
      }
      const { data: isPrivileged, error: roleError } = await caller.client.rpc(
        "is_admin_or_manager" as never,
        { _user_id: caller.userId } as never,
      );
      if (roleError) throw roleError;
      if (!isPrivileged) {
        return new Response(JSON.stringify({ error: "forbidden" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    // Bypass de RLS necessário: agenda QBRs e notifica todos os owners.
    const supabase = getServiceClient(
      "agendamento de QBRs cobre schedules e owners de toda a equipe",
    );
    const body = await req.json().catch(() => ({}));
    const action = body.action ?? "schedule_and_create_events";

    // 1) Recompute next_qbr_at for all active schedules
    const { data: rolled, error: rollErr } = await supabase.rpc("schedule_next_qbrs");
    if (rollErr) throw rollErr;

    if (action === "schedule_only") {
      return new Response(JSON.stringify({ ok: true, schedules_updated: rolled }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 2) Find QBRs scheduled within the next 30 days that don't have an agenda event yet
    const today = toBusinessDate();
    const horizon = toBusinessDate(Date.now() + 30 * 86400000);
    const { data: schedules } = await supabase
      .from("qbr_schedule")
      .select("id, account_id, owner_salesperson_id, next_qbr_at, frequency")
      .eq("is_active", true)
      .eq("auto_generate", true)
      .not("next_qbr_at", "is", null)
      .lte("next_qbr_at", horizon)
      .gte("next_qbr_at", today)
      .limit(200);

    let eventsCreated = 0;
    let notificationsCreated = 0;

    const active = (schedules ?? []).filter((s) => s.owner_salesperson_id);
    if (active.length === 0) {
      return new Response(
        JSON.stringify({ ok: true, schedules_updated: rolled, upcoming_qbrs: 0, events_created: 0, notifications_created: 0 }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Pre-fetch accounts and salespeople in parallel — eliminates 2 DB calls per schedule row
    const accountIds = [...new Set(active.map((s) => s.account_id))];
    const spIds = [...new Set(active.map((s) => s.owner_salesperson_id))];
    const [accountRows, spRows, existingEvents] = await Promise.all([
      chunkedIn<{ id: string; name: string }>(
        accountIds,
        (chunk) => supabase.from("accounts").select("id, name").in("id", chunk),
        { parallel: true, label: "qbr-scheduler.accounts" },
      ),
      chunkedIn<{ id: string; auth_user_id: string | null }>(
        spIds,
        (chunk) => supabase.from("salespeople").select("id, auth_user_id").in("id", chunk),
        { parallel: true, label: "qbr-scheduler.salespeople" },
      ),
      chunkedIn<{ salesperson_id: string; scheduled_at: string }>(
        spIds,
        (chunk) => supabase
          .from("agenda_events")
          .select("salesperson_id, scheduled_at")
          .in("salesperson_id", chunk)
          .eq("event_type", QBR_EVENT_TYPE)
          .like("title", `${QBR_TITLE_PREFIX}%`)
          .gte("scheduled_at", `${today}T00:00:00Z`)
          .lte("scheduled_at", `${horizon}T23:59:59Z`)
          .limit(active.length * 3),
        { parallel: true, label: "qbr-scheduler.existing-events" },
      ),
    ]);

    const accountNameById = new Map(accountRows.map((a) => [a.id, a.name]));
    const authUserById = new Map(spRows.map((sp) => [sp.id, sp.auth_user_id]));

    // Build dedup set: "salesperson_id:YYYY-MM" — one QBR per salesperson per calendar month
    const existingQbrKeys = new Set(
      existingEvents.map((e) => {
        const month = toBusinessMonth(e.scheduled_at); // "YYYY-MM"
        return `${e.salesperson_id}:${month}`;
      })
    );

    const eventRows: Array<Record<string, unknown>> = [];
    const notifRows: Array<Record<string, unknown>> = [];

    for (const s of active) {
      const accountName = accountNameById.get(s.account_id) ?? "Conta";
      const month = toBusinessMonth(s.next_qbr_at as string);
      const dedupKey = `${s.owner_salesperson_id}:${month}`;
      if (existingQbrKeys.has(dedupKey)) continue;
      existingQbrKeys.add(dedupKey); // prevent duplicates within same run

      eventRows.push(buildQbrAgendaEvent(s, accountName));

      const authUserId = authUserById.get(s.owner_salesperson_id);
      if (authUserId) {
        notifRows.push({
          user_id: authUserId,
          type: "qbr_scheduled",
          title: `QBR agendada: ${accountName}`,
          message: `Próxima revisão executiva em ${s.next_qbr_at}. Prepare deck e métricas.`,
          category: "team",
          priority: "medium",
          metadata: { account_id: s.account_id, qbr_date: s.next_qbr_at },
        });
      }
    }

    // Guard: separa linhas com category/priority/UUID inválidos (não derruba o batch).
    const { valid: safeNotifRows, invalid: invalidNotifRows } = partitionNotificationBatch(notifRows);
    if (invalidNotifRows.length > 0) {
      console.warn("[qbr-scheduler] notifications_invalid", { count: invalidNotifRows.length, samples: invalidNotifRows.slice(0, 3).map(i => i.reason) });
    }

    // Eventos primeiro: se o insert falhar, devolve o erro (500) antes de notificar,
    // em vez de responder ok com 0 eventos e deixar alertas sem evento na agenda.
    if (eventRows.length > 0) {
      const { error: evError } = await supabase.from("agenda_events").insert(eventRows);
      // PostgrestError chega como objeto simples: embrulha para o catch devolver a mensagem.
      if (evError) throw new Error(`agenda_events: ${evError.message}`);
      eventsCreated = eventRows.length;
    }
    const notifResult = safeNotifRows.length > 0
      ? await supabase.from("notifications").insert(safeNotifRows)
      : { error: null };
    if (!notifResult.error) notificationsCreated = safeNotifRows.length;

    return new Response(
      JSON.stringify({
        ok: true,
        schedules_updated: rolled,
        upcoming_qbrs: schedules?.length ?? 0,
        events_created: eventsCreated,
        notifications_created: notificationsCreated,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    console.error('qbr-scheduler error:', err);
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : "unknown" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
}));
