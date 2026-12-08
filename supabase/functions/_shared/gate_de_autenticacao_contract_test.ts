// QA-220 — contrato do gate de autenticacao das funcoes corrigidas nas etapas
// 005-013 (achados A-27 a A-32).
//
// Sao funcoes que rodam com service_role, entao a unica barreira entre um
// chamador anonimo e a escrita privilegiada e o gate no comeco do handler.
// Nenhum teste de modulo puro pegava isso: o gate e a primeira coisa do
// caminho de IO.
//
// Lido do codigo-fonte, no mesmo estilo de workflow-executor/contrato_test.ts.

function assert(condicao: unknown, mensagem: string): asserts condicao {
  if (!condicao) throw new Error(mensagem);
}

async function lerFuncao(nome: string): Promise<string> {
  return await Deno.readTextFile(
    new URL(`../${nome}/index.ts`, import.meta.url),
  );
}

// Funcoes internas: chamador legitimo e servico (hook de auth, cron). Sem
// service_role no header, 401 — e o 401 tem de vir ANTES de qualquer escrita.
const INTERNAS = ["new-device-alert", "notify-critical-pattern"];

for (const fn of INTERNAS) {
  Deno.test(`${fn}: recusa chamador sem service_role com 401`, async () => {
    const s = await lerFuncao(fn);
    const gate = s.indexOf("isInternalServiceRequest(req)");
    assert(gate >= 0, "o gate isInternalServiceRequest precisa existir");

    const trecho = s.slice(gate, gate + 220);
    assert(
      trecho.includes("status: 401"),
      "sem o 401 o chamador anonimo segue para a escrita com service_role",
    );

    // O gate precisa vir antes do primeiro createClient de servico.
    const primeiroServico = s.indexOf("SERVICE_ROLE_KEY");
    assert(
      primeiroServico === -1 || gate < primeiroServico,
      "o gate tem de rodar antes de qualquer client com service_role",
    );
  });
}

// Funcoes do usuario: identidade pelo JWT. `getUserClient` sem try/catch, ou
// com o retorno descartado, deixa passar quem nao tem sessao.
const DO_USUARIO = ["workflow-executor", "analyze-call", "sequence-record-reply"];

for (const fn of DO_USUARIO) {
  Deno.test(`${fn}: exige JWT e devolve 401 sem sessao`, async () => {
    const s = await lerFuncao(fn);
    assert(
      s.includes("getUserClient(req)"),
      "a funcao precisa autenticar o chamador",
    );
    // O defeito do achado era a linha solta: `await getUserClient(req);` com o
    // resultado descartado. Atribuir a uma variavel e o que prova o uso.
    assert(
      !/^\s*await getUserClient\(req\);\s*$/m.test(s),
      "descartar o retorno de getUserClient e o defeito que o achado descreve",
    );
    assert(
      s.includes("UnauthorizedError"),
      "sem tratar UnauthorizedError a funcao nao tem como responder 401",
    );
    // Duas formas validas: status literal ou o envelope padrao, cujo mapa
    // DEFAULT_STATUS traduz UNAUTHORIZED em 401.
    assert(
      s.includes("401") || s.includes('errorEnvelope("UNAUTHORIZED"'),
      "a resposta sem sessao precisa ser 401",
    );
  });
}

Deno.test("analyze-call: 403 quando a gravacao nao e do chamador", async () => {
  const s = await lerFuncao("analyze-call");
  const leitura = s.indexOf('.from("call_recordings").select("id")');
  assert(
    leitura >= 0,
    "a checagem de dono precisa ler call_recordings pelo client do usuario",
  );
  const linha = s.slice(s.lastIndexOf("\n", leitura) + 1, s.indexOf(";", leitura));
  assert(
    !/supabase\s*\.from\("call_recordings"\)/.test(linha),
    "ler pelo client de servico anula a RLS e aceita gravacao de terceiro",
  );
  assert(
    s.slice(leitura, leitura + 600).includes("status: 403"),
    "gravacao de terceiro tem de virar 403",
  );

  const escrita = s.indexOf('.from("call_recordings").update(');
  assert(escrita > leitura, "a checagem de dono precisa vir antes da escrita");
});

Deno.test("sequence-record-reply: 403 quando o enrollment nao e do chamador", async () => {
  const s = await lerFuncao("sequence-record-reply");
  const leitura = s.indexOf('.from("sequence_enrollments")');
  assert(leitura >= 0, "a checagem de dono precisa ler sequence_enrollments");

  const trecho = s.slice(leitura, leitura + 400);
  const linha = s.slice(s.lastIndexOf("\n", leitura) + 1, s.indexOf(";", leitura));
  assert(
    !/admin\s*\.from\("sequence_enrollments"\)/.test(linha),
    "ler pelo client de servico anula a RLS e aceita enrollment de terceiro",
  );
  assert(trecho.includes("status: 403"), "enrollment de terceiro tem de virar 403");

  // As RPCs de engajamento gravam score agregado: validadas depois, o dado
  // sujo ja teria sido escrito.
  const rpc = s.indexOf("record_engagement_signal");
  if (rpc >= 0) {
    assert(leitura < rpc, "validar o dono antes de chamar record_engagement_signal");
  }
});
