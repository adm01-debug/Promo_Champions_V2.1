import { assertEquals, assertRejects } from "https://deno.land/std@0.224.0/assert/mod.ts";

import { AI_CHAT_DEFAULTS, AiGatewayError, callAi } from "./ai-gateway.ts";
import { CircuitBreakerOpenError, resetEdgeCircuit } from "./circuit-breaker.ts";

const OPERACAO = `ai:chat.completions`;

function comFetchFalso(
  impl: (tentativa: number) => Response,
): { tentativas: () => number; restaurar: () => void } {
  const original = globalThis.fetch;
  let tentativa = 0;
  globalThis.fetch = (() => {
    tentativa += 1;
    return Promise.resolve(impl(tentativa));
  }) as typeof fetch;
  return {
    tentativas: () => tentativa,
    restaurar: () => {
      globalThis.fetch = original;
    },
  };
}

const ok = () => new Response("{}", { status: 200 });
const erro500 = () => new Response("boom", { status: 500 });
const erro400 = () => new Response("payload ruim", { status: 400 });

function opcoes(extra: Record<string, unknown> = {}) {
  return {
    functionName: "teste-call-ai",
    body: JSON.stringify({ model: "x", messages: [] }),
    apiKey: "sk-teste",
    maxAttempts: 3,
    ...extra,
  };
}

Deno.test("callAi reenvia em 500 e devolve a resposta quando a terceira tentativa passa", async () => {
  resetEdgeCircuit(OPERACAO);
  const falso = comFetchFalso((t) => (t < 3 ? erro500() : ok()));
  try {
    const res = await callAi(opcoes());
    assertEquals(res.status, 200);
    assertEquals(falso.tentativas(), 3);
  } finally {
    falso.restaurar();
    resetEdgeCircuit(OPERACAO);
  }
});

Deno.test("callAi nao reenvia em 4xx e entrega a resposta crua ao chamador", async () => {
  resetEdgeCircuit(OPERACAO);
  const falso = comFetchFalso(() => erro400());
  try {
    const res = await callAi(opcoes());
    assertEquals(res.status, 400);
    assertEquals(await res.text(), "payload ruim");
    assertEquals(falso.tentativas(), 1);
  } finally {
    falso.restaurar();
    resetEdgeCircuit(OPERACAO);
  }
});

Deno.test("callAi esgota as tentativas em 500 e propaga erro com o status", async () => {
  resetEdgeCircuit(OPERACAO);
  const falso = comFetchFalso(() => erro500());
  try {
    await assertRejects(
      () => callAi(opcoes()),
      Error,
      "500",
    );
    assertEquals(falso.tentativas(), 3);
  } finally {
    falso.restaurar();
    resetEdgeCircuit(OPERACAO);
  }
});

Deno.test("callAi abre o circuit breaker e para de chamar o provedor", async () => {
  resetEdgeCircuit(OPERACAO);
  const falso = comFetchFalso(() => erro500());
  try {
    for (let i = 0; i < 5; i++) {
      await assertRejects(() => callAi(opcoes({ maxAttempts: 1 })), AiGatewayError);
    }
    const antes = falso.tentativas();
    await assertRejects(
      () => callAi(opcoes({ maxAttempts: 1 })),
      CircuitBreakerOpenError,
    );
    assertEquals(falso.tentativas(), antes, "breaker aberto nao deve tocar no provedor");
  } finally {
    falso.restaurar();
    resetEdgeCircuit(OPERACAO);
  }
});

Deno.test("callAi falha cedo quando a chave nao esta configurada", async () => {
  const original = Deno.env.get("DEEPSEEK_API_KEY");
  Deno.env.delete("DEEPSEEK_API_KEY");
  try {
    await assertRejects(
      () => callAi({ functionName: "teste-call-ai", body: "{}" }),
      AiGatewayError,
      "DEEPSEEK_API_KEY",
    );
  } finally {
    if (original) Deno.env.set("DEEPSEEK_API_KEY", original);
  }
});

Deno.test("chat vai para o DeepSeek, so no Flash e com o raciocinio desligado", async () => {
  resetEdgeCircuit(OPERACAO);
  const original = globalThis.fetch;
  let url = "";
  globalThis.fetch = ((alvo: string) => {
    url = String(alvo);
    return Promise.resolve(ok());
  }) as typeof fetch;
  try {
    await callAi(opcoes());
    assertEquals(url, "https://api.deepseek.com/chat/completions");
    assertEquals(AI_CHAT_DEFAULTS, { model: "deepseek-flash", thinking: { type: "disabled" } });
  } finally {
    globalThis.fetch = original;
    resetEdgeCircuit(OPERACAO);
  }
});
