import { assertEquals, assertStringIncludes } from 'jsr:@std/assert@1';
import { ACOES_SUPORTADAS, avaliarCondicao, comparar, planejarAcao, tipoDoNo } from './passos.ts';

// Travam as tres regressoes que o executor tinha:
//  1. no de acao marcado "ok" com "(simulado)" sem gravar nada;
//  2. tipo do no lido de node.type, que a tela salva sempre como 'default';
//  3. condicao sem campo passando como verdadeira.

const AGORA = Date.parse('2026-12-02T03:00:00.000Z');
const VENDEDOR = '11111111-1111-1111-1111-111111111111';
const VENDA = '22222222-2222-2222-2222-222222222222';

Deno.test('tipo do no sai do data.kind quando a tela e a nova', () => {
  assertEquals(tipoDoNo({ id: 'x-1', type: 'default', data: { kind: 'action' } }), 'action');
});

Deno.test('tipo do no sai do prefixo do id nos workflows salvos antes', () => {
  // A tela antiga salvava `id: 'action-1764...'` com `type: 'default'`.
  assertEquals(tipoDoNo({ id: 'trigger-1', type: 'default', data: {} }), 'trigger');
  assertEquals(tipoDoNo({ id: 'condition-1764', type: 'default', data: {} }), 'condition');
  assertEquals(tipoDoNo({ id: 'action-1764', type: 'default', data: {} }), 'action');
});

Deno.test('no sem nenhum sinal de tipo devolve null, nao um palpite', () => {
  assertEquals(tipoDoNo({ id: 'abc', type: 'default', data: {} }), null);
});

Deno.test('condicao sem campo configurado nao passa mais como verdadeira', () => {
  const r = avaliarCondicao({}, { stage: 'won' });
  assertEquals(r.passou, false);
  assertEquals(r.status, 'skipped');
  assertStringIncludes(r.detalhe, 'sem campo configurado');
});

Deno.test('condicao com campo ausente no payload nao segue o ramo', () => {
  const r = avaliarCondicao({ conditionField: 'stage', conditionOp: 'eq', conditionValue: 'won' }, {});
  assertEquals(r.passou, false);
  assertStringIncludes(r.detalhe, 'não veio no payload');
});

Deno.test('condicao configurada compara o valor do payload', () => {
  const dados = { conditionField: 'stage', conditionOp: 'eq', conditionValue: 'won' };
  assertEquals(avaliarCondicao(dados, { stage: 'won' }).passou, true);
  assertEquals(avaliarCondicao(dados, { stage: 'lost' }).passou, false);
  assertStringIncludes(avaliarCondicao(dados, { stage: 'won' }).detalhe, 'verdadeiro');
});

Deno.test('comparar mantem a semantica de antes', () => {
  assertEquals(comparar('contains', 'Promo Brindes', 'brindes'), true);
  assertEquals(comparar('gt', 10, '5'), true);
  assertEquals(comparar('lt', 10, '5'), false);
  assertEquals(comparar('neq', 'a', 'b'), true);
  assertEquals(comparar('gt', 'texto', '5'), false);
  assertEquals(comparar('op_que_nao_existe', 1, '1'), false);
});

Deno.test('acao sem tipo nao e sucesso: nada executado', () => {
  const p = planejarAcao({ dados: {}, payload: {}, salespersonId: VENDEDOR, agora: AGORA });
  assertEquals(p.tipo, 'nao_executado');
  if (p.tipo === 'nao_executado') {
    assertEquals(p.status, 'skipped');
    assertStringIncludes(p.detalhe, 'nada foi executado');
  }
});

Deno.test('nenhum plano usa a palavra simulado', () => {
  const casos = [
    { dados: {}, payload: {} },
    { dados: { actionType: 'inventado' }, payload: {} },
    { dados: { actionType: 'create_task', config: { title: 'T' } }, payload: {} },
    { dados: { actionType: 'log_activity' }, payload: {} },
    { dados: { actionType: 'update_stage', config: { stage: 'won' } }, payload: { sale_id: VENDA } },
  ];
  for (const c of casos) {
    const p = planejarAcao({ ...c, salespersonId: VENDEDOR, agora: AGORA });
    const detalhe = p.tipo === 'nao_executado' ? p.detalhe : p.detalhe;
    assertEquals(/simulad/i.test(detalhe), false);
  }
});

Deno.test('tipo de acao desconhecido e pulado, nao marcado ok', () => {
  const p = planejarAcao({ dados: { actionType: 'send_rocket' }, payload: {}, salespersonId: VENDEDOR, agora: AGORA });
  assertEquals(p.tipo, 'nao_executado');
  if (p.tipo === 'nao_executado') {
    assertEquals(p.status, 'skipped');
    assertStringIncludes(p.detalhe, 'não é suportado');
  }
});

Deno.test('create_task planeja a linha de agenda_events com o vendedor do JWT', () => {
  const p = planejarAcao({
    dados: { actionType: 'create_task', config: { title: 'Ligar para o cliente', delay_hours: 2 } },
    payload: { sale_id: VENDA },
    salespersonId: VENDEDOR,
    agora: AGORA,
  });
  assertEquals(p.tipo, 'insert');
  if (p.tipo !== 'insert') return;
  assertEquals(p.tabela, 'agenda_events');
  assertEquals(p.linha.salesperson_id, VENDEDOR);
  assertEquals(p.linha.sale_id, VENDA);
  assertEquals(p.linha.title, 'Ligar para o cliente');
  assertEquals(p.linha.event_type, 'task');
  assertEquals(p.linha.scheduled_at, new Date(AGORA + 2 * 3600_000).toISOString());
  assertStringIncludes(p.detalhe, 'Ligar para o cliente');
});

Deno.test('log_activity planeja a linha de activities', () => {
  const p = planejarAcao({
    dados: { actionType: 'log_activity', config: { activity_type: 'call', notes: 'follow-up' } },
    payload: {},
    salespersonId: VENDEDOR,
    agora: AGORA,
  });
  assertEquals(p.tipo, 'insert');
  if (p.tipo !== 'insert') return;
  assertEquals(p.tabela, 'activities');
  assertEquals(p.linha.activity_type, 'call');
  assertEquals(p.linha.notes, 'follow-up');
  assertEquals(p.linha.sale_id, null);
});

Deno.test('tarefa e atividade sem vendedor do chamador viram erro, nao sucesso', () => {
  for (const actionType of ['create_task', 'log_activity']) {
    const p = planejarAcao({ dados: { actionType }, payload: {}, salespersonId: null, agora: AGORA });
    assertEquals(p.tipo, 'nao_executado');
    if (p.tipo === 'nao_executado') {
      assertEquals(p.status, 'error');
      assertStringIncludes(p.detalhe, 'salespeople.auth_user_id');
    }
  }
});

Deno.test('update_stage exige estagio no no e sale_id no payload', () => {
  const semEstagio = planejarAcao({
    dados: { actionType: 'update_stage' },
    payload: { sale_id: VENDA },
    salespersonId: VENDEDOR,
    agora: AGORA,
  });
  assertEquals(semEstagio.tipo, 'nao_executado');
  if (semEstagio.tipo === 'nao_executado') assertEquals(semEstagio.status, 'error');

  const semVenda = planejarAcao({
    dados: { actionType: 'update_stage', config: { stage: 'negotiation' } },
    payload: {},
    salespersonId: VENDEDOR,
    agora: AGORA,
  });
  assertEquals(semVenda.tipo, 'nao_executado');
  if (semVenda.tipo === 'nao_executado') assertStringIncludes(semVenda.detalhe, 'sale_id');

  const ok = planejarAcao({
    dados: { actionType: 'update_stage', config: { stage: ' negotiation ' } },
    payload: { sale_id: VENDA },
    salespersonId: VENDEDOR,
    agora: AGORA,
  });
  assertEquals(ok.tipo, 'update_stage');
  if (ok.tipo === 'update_stage') {
    assertEquals(ok.stage, 'negotiation');
    assertEquals(ok.saleId, VENDA);
  }
});

Deno.test('o vocabulario de acao e o do executor de automacoes', () => {
  assertEquals([...ACOES_SUPORTADAS], ['create_task', 'log_activity', 'update_stage']);
});
