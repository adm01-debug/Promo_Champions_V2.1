import { assertEquals, assert } from "jsr:@std/assert@1";
import { backoffMs, retryAfterMs, MAX_ATTEMPTS } from "./backoff.ts";

Deno.test("recuo dobra por tentativa e nunca passa do teto de 30 min", () => {
  // Jitter e aleatorio: compara a faixa, nao o valor exato.
  const t1 = backoffMs(1);
  const t2 = backoffMs(2);
  assert(t1 >= 120_000 && t1 <= 135_000, `t1 fora da faixa: ${t1}`);
  assert(t2 >= 240_000 && t2 <= 255_000, `t2 fora da faixa: ${t2}`);
  for (let a = 1; a <= MAX_ATTEMPTS; a++) {
    assert(backoffMs(a) <= 30 * 60_000, `tentativa ${a} passou do teto`);
  }
  // Tentativa alta nao explode: continua limitado.
  assert(backoffMs(20) <= 30 * 60_000);
});

Deno.test("Retry-After em segundos vira milissegundos", () => {
  assertEquals(retryAfterMs("120"), 120_000);
  assertEquals(retryAfterMs("0"), 0);
  assertEquals(retryAfterMs("99999"), 30 * 60_000, "acima do teto, corta no teto");
});

Deno.test("Retry-After como data HTTP respeita o instante pedido", () => {
  const alvo = Date.now() + 60_000;
  const ms = retryAfterMs(new Date(alvo).toUTCString());
  assert(ms !== null && ms > 50_000 && ms <= 60_000, `fora da faixa: ${ms}`);
});

Deno.test("cabecalho ausente ou invalido nao inventa espera", () => {
  assertEquals(retryAfterMs(null), null);
  assertEquals(retryAfterMs(""), null);
  assertEquals(retryAfterMs("nao-e-data"), null);
});