// Edge `eventos-despachante`: a metade de SAIDA do barramento de eventos.
//
// A entrada (`eventos-inbox`) ja estava no ar e o lado de banco ja esta todo em
// producao — tabelas `outbox`, `outbox_entregas`, `evento_destinos` e as RPCs
// `eventos_reservar_lote` / `eventos_finalizar` —, mas o despachante nunca foi
// escrito: `despacharLote` e `criarFilaSupabase` ficaram prontos e testados em
// `_shared/promo-tarefas/eventos.ts` sem nenhum chamador de producao. Resultado:
// todo fato publicado em `outbox` ficava parado na fila para sempre.
// Referencia: docs/integracoes/outbox-kit-champions.md (secao 3).
//
// Deploy com verify_jwt = false: quem autentica e o X-Cron-Secret do pg_cron,
// exatamente como nos demais jobs internos (post_internal_edge_job manda esse
// header com o valor de _internal_secrets.coaching_cron_secret). Por isso aqui
// usamos `isAuthorizedCronRequest` em vez de `criarHandlerDespachante`: o
// handler da biblioteca compara contra um segredo de env, lido uma vez na
// subida, e isso exigiria criar e rotacionar um segredo novo so para esta
// function. O nucleo entregue pela biblioteca (`despacharLote`) e o mesmo.
//
// Segredos de assinatura dos destinos: cada linha de `evento_destinos` diz em
// `segredo_env` o nome da variavel (CHECK obriga o prefixo PROMO_EVENTOS_).
// Destino sem segredo publicado no projeto volta para a fila, nao e perdido.
import { getServiceClient } from '../_shared/auth-client.ts';
import { getCorsHeaders } from '../_shared/cors.ts';
import { isAuthorizedCronRequest } from '../_shared/cron-request-auth.ts';
import { errorEnvelope, jsonResponse } from '../_shared/http-envelope.ts';
import { criarFilaSupabase, despacharLote } from '../_shared/promo-tarefas/eventos.ts';
// OBS-03: todo edge deste repositorio passa por withRequestId (scripts/lint-request-id.ts).
import { withRequestId } from '../_shared/request-id.ts';

// Dentro do guarda: assim o modulo pode ser importado em teste sem subir porta
// nem exigir SUPABASE_URL (EX-03).
if (import.meta.main) {
  const supabase = getServiceClient(
    'eventos-despachante reserva e finaliza entregas da outbox antes de existir usuario'
  );

  Deno.serve(
    withRequestId('eventos-despachante', async (req, ctx) => {
      const corsHeaders = getCorsHeaders(req);
      if (req.method === 'OPTIONS') {
        return new Response(null, { headers: corsHeaders });
      }
      if (req.method !== 'POST') {
        return errorEnvelope('BAD_REQUEST', 'metodo_nao_permitido', {
          status: 405,
          requestId: ctx.requestId,
        });
      }

      try {
        const autorizado = await isAuthorizedCronRequest(req, async () => {
          const { data, error } = await supabase
            .from('_internal_secrets')
            .select('value')
            .eq('key', 'coaching_cron_secret')
            .maybeSingle();
          if (error) throw error;
          return (data as { value?: string | null } | null)?.value;
        });
        if (!autorizado) {
          return errorEnvelope('UNAUTHORIZED', 'unauthorized', {
            requestId: ctx.requestId,
          });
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

      try {
        const resumo = await despacharLote({
          fila: criarFilaSupabase(supabase),
          // Variavel da function primeiro; sem ela, o cofre do banco (kit 0.20+).
          segredoDe: async (nomeEnv) => {
            const env = nomeEnv.startsWith('PROMO_EVENTOS_') ? Deno.env.get(nomeEnv) : undefined;
            if (env) return env;
            const { data, error } = await supabase.rpc('eventos_segredo_destino', { p_nome: nomeEnv });
            return !error && typeof data === 'string' && data !== '' ? data : undefined;
          },
        });
        ctx.log('info', 'lote_despachado', {
          entregues: resumo.entregues,
          falhas: resumo.falhas,
          mortos: resumo.mortos,
        });
        return jsonResponse(resumo, { requestId: ctx.requestId });
      } catch (error) {
        ctx.log('error', 'despacho_falhou', {
          error: error instanceof Error ? error.message : String(error),
        });
        return errorEnvelope('INTERNAL_ERROR', 'falha_interna', {
          requestId: ctx.requestId,
        });
      }
    })
  );
}
