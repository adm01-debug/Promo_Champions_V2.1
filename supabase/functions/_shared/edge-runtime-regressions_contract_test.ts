import {
  assert,
  assertMatch,
  assertNotMatch,
  assertStringIncludes,
} from "jsr:@std/assert@1";

const names = [
  "calculate-committee-coverage",
  "calibrate-win-probability",
  "coaching-impact-summary",
  "nlq-query",
] as const;

const readFunction = (name: string) =>
  Deno.readTextFile(new URL(`../${name}/index.ts`, import.meta.url));

Deno.test("handlers reparados são parseáveis e usam contrato HTTP explícito", async () => {
  for (const name of names) {
    const source = await readFunction(name);
    // deno-lint-ignore no-control-regex -- o teste procura control chars no source de propósito
    assertNotMatch(source, /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/);
    assertStringIncludes(source, `withRequestId("${name}"`.replaceAll('"', source.includes(`withRequestId('${name}'`) ? "'" : '"'));
    assertMatch(source, /req\.method\s*!==\s*["']POST["']/);
  }

  const nlq = await readFunction("nlq-query");
  assertNotMatch(nlq, /import\s*\{\s*import\s*\{/);
  // O nlq-query passou a falar com o gateway por `callAi` (que encapsula
  // timeout e retry) em vez de chamar `fetchWithTimeout` direto. O contrato
  // que importa — a função não monta `fetch` cru para a IA — segue guardado.
  assertMatch(nlq, /import\s*\{[^}]*\bcallAi\b[^}]*\}/);
  assertNotMatch(nlq, /await\s+fetch\(/);
});

Deno.test("funções globais provam autorização antes do service_role", async () => {
  const committee = await readFunction("calculate-committee-coverage");
  const committeeGate = committee.indexOf("await getUserClient(req)");
  const committeeAdmin = committee.indexOf("SUPABASE_SERVICE_ROLE_KEY");
  assert(
    committeeGate >= 0 && committeeGate < committeeAdmin,
    "comitê deve provar acesso RLS antes de criar client admin",
  );

  for (const name of ["calibrate-win-probability"]) {
    const source = await readFunction(name);
    const roleGate = source.indexOf("is_admin_or_manager");
    // O cliente admin nasce por getServiceClient desde o gate SEC-08 (service_role
    // so via helper). O contrato e o mesmo: autorizar antes.
    //
    // Medir so o ULTIMO client admin. Estas funcoes tem um client de service_role
    // anterior ao RBAC por necessidade: ele le o segredo do pg_cron em
    // _internal_secrets para autenticar o job interno, que nao tem JWT. O client
    // que executa a operacao privilegiada de verdade vem depois do RBAC.
    const adminCandidates = [
      source.lastIndexOf("const supabase = createClient"),
      source.indexOf("const supabase = getServiceClient("),
    ];
    const adminClient = Math.max(...adminCandidates);
    assert(roleGate >= 0 && roleGate < adminClient, `${name}: RBAC ocorre tarde demais`);
    // Formato de erro: envelope de _shared/http-envelope.ts, exigido pelo
    // AGENTS.md §7 para função nova ou tocada. As asserções antigas pediam o
    // corpo cru `error: 'forbidden'`, que o envelope substituiu — a intenção
    // (negar com 403/401 explícitos) continua coberta, agora pelo código do
    // envelope, que é verificável sem ambiguidade.
    assertMatch(source, /errorEnvelope\(\s*["']FORBIDDEN["']/);
    assertMatch(source, /errorEnvelope\(\s*["']UNAUTHORIZED["']/);
  }
});
