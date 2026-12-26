import { getCorsHeaders } from "../_shared/cors.ts";
import { withRequestId } from "../_shared/request-id.ts";
import {
  EntradaEngagementScoreRecompute,
  lerEntradaInterna,
} from "../_shared/entrada-interna.ts";
import {
  getServiceClient,
  getUserClient,
  UnauthorizedError,
} from "../_shared/auth-client.ts";
import { isAuthorizedCronRequest } from "../_shared/cron-request-auth.ts";

Deno.serve(
  withRequestId("engagement-score-recompute", async (req, ctx) => {
    const corsHeaders = getCorsHeaders(req);
    if (req.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    try {
      // bulk_recompute_engagement recalcula scores de todos os owners — exige
      // Job interno do pg_cron chama com apikey + X-Cron-Secret, sem JWT de
      // usuario: exigi-lo fazia o agendamento responder 401 e a automacao nunca
      // rodar. Chamada humana continua exigindo JWT + papel privilegiado.
      const serviceClient = getServiceClient("job interno agendado: le apenas o segredo compartilhado do cron");
    const cronCall = await isAuthorizedCronRequest(req, async () => {
        const { data } = await serviceClient
          .from("_internal_secrets")
          .select("value")
          .eq("key", "coaching_cron_secret")
          .maybeSingle();
        return (data?.value as string) ?? null;
      });
      let caller: Awaited<ReturnType<typeof getUserClient>> | null = null;
      if (!cronCall) {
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
      }
      // A rotina agendada ja se autenticou pelo segredo e nao tem usuario.
      const { data: isPrivileged, error: roleError } = cronCall
        ? { data: true, error: null }
        : await caller!.client.rpc(
          "is_admin_or_manager" as never,
          { _user_id: caller!.userId } as never,
        );
      if (roleError) throw roleError;
      if (!isPrivileged) {
        return new Response(JSON.stringify({ error: "forbidden" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Bypass de RLS necessário: recomputa engagement de toda a equipe.
      const admin = getServiceClient(
        "bulk_recompute_engagement opera sobre todos os owners",
      );

      const entrada = await lerEntradaInterna(
        req,
        EntradaEngagementScoreRecompute,
        { requestId: ctx.requestId, corsHeaders },
      );
      if (!entrada.ok) return entrada.resposta;
      const ownerId: string | null = entrada.dados.ownerId ?? null;

      const { data, error } = await admin.rpc("bulk_recompute_engagement", {
        _owner_id: ownerId,
      });

      if (error) throw error;

      return new Response(
        JSON.stringify({ ok: true, updated: data ?? 0, ownerId }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    } catch (e) {
      console.error("engagement-score-recompute error:", e);
      const msg = e instanceof Error ? e.message : String(e);
      return new Response(JSON.stringify({ ok: false, error: msg }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  }),
);
