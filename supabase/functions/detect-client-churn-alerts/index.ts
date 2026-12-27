// Detects clients that crossed the churn threshold and creates notifications
// for the responsible salesperson. Idempotent within cooldown window.
import { createClient } from 'npm:@supabase/supabase-js@2.49.4';
import { getUserClient, UnauthorizedError } from '../_shared/auth-client.ts';
import { getCorsHeaders } from '../_shared/cors.ts';
import {
  isExpectedSharedSecret,
  isInternalServiceRequest,
} from '../_shared/internal-service-auth.ts';
import {
  partitionNotificationBatch,
  type NotificationPriority,
} from '../_shared/notification-categories.ts';
import { withRequestId } from '../_shared/request-id.ts';
import { chunkedIn } from '../_shared/chunked-in.ts';
import { errorEnvelope, type ErrorCode } from '../_shared/http-envelope.ts';

type Level = 'low' | 'medium' | 'high' | 'critical';
const LEVEL_RANK: Record<Level, number> = { low: 0, medium: 1, high: 2, critical: 3 };
const RATIO_THRESHOLDS: Record<Exclude<Level, 'low'>, number> = {
  medium: 1.3,
  high: 2,
  critical: 3,
};
const ABSOLUTE_THRESHOLDS: Record<Exclude<Level, 'low'>, number> = {
  medium: 30,
  high: 60,
  critical: 120,
};

interface AlertRow {
  salesperson_id: string;
  client_name: string;
  client_ids: Set<string>;
  days_since: number;
  level: Level;
  expected_interval_days: number;
  threshold_days: number;
}

interface OpenTask {
  salesperson_id: string;
  client_id: string | null;
  title: string;
  clients?: { name: string | null } | null;
  sales?: { client_id: string | null; client_name: string | null } | null;
}

/** Mesma normalização para agrupar vendas e para reconhecer o cliente de uma tarefa. */
function chaveCliente(nome: string): string {
  return nome.trim().toLowerCase();
}

/** Nome do cliente como palavra inteira no título ("Ana" não casa com "Analisar"). */
function citaCliente(title: string, clientName: string): boolean {
  const nome = clientName.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (!nome) return false;
  return new RegExp(`(?<![\\p{L}\\p{N}])${nome}(?![\\p{L}\\p{N}])`, 'iu').test(title);
}

/** A tarefa é do cliente se o cadastro, a venda ligada ou o título apontam para ele. */
function tarefaDoCliente(
  task: OpenTask,
  alert: Pick<AlertRow, 'client_ids' | 'client_name'>
): boolean {
  const nome = chaveCliente(alert.client_name);
  return (
    [task.client_id, task.sales?.client_id].some(
      id => !!id && alert.client_ids.has(id)
    ) ||
    [task.clients?.name, task.sales?.client_name].some(
      n => !!n && chaveCliente(n) === nome
    ) ||
    citaCliente(task.title, alert.client_name)
  );
}

async function isAdminOrManagerRequest(req: Request): Promise<boolean> {
  const caller = await getUserClient(req);
  const { data, error } = await caller.client.rpc(
    'is_admin_or_manager' as never,
    { _user_id: caller.userId } as never
  );
  if (error) throw error;
  return Boolean(data);
}

async function isCronSecretRequest(
  req: Request,
  supabaseUrl: string,
  serviceRoleKey: string
): Promise<boolean> {
  const provided = req.headers.get('X-Cron-Secret');
  if (!provided) return false;

  const admin = createClient(supabaseUrl, serviceRoleKey);
  const { data, error } = await admin
    .from('_internal_secrets')
    .select('value')
    .eq('key', 'coaching_cron_secret')
    .maybeSingle();
  if (error) {
    console.error('detect-client-churn-alerts cron secret lookup failed:', error.message);
    return false;
  }

  const expected = (data as { value?: string | null } | null)?.value;
  return isExpectedSharedSecret(provided, expected);
}

function dayDiff(from: Date, to: Date): number {
  return Math.floor((to.getTime() - from.getTime()) / 86400000);
}

function computeLevel(daysSince: number, expectedInterval: number | null): Level {
  if (!expectedInterval || expectedInterval <= 0) {
    if (daysSince >= ABSOLUTE_THRESHOLDS.critical) return 'critical';
    if (daysSince >= ABSOLUTE_THRESHOLDS.high) return 'high';
    if (daysSince >= ABSOLUTE_THRESHOLDS.medium) return 'medium';
    return 'low';
  }
  const ratio = daysSince / expectedInterval;
  if (ratio >= RATIO_THRESHOLDS.critical) return 'critical';
  if (ratio >= RATIO_THRESHOLDS.high) return 'high';
  if (ratio >= RATIO_THRESHOLDS.medium) return 'medium';
  return 'low';
}

function thresholdDaysFor(level: Level, expectedInterval: number | null): number {
  if (level === 'low') return 0;
  if (expectedInterval && expectedInterval > 0) {
    return Math.round(expectedInterval * RATIO_THRESHOLDS[level]);
  }
  return ABSOLUTE_THRESHOLDS[level];
}

Deno.serve(withRequestId('detect-client-churn-alerts', async (req, ctx) => {
  const log = ctx.log;
  const responseCorsHeaders = getCorsHeaders(req);
  // O envelope padrão usa CORS estático; aqui mantém o da allowlist.
  const fail = (code: ErrorCode, message: string, status?: number) => {
    const res = errorEnvelope(code, message, { status, requestId: ctx.requestId });
    for (const [k, v] of Object.entries(responseCorsHeaders)) res.headers.set(k, v);
    return res;
  };

  if (req.method === 'OPTIONS')
    return new Response('ok', { headers: responseCorsHeaders });
  if (req.method !== 'POST') return fail('BAD_REQUEST', 'method_not_allowed', 405);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceRoleKey) {
    log('error', 'service_credentials_missing');
    return fail('INTERNAL_ERROR', 'service_not_configured', 503);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);
  const isInternal =
    isInternalServiceRequest(req) ||
    (await isCronSecretRequest(req, supabaseUrl, serviceRoleKey));
  if (!isInternal) {
    try {
      if (!(await isAdminOrManagerRequest(req))) {
        return fail('FORBIDDEN', 'forbidden');
      }
    } catch (error) {
      if (error instanceof UnauthorizedError) return fail('UNAUTHORIZED', 'unauthorized');
      log('error', 'authorization_failed');
      return fail('INTERNAL_ERROR', 'authorization_unavailable', 503);
    }
  }

  try {
    const { data: settings } = await supabase
      .from('churn_alert_settings')
      .select(
        'enabled, min_level, cooldown_hours, auto_task_enabled, auto_task_min_level, auto_task_cooldown_hours, auto_task_priority, auto_task_due_in_days'
      )
      .maybeSingle();

    if (!settings?.enabled) {
      return new Response(JSON.stringify({ ok: true, skipped: 'disabled' }), {
        headers: { ...responseCorsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const minLevel = (settings.min_level ?? 'high') as Level;
    const cooldownMs = (settings.cooldown_hours ?? 24) * 3600 * 1000;
    const autoTaskEnabled = Boolean(settings.auto_task_enabled);
    const autoTaskMinLevel = (settings.auto_task_min_level ?? 'high') as Level;
    const autoTaskCooldownMs = (settings.auto_task_cooldown_hours ?? 48) * 3600 * 1000;
    const autoTaskPriority = (settings.auto_task_priority ?? 'high') as
      'low' | 'medium' | 'high' | 'urgent';
    const autoTaskDueInDays = Math.max(0, Number(settings.auto_task_due_in_days ?? 1));

    // Pull recent sales (limit to last 3 years to keep memory bounded)
    const cutoff = new Date();
    cutoff.setFullYear(cutoff.getFullYear() - 3);
    const { data: sales, error } = await supabase
      .from('sales')
      .select('salesperson_id, client_id, client_name, created_at, status')
      .eq('eh_teste', false)
      .gte('created_at', cutoff.toISOString())
      .not('salesperson_id', 'is', null)
      .not('client_name', 'is', null);
    if (error) throw error;

    const now = new Date();
    // Group by salesperson + client
    const groups = new Map<
      string,
      {
        salesperson_id: string;
        client_name: string;
        client_ids: Set<string>;
        dates: Date[];
      }
    >();
    for (const s of sales ?? []) {
      if (!s.client_name || !s.salesperson_id) continue;
      if (s.status && String(s.status).toLowerCase().includes('cancel')) continue;
      const key = `${s.salesperson_id}::${chaveCliente(s.client_name)}`;
      const group = groups.get(key) ?? {
        salesperson_id: s.salesperson_id,
        client_name: s.client_name,
        client_ids: new Set<string>(),
        dates: [] as Date[],
      };
      group.dates.push(new Date(s.created_at));
      if (s.client_id) group.client_ids.add(s.client_id);
      groups.set(key, group);
    }

    const alerts: AlertRow[] = [];
    for (const g of groups.values()) {
      g.dates.sort((a, b) => a.getTime() - b.getTime());
      const last = g.dates[g.dates.length - 1];
      const daysSince = dayDiff(last, now);
      let expected: number | null = null;
      if (g.dates.length >= 2) {
        const intervals: number[] = [];
        for (let i = 1; i < g.dates.length; i++)
          intervals.push(dayDiff(g.dates[i - 1], g.dates[i]));
        expected = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      }
      const level = computeLevel(daysSince, expected);
      if (LEVEL_RANK[level] >= LEVEL_RANK[minLevel]) {
        alerts.push({
          salesperson_id: g.salesperson_id,
          client_name: g.client_name,
          client_ids: g.client_ids,
          days_since: daysSince,
          level,
          expected_interval_days: Math.round(expected ?? 0),
          threshold_days: thresholdDaysFor(level, expected),
        });
      }
    }

    // Load current state
    const { data: state } = await supabase
      .from('client_churn_alerts_state')
      .select(
        'salesperson_id, client_name, last_level, last_alerted_at, last_task_id, last_task_created_at'
      );
    const stateMap = new Map<
      string,
      { level: Level; at: number; lastTaskAt: number | null; lastTaskId: string | null }
    >();
    for (const r of state ?? []) {
      stateMap.set(`${r.salesperson_id}::${r.client_name.trim().toLowerCase()}`, {
        level: r.last_level as Level,
        at: new Date(r.last_alerted_at).getTime(),
        lastTaskAt: r.last_task_created_at
          ? new Date(r.last_task_created_at).getTime()
          : null,
        lastTaskId: r.last_task_id ?? null,
      });
    }

    // notifications.user_id é o id de login; sales.salesperson_id é o id de vendedor.
    const sellers = await chunkedIn<{ id: string; auth_user_id: string | null }>(
      [...new Set(alerts.map(a => a.salesperson_id))],
      chunk => supabase.from('salespeople').select('id, auth_user_id').in('id', chunk),
      { label: 'detect-client-churn-alerts.sellers' }
    );
    const loginBySeller = new Map(sellers.map(s => [s.id, s.auth_user_id]));

    // Tarefas abertas desses vendedores, de qualquer origem. Se a leitura falhar,
    // lança antes de gravar. O PostgREST corta em 1000 linhas: lê todas as páginas.
    const openTasks = autoTaskEnabled
      ? await chunkedIn<OpenTask>(
          [...loginBySeller.keys()],
          async chunk => {
            const data: OpenTask[] = [];
            for (let from = 0; ; from += 1000) {
              const page = await supabase
                .from('tasks')
                .select(
                  'salesperson_id, client_id, title, clients!tasks_client_id_fkey(name), sales!tasks_sale_id_fkey(client_id, client_name)'
                )
                .in('salesperson_id', chunk)
                .in('status', ['pending', 'in_progress'])
                .is('deleted_at', null)
                .order('id')
                .range(from, from + 999);
              if (page.error) return page;
              // Sem tipos gerados, o supabase-js infere os embeds N:1 como lista.
              data.push(...(page.data as unknown as OpenTask[]));
              if (page.data.length < 1000) return { data, error: null };
            }
          },
          { label: 'detect-client-churn-alerts.open-tasks' }
        )
      : [];

    let created = 0;
    let skipped = 0;
    let tasksCreated = 0;
    const upserts: Array<{
      salesperson_id: string;
      client_name: string;
      last_level: Level;
      last_days_since: number;
      last_expected_interval_days: number | null;
      last_threshold_days: number | null;
      last_alerted_at: string;
      last_task_id?: string | null;
      last_task_created_at?: string | null;
      updated_at: string;
    }> = [];

    for (const a of alerts) {
      const key = `${a.salesperson_id}::${a.client_name.trim().toLowerCase()}`;
      const prev = stateMap.get(key);
      const escalated = !prev || LEVEL_RANK[a.level] > LEVEL_RANK[prev.level];
      const cooldownExpired = !prev || now.getTime() - prev.at > cooldownMs;
      if (!escalated && !cooldownExpired) {
        skipped++;
        continue;
      }

      const priority: NotificationPriority =
        a.level === 'critical' ? 'critical' : a.level === 'high' ? 'high' : 'medium';
      const title =
        a.level === 'critical'
          ? `🚨 Cliente em risco crítico de churn`
          : a.level === 'high'
            ? `⚠️ Cliente com alto risco de churn`
            : `Cliente inativo`;
      const avgPart =
        a.expected_interval_days > 0
          ? ` · média do cliente: ${a.expected_interval_days}d`
          : '';
      const limitPart =
        a.threshold_days > 0 ? ` · limite ${a.level}: ${a.threshold_days}d` : '';
      const message = `${a.client_name} está há ${a.days_since} dias sem comprar${avgPart}${limitPart}.`;

      // Sem login não há sino, mas o histórico do admin/gestor precisa do alerta:
      // nesse caso a linha fica com o id de vendedor.
      const { valid: validNotifications, invalid: invalidNotifications } =
        partitionNotificationBatch([
          {
            user_id: loginBySeller.get(a.salesperson_id) ?? a.salesperson_id,
            type: 'churn_alert',
            category: 'sales',
            priority,
            title,
            message,
            icon: '⏰',
            action_url: `/clientes?search=${encodeURIComponent(a.client_name)}`,
            action_label: 'Ver cliente',
            metadata: {
              client_name: a.client_name,
              days_since: a.days_since,
              level: a.level,
              expected_interval_days: a.expected_interval_days,
              threshold_days: a.threshold_days,
            },
            expires_at: new Date(now.getTime() + 7 * 86400000).toISOString(),
          },
        ]);
      if (invalidNotifications.length > 0) {
        log('error', 'invalid_churn_notification', {
          reasons: invalidNotifications.map(i => i.reason),
        });
        continue;
      }
      const { error: insErr } = await supabase
        .from('notifications')
        .insert(validNotifications);
      if (insErr) {
        log('error', 'notification_insert_failed', { error: insErr.message });
        continue;
      }
      created++;

      // Auto-create follow-up task with dedup + cooldown per client/salesperson
      let newTaskId: string | null = null;
      let newTaskAt: string | null = null;
      const prevState = stateMap.get(key);
      const taskCooldownOk =
        !prevState?.lastTaskAt ||
        now.getTime() - prevState.lastTaskAt > autoTaskCooldownMs;
      const levelMeetsMin = LEVEL_RANK[a.level] >= LEVEL_RANK[autoTaskMinLevel];
      if (autoTaskEnabled && levelMeetsMin && taskCooldownOk) {
        // Não repete para quem já tem tarefa aberta do mesmo cliente.
        const hasOpenTask = openTasks.some(
          t => t.salesperson_id === a.salesperson_id && tarefaDoCliente(t, a)
        );

        if (!hasOpenTask) {
          const dueDate = new Date(now.getTime() + autoTaskDueInDays * 86400000)
            .toISOString()
            .slice(0, 10);
          const taskTitle = `Follow-up de retenção · ${a.client_name}`;
          const taskDesc =
            `[auto:churn] Nível ${a.level.toUpperCase()} — ${a.days_since} dias sem comprar` +
            (a.expected_interval_days > 0
              ? ` (média ${a.expected_interval_days}d)`
              : '') +
            (a.threshold_days > 0 ? ` · limite ${a.threshold_days}d` : '') +
            `. Entrar em contato para reengajar e diagnosticar motivo da inatividade.`;

          const { data: taskRow, error: taskErr } = await supabase
            .from('tasks')
            .insert({
              title: taskTitle,
              description: taskDesc,
              salesperson_id: a.salesperson_id,
              priority: autoTaskPriority,
              status: 'pending',
              task_type: 'follow_up',
              due_date: dueDate,
            })
            .select('id, created_at')
            .maybeSingle();

          if (taskErr) {
            log('error', 'auto_task_insert_failed', { error: taskErr.message });
          } else if (taskRow) {
            tasksCreated++;
            // O mesmo cliente pode voltar nesta execução com outra grafia do nome.
            openTasks.push({
              salesperson_id: a.salesperson_id,
              client_id: [...a.client_ids][0] ?? null,
              title: taskTitle,
            });
            newTaskId = taskRow.id;
            newTaskAt = taskRow.created_at ?? now.toISOString();
          }
        }
      }

      upserts.push({
        salesperson_id: a.salesperson_id,
        client_name: a.client_name,
        last_level: a.level,
        last_days_since: a.days_since,
        last_expected_interval_days: a.expected_interval_days || null,
        last_threshold_days: a.threshold_days || null,
        last_alerted_at: now.toISOString(),
        last_task_id: newTaskId ?? prevState?.lastTaskId ?? null,
        last_task_created_at:
          newTaskAt ??
          (prevState?.lastTaskAt ? new Date(prevState.lastTaskAt).toISOString() : null),
        updated_at: now.toISOString(),
      });
    }

    if (upserts.length > 0) {
      const { error: upErr } = await supabase
        .from('client_churn_alerts_state')
        .upsert(upserts, { onConflict: 'salesperson_id,client_name' });
      if (upErr) log('error', 'state_upsert_failed', { error: upErr.message });
    }

    return new Response(
      JSON.stringify({
        ok: true,
        evaluated: alerts.length,
        created,
        skipped,
        tasks_created: tasksCreated,
      }),
      { headers: { ...responseCorsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (e) {
    log('error', 'detect_client_churn_alerts_failed');
    return fail('INTERNAL_ERROR', String((e as Error).message ?? e));
  }
}));
