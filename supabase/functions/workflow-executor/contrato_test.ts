const fonte = new URL('./index.ts', import.meta.url);

function assert(condicao: unknown, mensagem: string): asserts condicao {
  if (!condicao) throw new Error(mensagem);
}

// Contratos do executor que nenhum teste de modulo puro pega, porque sao do
// caminho de IO. Lidos do codigo-fonte, no mesmo estilo de
// supabase/functions/email-bulk-retry/authz_test.ts.

Deno.test('mudanca de estagio e verificavel: RLS filtra linha, nao devolve erro', async () => {
  const s = await Deno.readTextFile(fonte);
  const update = s.indexOf('.update({ stage: plano.stage })');
  assert(update >= 0, 'a mudanca de estagio precisa continuar existindo');

  const trecho = s.slice(update, update + 400);
  assert(
    trecho.includes('.select("id")'),
    'sem .select("id") o update nao devolve as linhas afetadas, e uma venda barrada pela RLS passaria como sucesso',
  );
  assert(
    trecho.includes('.length === 0'),
    'zero linha afetada precisa virar erro, nao "ok"',
  );
  assert(
    /RLS não permite|RLS nao permite/.test(trecho),
    'a mensagem precisa dizer ao usuario que a venda nao existe ou a RLS barrou',
  );
});

Deno.test('tarefa e atividade pelo client de servico; estagio pelo client do usuario', async () => {
  const s = await Deno.readTextFile(fonte);
  // Insert de agenda_events/activities roda como motor de automacao...
  assert(
    s.includes('await admin.from(plano.tabela).insert(plano.linha)'),
    'os inserts do plano precisam usar o client de servico',
  );
  // ...mas mexer na venda passa pela RLS do proprio usuario.
  assert(
    s.includes('await userClient\n              .from("sales")') ||
      s.includes('userClient\n              .from("sales")'),
    'a mudanca de estagio precisa usar o client do usuario, para a RLS de sales valer',
  );
});

Deno.test('o vendedor sai do JWT, nunca do payload', async () => {
  const s = await Deno.readTextFile(fonte);
  const sp = s.indexOf('.eq("auth_user_id", userId)');
  assert(sp >= 0, 'o salesperson_id precisa ser resolvido pelo auth_user_id do JWT');
  assert(
    !/salesperson_id\s*[:=]\s*(payload|input_payload)/.test(s),
    'salesperson_id nunca pode vir do payload (IDOR)',
  );
});

Deno.test('nenhuma acao e marcada ok sem ter gravado', async () => {
  const s = await Deno.readTextFile(fonte);
  assert(!/simulad/i.test(s), 'a palavra "simulado" nao pode voltar ao executor');
  // O status "ok" de acao so aparece no ramo que passou pela gravacao.
  const okAcao = s.indexOf('status: "ok", detail: plano.detalhe');
  assert(okAcao >= 0, 'o sucesso da acao precisa citar o detalhe do plano executado');
  const erroAntes = s.lastIndexOf('if (error) {', okAcao);
  assert(erroAntes >= 0 && erroAntes < okAcao, 'o "ok" tem de estar depois da checagem de erro');
});

Deno.test('execution_count entra no select, senao o contador volta a 1', async () => {
  const s = await Deno.readTextFile(fonte);
  assert(
    s.includes('.select("id, is_active, nodes, edges, execution_count")'),
    'sem execution_count no select, (wf.execution_count ?? 0) + 1 grava sempre 1',
  );
});

// O executor irmao (execute-workflow) tinha a MESMA linha com o mesmo defeito:
// callerClient.from("sales").update(...).eq(...) sem olhar linha afetada, e o
// histórico em automation_runs registrava status "success" para venda que a
// RLS barrou.
Deno.test('execute-workflow tambem verifica a linha afetada no estagio', async () => {
  const s = await Deno.readTextFile(new URL('../execute-workflow/index.ts', import.meta.url));
  const update = s.indexOf('.update({ stage: u.stage })');
  assert(update >= 0, 'a mudanca de estagio precisa continuar existindo');
  assert(
    s.slice(update, update + 200).includes('.select("id")'),
    'sem .select("id") a RLS barrada passaria como sucesso',
  );
  assert(
    /\.length === 0/.test(s.slice(s.indexOf('em.action === "update_stage"'), s.indexOf('em.action === "update_stage"') + 500)),
    'zero linha afetada precisa virar erro no resultado da acao',
  );
});
