import { assertEquals, assertThrows } from 'jsr:@std/assert@1';
import { base64urlToBytes, bytesToBase64url, expectedOrigins, resolverRpId, rpIdsPermitidos } from './webauthn-helpers.ts';

Deno.test('base64url: roundtrip preserva bytes arbitrários', () => {
  const bytes = new Uint8Array(256).map((_, i) => i);
  const encoded = bytesToBase64url(bytes);

  assertEquals(/^[A-Za-z0-9_-]+$/.test(encoded), true);
  assertEquals(encoded.includes('='), false);
  assertEquals([...base64urlToBytes(encoded)], [...bytes]);
});

Deno.test('base64url: decode aceita padding e caracteres +/', () => {
  // ">>>" (0xfb 0xef 0xbe) — bytes que geram + e / em base64 padrão.
  const bytes = new Uint8Array([0xfb, 0xef, 0xbe]);
  assertEquals([...base64urlToBytes(bytesToBase64url(bytes))], [...bytes]);
  assertEquals([...base64urlToBytes('aGVsbG8=')], [...base64urlToBytes('aGVsbG8')]);
});

Deno.test('base64url: decode rejeita input inválido', () => {
  assertThrows(() => base64urlToBytes('!!!'));
});

Deno.test('expectedOrigins: sempre inclui https do rpId', () => {
  assertEquals(expectedOrigins(null, 'app.promobrindes.com.br'), [
    'https://app.promobrindes.com.br',
  ]);
});

Deno.test('expectedOrigins: aceita Origin cujo host casa com o rpId', () => {
  const origins = expectedOrigins(
    'https://app.promobrindes.com.br',
    'app.promobrindes.com.br'
  );
  assertEquals(origins, ['https://app.promobrindes.com.br']);

  const subdomain = expectedOrigins(
    'https://sub.app.promobrindes.com.br',
    'app.promobrindes.com.br'
  );
  assertEquals(subdomain, [
    'https://app.promobrindes.com.br',
    'https://sub.app.promobrindes.com.br',
  ]);
});

Deno.test('expectedOrigins: aceita localhost para desenvolvimento', () => {
  const origins = expectedOrigins('http://localhost:5173', 'localhost');
  assertEquals(origins, ['https://localhost', 'http://localhost:5173']);
});

Deno.test('expectedOrigins: rejeita Origin de host estranho ao rpId', () => {
  const origins = expectedOrigins('https://evil.example.com', 'app.promobrindes.com.br');
  assertEquals(origins, ['https://app.promobrindes.com.br']);
});

Deno.test('expectedOrigins: Origin malformado não quebra o cálculo', () => {
  const origins = expectedOrigins('not-a-url', 'app.promobrindes.com.br');
  assertEquals(origins, ['https://app.promobrindes.com.br']);
});

// ─── RP ID decidido pelo servidor ───────────────────────────────────────────
// O index.ts fazia `body.rpId || header || hostname` e usava isso como rpID e
// expectedRPID: o cliente escolhia o dominio da credencial, o que desfaz a
// amarra que impede uma credencial deste site de ser usada por outro.

Deno.test("WEBAUTHN_RP_IDS manda, normalizado e sem repeticao", () => {
  assertEquals(
    rpIdsPermitidos("Promochampions.com.br, preview.exemplo.app ,promochampions.com.br", [
      "https://ignorado.com",
    ]),
    ["promochampions.com.br", "preview.exemplo.app"],
  );
});

Deno.test("sem env, os RP IDs saem da allowlist de origens do servidor", () => {
  const ids = rpIdsPermitidos(undefined, [
    "https://promochampions.com.br",
    "https://www.promochampions.com.br",
    "https://*.promobrindes.com.br",
    "https://promo-champions-v2-1.vercel.app",
    "http://localhost:*",
  ]);
  assertEquals(ids, [
    "promochampions.com.br",
    "www.promochampions.com.br",
    // curinga de subdominio vira o dominio registravel, que no WebAuthn ja
    // cobre os subdominios
    "promobrindes.com.br",
    "promo-champions-v2-1.vercel.app",
    "localhost",
  ]);
});

Deno.test("curinga no meio NAO vira vercel.app", () => {
  // `vercel.app` como RP ID deixaria qualquer site hospedado em vercel.app
  // usar as credenciais deste sistema.
  const ids = rpIdsPermitidos(undefined, ["https://promo-champions-v2-1*.vercel.app"]);
  assertEquals(ids, []);
  assertEquals(ids.includes("vercel.app"), false);
});

Deno.test("sem pedido do cliente usa o dominio canonico", () => {
  assertEquals(resolverRpId(null, ["promochampions.com.br", "localhost"]), {
    ok: true,
    rpId: "promochampions.com.br",
  });
  assertEquals(resolverRpId("   ", ["promochampions.com.br"]), {
    ok: true,
    rpId: "promochampions.com.br",
  });
});

Deno.test("pedido permitido passa, inclusive com caixa diferente", () => {
  assertEquals(resolverRpId("LOCALHOST", ["promochampions.com.br", "localhost"]), {
    ok: true,
    rpId: "localhost",
  });
});

Deno.test("dominio de fora e RECUSADO, nao aceito como antes", () => {
  assertEquals(resolverRpId("evil.com", ["promochampions.com.br"]), {
    ok: false,
    motivo: "rp_id_nao_permitido",
  });
  // Sufixo parecido tambem nao passa.
  assertEquals(resolverRpId("promochampions.com.br.evil.com", ["promochampions.com.br"]), {
    ok: false,
    motivo: "rp_id_nao_permitido",
  });
  // Subdominio nao listado tambem nao: o RP ID tem de ser exato na lista.
  assertEquals(resolverRpId("app.promochampions.com.br", ["promochampions.com.br"]), {
    ok: false,
    motivo: "rp_id_nao_permitido",
  });
});

Deno.test("lista vazia recusa com rp_id_nao_configurado", () => {
  assertEquals(resolverRpId("qualquer.com", []), {
    ok: false,
    motivo: "rp_id_nao_configurado",
  });
});
