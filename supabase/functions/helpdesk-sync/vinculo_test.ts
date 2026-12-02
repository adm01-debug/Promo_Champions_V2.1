import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {
  chaveDeEmail,
  emailsDosTickets,
  paginar,
  paginarPorCursor,
  resolverVinculo,
  type TicketBruto,
} from './vinculo.ts';

const ticket = (over: Partial<TicketBruto> = {}): TicketBruto => ({
  external_id: '1',
  subject: 'assunto',
  description: 'descricao',
  status: 'open',
  priority: 'normal',
  requester_email: 'alguem@cliente.com',
  created_at: '2026-12-01T00:00:00Z',
  resolved_at: null,
  ...over,
});

Deno.test('chaveDeEmail normaliza caixa e espaco, e trata vazio como ausente', () => {
  assertEquals(chaveDeEmail('  Alguem@Cliente.COM '), 'alguem@cliente.com');
  assertEquals(chaveDeEmail(''), null);
  assertEquals(chaveDeEmail('   '), null);
  assertEquals(chaveDeEmail(null), null);
  assertEquals(chaveDeEmail(undefined), null);
});

Deno.test('emailsDosTickets devolve distintos e ignora ausentes', () => {
  const emails = emailsDosTickets([
    ticket({ requester_email: 'A@x.com' }),
    ticket({ requester_email: 'a@x.com' }),
    ticket({ requester_email: null }),
    ticket({ requester_email: 'b@y.com' }),
  ]);
  assertEquals(emails.sort(), ['a@x.com', 'b@y.com']);
});

Deno.test('ticket sem conta resolvida NAO e gravado', () => {
  const mapa = new Map([['conhecido@x.com', 'conta-1']]);
  const r = resolverVinculo(
    [
      ticket({ external_id: 'tem', requester_email: 'conhecido@x.com' }),
      ticket({ external_id: 'desconhecido', requester_email: 'ninguem@y.com' }),
      ticket({ external_id: 'sem-email', requester_email: null }),
    ],
    mapa,
    'zendesk'
  );
  assertEquals(r.linhas.map(l => l.external_id), ['tem']);
  assertEquals(r.linhas[0].account_id, 'conta-1');
  assertEquals(r.sem_conta.map(s => s.external_id).sort(), ['desconhecido', 'sem-email']);
});

Deno.test('nenhum ticket cai numa conta qualquer quando o mapa esta vazio', () => {
  const r = resolverVinculo([ticket(), ticket({ external_id: '2' })], new Map(), 'intercom');
  assertEquals(r.linhas.length, 0);
  assertEquals(r.sem_conta.length, 2);
});

Deno.test('override vale para todos os tickets da chamada', () => {
  const r = resolverVinculo(
    [ticket({ external_id: 'a' }), ticket({ external_id: 'b', requester_email: null })],
    new Map(),
    'freshdesk',
    'conta-escolhida'
  );
  assertEquals(r.linhas.length, 2);
  assertEquals(new Set(r.linhas.map(l => l.account_id)), new Set(['conta-escolhida']));
  assertEquals(r.sem_conta.length, 0);
});

Deno.test('o e-mail casa sem depender de caixa', () => {
  const r = resolverVinculo(
    [ticket({ requester_email: 'Maria.Silva@Cliente.com' })],
    new Map([['maria.silva@cliente.com', 'conta-9']]),
    'zendesk'
  );
  assertEquals(r.linhas[0].account_id, 'conta-9');
});

Deno.test('a linha carrega source e os campos do ticket', () => {
  const r = resolverVinculo(
    [ticket({ external_id: '77', subject: 'Pedido atrasado', status: 'pending' })],
    new Map([['alguem@cliente.com', 'c1']]),
    'freshdesk'
  );
  assertEquals(r.linhas[0].source, 'freshdesk');
  assertEquals(r.linhas[0].external_id, '77');
  assertEquals(r.linhas[0].subject, 'Pedido atrasado');
  assertEquals(r.linhas[0].status, 'pending');
});

Deno.test('paginar para quando a pagina vem incompleta', async () => {
  const paginas: number[] = [];
  const r = await paginar(
    async p => {
      paginas.push(p);
      return p === 1 ? Array(3).fill('x') : ['y'];
    },
    3,
    10
  );
  assertEquals(paginas, [1, 2]);
  assertEquals(r.itens.length, 4);
  assertEquals(r.truncado, false);
  assertEquals(r.paginas, 2);
});

Deno.test('paginar marca truncado quando o teto bate', async () => {
  const r = await paginar(async () => Array(2).fill('x'), 2, 3);
  assertEquals(r.itens.length, 6);
  assertEquals(r.truncado, true);
  assertEquals(r.paginas, 3);
});

Deno.test('paginar nao pede pagina nenhuma a mais quando a primeira ja vem vazia', async () => {
  let chamadas = 0;
  const r = await paginar(
    async () => {
      chamadas += 1;
      return [];
    },
    50,
    5
  );
  assertEquals(chamadas, 1);
  assertEquals(r.itens.length, 0);
  assertEquals(r.truncado, false);
});

Deno.test('paginarPorCursor segue o cursor e para quando ele acaba', async () => {
  const vistos: Array<string | null> = [];
  const r = await paginarPorCursor(async cursor => {
    vistos.push(cursor);
    if (cursor === null) return { itens: ['a', 'b'], proximo: 'c2' };
    return { itens: ['c'], proximo: null };
  });
  assertEquals(vistos, [null, 'c2']);
  assertEquals(r.itens, ['a', 'b', 'c']);
  assertEquals(r.truncado, false);
});

Deno.test('paginarPorCursor marca truncado no teto', async () => {
  const r = await paginarPorCursor(async () => ({ itens: ['x'], proximo: 'sempre' }), 4);
  assertEquals(r.paginas, 4);
  assertEquals(r.truncado, true);
  assertEquals(r.itens.length, 4);
});
