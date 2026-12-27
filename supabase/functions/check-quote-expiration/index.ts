import { createClient } from 'npm:@supabase/supabase-js@2.49.4';
import { withRequestId } from '../_shared/request-id.ts';
import { partitionNotificationBatch } from '../_shared/notification-categories.ts';
import { toBusinessDate } from "../_shared/business-date.ts";
import { isAuthorizedCronRequest } from '../_shared/cron-request-auth.ts';
import { errorEnvelope } from '../_shared/http-envelope.ts';
import { chunkedIn } from '../_shared/chunked-in.ts';

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

Deno.serve(withRequestId('check-quote-expiration', async (req, ctx) => {
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  // Autorização: apenas chamada interna (service_role ou X-Cron-Secret do pg_cron).
  try {
    const authorized = await isAuthorizedCronRequest(req, async () => {
      const { data, error } = await supabase
        .from('_internal_secrets')
        .select('value')
        .eq('key', 'coaching_cron_secret')
        .maybeSingle();
      if (error) throw error;
      return (data as { value?: string | null } | null)?.value;
    });
    if (!authorized) {
      return errorEnvelope('UNAUTHORIZED', 'unauthorized', { requestId: ctx.requestId });
    }
  } catch (error) {
    ctx.log('error', 'authorization_failed', {
      error: error instanceof Error ? error.message : String(error),
    });
    return errorEnvelope('INTERNAL_ERROR', 'authorization_unavailable', {
      status: 503,
      requestId: ctx.requestId,
    });
  }

  const now = new Date();
  const threeDaysFromNow = new Date();
  threeDaysFromNow.setDate(now.getDate() + 3);

  ctx.log('info', 'scan_started', {
    range_start: now.toISOString(),
    range_end: threeDaysFromNow.toISOString(),
  });

  // 1. Get quotes expiring within 3 days that are still in 'sent' status
  const { data: expiringQuotes, error: fetchError } = await supabase
    .from('quotes')
    .select('*, salespeople:created_by(id, name, auth_user_id)')
    .eq('eh_teste', false)
    .eq('status', 'sent')
    .lte('valid_until', toBusinessDate(threeDaysFromNow))
    .gte('valid_until', toBusinessDate(now))
    .limit(1000);

  if (fetchError) {
    ctx.log('error', 'fetch_failed', { error: fetchError.message });
    return errorEnvelope('INTERNAL_ERROR', fetchError.message, { requestId: ctx.requestId });
  }

  ctx.log('info', 'expiring_quotes_found', { count: expiringQuotes?.length ?? 0 });

  // 2. Create notifications for each expiring quote — guarded pela partition
  // helper: categoria/prioridade/UUID inválidos são logados e pulados sem
  // derrubar o batch inteiro.
  // notifications.user_id é o id de login; quotes.created_by é o id de vendedor.
  // Sem vendedor ou sem login não há sino para avisar.
  const rawNotifications =
    expiringQuotes?.filter(quote => quote.salespeople?.auth_user_id).map(quote => ({
      user_id: quote.salespeople.auth_user_id,
      type: 'quote_expiring',
      category: 'sales' as const,
      priority: 'medium' as const,
      title: 'Orçamento Expirando',
      message: `O orçamento ${quote.quote_number || quote.title} para ${quote.client_name} expira em breve (${quote.valid_until}).`,
      action_url: '/orcamentos',
      action_label: 'Ver orçamentos',
      metadata: { quote_id: quote.id, valid_until: quote.valid_until },
    })) || [];

  // A função roda todo dia: não repete o aviso do mesmo orçamento e validade ao
  // mesmo destinatário (lido também conta). O sync do Gifts muda a validade, e
  // validade nova avisa de novo. Aviso antigo sem `valid_until` não bloqueia: no
  // máximo uma repetição. Se a consulta falhar, não insere nada, mas a expiração
  // abaixo continua.
  let newNotifications: typeof rawNotifications = [];
  try {
    const key = (n: { user_id: string; metadata: { quote_id: string; valid_until?: string } }) =>
      `${n.user_id}:${n.metadata.quote_id}:${n.metadata.valid_until}`;
    const sent = await chunkedIn<Parameters<typeof key>[0]>(
      rawNotifications.map(n => n.metadata.quote_id),
      chunk => supabase
        .from('notifications')
        .select('user_id, metadata')
        .eq('type', 'quote_expiring')
        .in('metadata->>quote_id', chunk),
      { label: 'check-quote-expiration.sent-notifications' },
    );
    const sentKeys = new Set(sent.map(key));
    newNotifications = rawNotifications.filter(n => !sentKeys.has(key(n)));
  } catch (error) {
    ctx.log('error', 'dedupe_failed', {
      error: error instanceof Error ? error.message : String(error),
    });
  }

  if (newNotifications.length > 0) {
    const { valid, invalid } = partitionNotificationBatch(newNotifications);
    if (invalid.length > 0) {
      ctx.log('warn', 'notifications_invalid', { count: invalid.length, samples: invalid.slice(0, 3).map(i => i.reason) });
    }
    if (valid.length > 0) {
      const { error: notifyError } = await supabase
        .from('notifications')
        .insert(valid);

      if (notifyError) {
        ctx.log('error', 'notify_failed', { error: notifyError.message });
      } else {
        ctx.log('info', 'notifications_created', { count: valid.length, skipped: invalid.length });
      }
    }
  }

  // 3. Auto-expire quotes that are past their valid_until date
  const { error: expireError } = await supabase
    .from('quotes')
    .update({ status: 'expired' })
    .eq('status', 'sent')
    .lt('valid_until', toBusinessDate(now));

  if (expireError) {
    ctx.log('error', 'auto_expire_failed', { error: expireError.message });
  }

  return new Response(
    JSON.stringify({
      success: true,
      processed: expiringQuotes?.length || 0,
      request_id: ctx.requestId,
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  );
}));
