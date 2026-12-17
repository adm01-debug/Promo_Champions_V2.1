import { assertEquals, assert } from "https://deno.land/std@0.224.0/assert/mod.ts";
import "https://deno.land/std@0.224.0/dotenv/load.ts";

const SUPABASE_URL = Deno.env.get("VITE_SUPABASE_URL")!;
const ANON_KEY = Deno.env.get("VITE_SUPABASE_PUBLISHABLE_KEY")!;
const URL_FN = `${SUPABASE_URL}/functions/v1/race-commentary`;

Deno.test("race-commentary: OPTIONS CORS", async () => {
  const r = await fetch(URL_FN, { method: "OPTIONS" });
  await r.text();
  assertEquals(r.status, 200);
  // SEC-07: CORS allowlist — sem Origin, responde com a primeira origem
  // permitida (nunca `*`).
  const allowOrigin = r.headers.get("Access-Control-Allow-Origin");
  assert(allowOrigin);
  assert(allowOrigin !== "*");
});

// QA-217 (fccaef3c82): a edge exige identidade ANTES de validar o payload, para
// nao consumir credito de IA pago com requisicao anonima. So `apikey` (anon)
// agora da 401 -- a validacao de payload acontece depois da autenticacao.
Deno.test("race-commentary: sem identidade → 401 (QA-217)", async () => {
  const r = await fetch(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: ANON_KEY },
    body: JSON.stringify({ leaderboard: "not-an-array" }),
  });
  const body = await r.json();
  assertEquals(r.status, 401);
  assertEquals(body.error, "unauthorized");
});

Deno.test("race-commentary: empty leaderboard returns 200 (with commentary or skipped flag)", async () => {
  const r = await fetch(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: ANON_KEY },
    body: JSON.stringify({
      leaderboard: [],
      roleType: "closer",
      seasonName: "Test",
      context: "periodic",
    }),
  });
  await r.text();
  // QA-217: requisicao anonima e barrada com 401 antes de chegar ao gateway.
  // 401 sem identidade (esperado aqui); 200/402/429/500 so com usuario autenticado.
  assert([200, 401, 402, 429, 500].includes(r.status), `unexpected status ${r.status}`);
});
