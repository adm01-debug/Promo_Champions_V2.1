// `notifications.user_id` é o id de login (auth.users), não `salespeople.id`:
// o sino e a RLS filtram por `auth.uid()`. Exceção: churn de vendedor sem login,
// que admin/gestor leem no histórico. Estes testes executam as edge functions
// com um PostgREST falso e olham o que elas realmente gravam.
//
// Sem import de std: roda onde deno.land é bloqueado.

type Row = Record<string, unknown>;
type Handler = (req: Request) => Promise<Response>;

const SEGREDO = 'segredo-de-teste';

function iguais(obtido: unknown, esperado: unknown, oque: string) {
  const a = JSON.stringify(obtido);
  const b = JSON.stringify(esperado);
  if (a !== b) throw new Error(`${oque}: esperado ${b}, obtido ${a}`);
}

const handlers = new Map<string, Handler>();

async function carregar(nome: string): Promise<Handler> {
  const pronto = handlers.get(nome);
  if (pronto) return pronto;

  const serveOriginal = Deno.serve;
  const envOriginal = Deno.env.get;
  let handler: Handler | undefined;
  Deno.serve = ((h: Handler) => {
    handler = h;
    return {};
  }) as unknown as typeof Deno.serve;
  Deno.env.get = ambienteFalso;
  try {
    await import(`../${nome}/index.ts`);
  } finally {
    Deno.serve = serveOriginal;
    Deno.env.get = envOriginal;
  }
  if (!handler) throw new Error(`${nome} não registrou handler`);
  handlers.set(nome, handler);
  return handler;
}

function ambienteFalso(chave: string): string | undefined {
  if (chave === 'ALLOWED_ORIGINS') return undefined;
  return chave.endsWith('_URL') ? 'http://banco.teste' : SEGREDO;
}

/** Devolve só as colunas pedidas no `select`, inclusive as do embed do vendedor. */
function projetar(linha: Row, select: string, tabelas: Record<string, Row[]>): Row {
  const vendedores = tabelas.salespeople ?? [];
  if (select.startsWith('*')) {
    const embed = /salespeople:created_by\(([^)]*)\)/.exec(select);
    if (!embed) return linha;
    const vendedor = vendedores.find(v => v.id === linha.created_by);
    return {
      ...linha,
      salespeople: vendedor ? projetar(vendedor, embed[1], tabelas) : null,
    };
  }
  // Embeds de `tasks` (`clients!tasks_client_id_fkey(name)`): junta pela coluna da FK.
  const embeds: Row = {};
  const semEmbeds = select.replace(
    /,\s*(\w+)!tasks_(\w+)_fkey\(([^)]*)\)/g,
    (_, tabela: string, coluna: string, campos: string) => {
      const alvo = linha[coluna]
        ? tabelas[tabela]?.find(l => l.id === linha[coluna])
        : undefined;
      embeds[tabela] = alvo ? projetar(alvo, campos, tabelas) : null;
      return '';
    }
  );
  const colunas = semEmbeds.split(',').map(c => c.trim());
  return { ...Object.fromEntries(colunas.map(c => [c, linha[c]])), ...embeds };
}

/** Aplica os filtros `eq`/`in`/`is.null` da URL, inclusive em chave de jsonb (`a->>b`). */
function filtrar(linhas: Row[], filtros: URLSearchParams): Row[] {
  for (const [coluna, filtro] of filtros) {
    // Paginação não filtra; `gte` é a janela do pode fechar, irrelevante no teste dele.
    const paginacao = ['select', 'order', 'offset', 'limit'].includes(coluna);
    if (paginacao || filtro.startsWith('gte.')) continue;
    if (filtro === 'is.null') {
      linhas = linhas.filter(l => l[coluna] == null);
      continue;
    }
    const partes = /^(?:eq\.(.*)|in\.\((.*)\))$/.exec(filtro);
    if (!partes) throw new Error(`filtro não suportado: ${coluna}=${filtro}`);
    const aceitos = (partes[1] ?? partes[2]).replaceAll('"', '').split(',');
    const [base, chave] = coluna.split('->>');
    linhas = linhas.filter(l =>
      aceitos.includes(String(chave ? (l[base] as Row)?.[chave] : l[base]))
    );
  }
  return linhas;
}

async function executar(
  nome: string,
  req: Request,
  tabelas: Record<string, Row[]>,
  falhaAoLer?: string
) {
  const handler = await carregar(nome);
  const gravado: Record<string, Row[]> = {};

  const fetchOriginal = globalThis.fetch;
  const envOriginal = Deno.env.get;
  Deno.env.get = ambienteFalso;
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const pedido = new Request(input, init);
    const url = new URL(pedido.url);
    const tabela = url.pathname.replace('/rest/v1/', '');
    const unico = pedido.headers.get('Accept')?.includes('pgrst.object') ?? false;
    let linhas: Row[] = [];

    if (tabela.startsWith('rpc/')) return Response.json(0);

    if (pedido.method === 'GET') {
      if (tabela === falhaAoLer) {
        return Response.json({ message: 'falhou' }, { status: 500 });
      }
      linhas = tabelas[tabela] ?? [];
      // A consulta de tarefas da renovação usa `ilike`, que o falso não filtra.
      const tarefasDoChurn = tabela === 'tasks' && nome === 'detect-client-churn-alerts';
      if (tabela === 'notifications' || tarefasDoChurn) {
        // Como o PostgREST: no máximo 1000 linhas por resposta.
        const de = Number(url.searchParams.get('offset') ?? 0);
        const limite = Math.min(Number(url.searchParams.get('limit') ?? 1000), 1000);
        linhas = filtrar(linhas, url.searchParams).slice(de, de + limite);
      }
      if (tabela === 'salespeople') {
        const id = url.searchParams.get('id') ?? '';
        const ids = id.replace(/^(eq\.|in\.\()|\)$/g, '').replaceAll('"', '').split(',');
        linhas = linhas.filter(l => ids.includes(String(l.id)));
      }
      const select = url.searchParams.get('select') ?? '*';
      linhas = linhas.map(l => projetar(l, select, tabelas));
    } else if (pedido.method === 'POST') {
      const corpo = await pedido.json();
      linhas = Array.isArray(corpo) ? corpo : [corpo];
      (gravado[tabela] ??= []).push(...linhas);
      linhas = linhas.map((l, i) => ({ id: `${tabela}-${i}`, ...l }));
    }

    return Response.json(unico ? (linhas[0] ?? null) : linhas);
  }) as typeof fetch;

  try {
    const res = await handler(req);
    return { status: res.status, corpo: await res.json(), gravado };
  } finally {
    globalThis.fetch = fetchOriginal;
    Deno.env.get = envOriginal;
  }
}

const cron = () =>
  new Request('http://edge.teste', {
    method: 'POST',
    headers: { 'X-Cron-Secret': SEGREDO },
  });

const COM_LOGIN = '11111111-1111-4111-8111-111111111111';
const SEM_LOGIN = '22222222-2222-4222-8222-222222222222';
const LOGIN = '33333333-3333-4333-8333-333333333333';
const vendedores: Row[] = [
  { id: COM_LOGIN, name: 'Ana', auth_user_id: LOGIN },
  { id: SEM_LOGIN, name: 'Bia', auth_user_id: null },
];
const segredos: Row[] = [{ value: SEGREDO }];

// O supabase-js das funções liga o auto refresh do auth (timer) fora do browser.
const opcoes = { sanitizeOps: false, sanitizeResources: false };

Deno.test({
  ...opcoes,
  name: 'churn: aviso vai para o login; sem login fica no histórico com o id de vendedor',
  async fn() {
    const antiga = new Date(Date.now() - 70 * 86400000).toISOString();
    const { status, corpo, gravado } = await executar(
      'detect-client-churn-alerts',
      cron(),
      {
        _internal_secrets: segredos,
        churn_alert_settings: [
          { enabled: true, min_level: 'high', auto_task_enabled: true },
        ],
        sales: [COM_LOGIN, SEM_LOGIN].map(id => ({
          salesperson_id: id,
          client_name: 'Cliente',
          created_at: antiga,
          status: 'won',
        })),
        salespeople: vendedores,
      }
    );

    iguais(status, 200, 'status');
    iguais(corpo.created, 2, 'avisos criados');
    iguais(
      gravado.notifications.map(n => n.user_id),
      [LOGIN, SEM_LOGIN],
      'destinatários'
    );
    iguais(
      gravado.tasks.map(t => t.salesperson_id),
      [COM_LOGIN, SEM_LOGIN],
      'donos das tarefas'
    );
  },
});

Deno.test({
  ...opcoes,
  name: 'orçamento expirando: aviso vai para o login; sem login não grava',
  async fn() {
    const { status, gravado } = await executar('check-quote-expiration', cron(), {
      _internal_secrets: segredos,
      quotes: [COM_LOGIN, SEM_LOGIN, null].map((dono, i) => ({
        id: `q${i}`,
        created_by: dono,
        client_name: 'Cliente',
        quote_number: `ORC-${i}`,
        valid_until: '2099-01-01',
      })),
      salespeople: vendedores,
    });

    iguais(status, 200, 'status');
    iguais(
      gravado.notifications.map(n => n.user_id),
      [LOGIN],
      'destinatários'
    );
  },
});

Deno.test({
  ...opcoes,
  name: 'renovação: aviso vai para o login e a tarefa continua com o vendedor',
  async fn() {
    const em = (dias: number) =>
      new Date(Date.now() + dias * 86400000).toISOString().slice(0, 10);
    const { status, gravado } = await executar('renewal-automation', cron(), {
      _internal_secrets: segredos,
      renewals: [COM_LOGIN, SEM_LOGIN].map(dono => ({
        id: `r-${dono}`,
        account_id: 'conta',
        contract_value: 1000,
        renewal_date: em(20),
        status: 'upcoming',
        owner_salesperson_id: dono,
      })),
      salespeople: vendedores,
    });

    iguais(status, 200, 'status');
    iguais(
      gravado.notifications.map(n => n.user_id),
      [LOGIN],
      'destinatários'
    );
    iguais(
      gravado.tasks.map(t => t.salesperson_id),
      [COM_LOGIN, SEM_LOGIN],
      'donos das tarefas'
    );
  },
});

Deno.test({
  ...opcoes,
  name: "pode fechar: o dono do orçamento recebe a tarefa e o aviso",
  async fn() {
    const req = new Request('http://edge.teste', {
      method: 'POST',
      headers: { 'x-zapp-secret': SEGREDO },
      body: JSON.stringify({
        evento: 'venda.pode_fechar.v1',
        telefone: '5511999998888',
        texto: 'pode fechar',
        externalId: 'm1',
      }),
    });
    const { status, gravado } = await executar('receive-pode-fechar', req, {
      clients: [{ id: 'c1', name: 'Cliente', phone: '(11) 99999-8888' }],
      quotes: [
        {
          id: 'q1',
          status: 'sent',
          client_id: 'c1',
          created_by: COM_LOGIN,
          sale_id: null,
        },
      ],
      salespeople: vendedores,
    });

    iguais(status, 200, 'status');
    iguais(
      gravado.tasks.map(t => t.salesperson_id),
      [COM_LOGIN],
      'dono da tarefa'
    );
    iguais(
      gravado.notifications.map(n => n.user_id),
      [LOGIN],
      'destinatário'
    );
  },
});

const lido = (user_id: string, type: string, metadata: Row): Row => ({
  user_id,
  type,
  metadata,
  read_at: new Date().toISOString(),
});

const orcamentos = () => ({
  _internal_secrets: segredos,
  quotes: ['q0', 'q1'].map(id => ({
    id,
    created_by: COM_LOGIN,
    client_name: 'Cliente',
    quote_number: id,
    valid_until: '2099-01-01',
  })),
  salespeople: vendedores,
});

const renovacoes = () => ({
  _internal_secrets: segredos,
  renewals: ['r0', 'r1'].map(id => ({
    id,
    account_id: 'conta',
    contract_value: 1000,
    renewal_date: new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10),
    status: 'upcoming',
    owner_salesperson_id: COM_LOGIN,
  })),
  salespeople: vendedores,
});

Deno.test({
  ...opcoes,
  name: 'orçamento expirando: não repete o aviso, mesmo já lido',
  async fn() {
    const { gravado } = await executar('check-quote-expiration', cron(), {
      ...orcamentos(),
      notifications: [
        lido(LOGIN, 'quote_expiring', { quote_id: 'q0', valid_until: '2099-01-01' }),
        // Outro destinatário não bloqueia o aviso de quem ainda não recebeu.
        lido(SEM_LOGIN, 'quote_expiring', { quote_id: 'q1', valid_until: '2099-01-01' }),
      ],
    });

    iguais(
      gravado.notifications.map(n => (n.metadata as Row).quote_id),
      ['q1'],
      'orçamentos avisados'
    );
  },
});

Deno.test({
  ...opcoes,
  name: 'orçamento expirando: validade nova avisa de novo e fica gravada',
  async fn() {
    const { gravado } = await executar('check-quote-expiration', cron(), {
      ...orcamentos(),
      notifications: [
        lido(LOGIN, 'quote_expiring', { quote_id: 'q0', valid_until: '2098-12-01' }),
        // Aviso antigo, sem `valid_until`: não dá para saber a validade avisada.
        lido(LOGIN, 'quote_expiring', { quote_id: 'q1' }),
      ],
    });

    iguais(
      gravado.notifications.map(n => n.metadata),
      [
        { quote_id: 'q0', valid_until: '2099-01-01' },
        { quote_id: 'q1', valid_until: '2099-01-01' },
      ],
      'metadata dos avisos'
    );
  },
});

Deno.test({
  ...opcoes,
  name: 'renovação: acha o aviso já enviado além das 1000 primeiras linhas',
  async fn() {
    // Repetições antigas, gravadas com o id de vendedor, vêm antes na resposta.
    const antigas = Array.from({ length: 1000 }, () =>
      lido(COM_LOGIN, 'renewal_urgent', { renewal_id: 'r0', bucket: 30 })
    );
    const { corpo, gravado } = await executar('renewal-automation', cron(), {
      ...renovacoes(),
      notifications: [
        ...antigas,
        lido(LOGIN, 'renewal_urgent', { renewal_id: 'r0', bucket: 30 }),
        lido(LOGIN, 'renewal_urgent', { renewal_id: 'r1', bucket: 30 }),
      ],
    });

    iguais(corpo.notifications_created, 0, 'avisos criados');
    iguais(gravado.notifications ?? [], [], 'avisos gravados');
  },
});

Deno.test({
  ...opcoes,
  name: 'renovação: não repete na mesma faixa de dias; faixa nova avisa',
  async fn() {
    const { corpo, gravado } = await executar('renewal-automation', cron(), {
      ...renovacoes(),
      notifications: [
        lido(LOGIN, 'renewal_urgent', { renewal_id: 'r0', bucket: 30 }),
        // r1 só foi avisada na faixa anterior (60 dias).
        lido(LOGIN, 'renewal_upcoming', { renewal_id: 'r1', bucket: 60 }),
      ],
    });

    iguais(corpo.notifications_created, 1, 'avisos criados');
    iguais(
      gravado.notifications.map(n => (n.metadata as Row).renewal_id),
      ['r1'],
      'renovações avisadas'
    );
  },
});

Deno.test({
  ...opcoes,
  name: 'sem conseguir ler os avisos existentes, não insere aviso',
  async fn() {
    const orcamento = await executar(
      'check-quote-expiration',
      cron(),
      orcamentos(),
      'notifications'
    );
    iguais(orcamento.status, 200, 'status do orçamento');
    iguais(orcamento.gravado.notifications ?? [], [], 'avisos de orçamento');

    const renovacao = await executar(
      'renewal-automation',
      cron(),
      renovacoes(),
      'notifications'
    );
    iguais(renovacao.status, 500, 'status da renovação');
    iguais(renovacao.gravado.notifications ?? [], [], 'avisos de renovação');
    iguais(renovacao.gravado.tasks.length, 1, 'a tarefa é criada mesmo assim');
  },
});

const churn = (clientes: Row[], tasks: Row[]) => ({
  _internal_secrets: segredos,
  churn_alert_settings: [{ enabled: true, min_level: 'high', auto_task_enabled: true }],
  sales: clientes.map(c => ({
    salesperson_id: COM_LOGIN,
    created_at: new Date(Date.now() - 200 * 86400000).toISOString(),
    status: 'won',
    ...c,
  })),
  salespeople: vendedores,
  tasks,
});

const tarefa = (title: string, extra: Row = {}): Row => ({
  salesperson_id: COM_LOGIN,
  client_id: null,
  status: 'pending',
  deleted_at: null,
  title,
  ...extra,
});

Deno.test({
  ...opcoes,
  name: 'churn crítico: avisa com prioridade aceita pelo banco e cria a tarefa',
  async fn() {
    const { corpo, gravado } = await executar(
      'detect-client-churn-alerts',
      cron(),
      churn([{ client_name: 'Cliente' }], [])
    );

    iguais(corpo.created, 1, 'avisos criados');
    iguais(
      gravado.notifications.map(n => n.priority),
      ['critical'],
      'prioridade do aviso'
    );
    iguais(corpo.tasks_created, 1, 'tarefas criadas');
  },
});

Deno.test({
  ...opcoes,
  name: 'churn: não cria tarefa para quem já tem tarefa aberta do mesmo cliente',
  async fn() {
    // Mais de 1000 tarefas abertas: a que importa vem na segunda página.
    const outras = Array.from({ length: 1000 }, (_, i) => tarefa(`Outra ${i}`));
    const { corpo, gravado } = await executar(
      'detect-client-churn-alerts',
      cron(),
      churn(
        [
          { client_name: 'Acme', client_id: 'c-acme' },
          { client_name: 'Beta (SP)' },
          { client_name: 'Ana' },
          { client_name: 'Delta' },
        ],
        [
          ...outras,
          tarefa('Retomar contato', { client_id: 'c-acme' }),
          tarefa('Ligar para beta (sp) amanhã', { status: 'in_progress' }),
          // Não contam: outra palavra, concluída, na lixeira e de outro vendedor.
          tarefa('Analisar proposta'),
          tarefa('Ligar para Delta', { status: 'completed' }),
          tarefa('Ligar para Delta', { deleted_at: '2026-01-01T00:00:00Z' }),
          tarefa('Ligar para Delta', { salesperson_id: SEM_LOGIN }),
        ]
      )
    );

    iguais(corpo.created, 4, 'avisos criados');
    iguais(
      gravado.tasks.map(t => t.title),
      ['Follow-up de retenção · Ana', 'Follow-up de retenção · Delta'],
      'tarefas criadas'
    );
  },
});

Deno.test({
  ...opcoes,
  name: 'churn: reconhece a tarefa aberta pela venda ligada ou pelo cadastro do cliente',
  async fn() {
    const tabelas = churn(
      [
        { id: 'v-acme', client_name: 'Acme', client_id: 'c-acme' },
        { id: 'v-beta', client_name: 'Beta' },
        { id: 'v-delta', client_name: 'Delta' },
        { id: 'v-gama', client_name: 'Gama', client_id: 'c-gama' },
        { id: 'v-zeta', client_name: 'Zeta' },
      ],
      [
        // Nenhum título cita o cliente. Só a venda, como no formulário manual.
        tarefa('Enviar amostra', { sale_id: 'v-acme' }),
        // Tarefa com cadastro, venda do grupo sem `client_id`.
        tarefa("Cliente disse 'pode fechar'", { client_id: 'c-beta' }),
        // Venda cancelada não entra no grupo, mas a tarefa dela é do cliente.
        tarefa('Retomar proposta', { sale_id: 'v-delta-cancelada' }),
        // Venda com outra grafia do nome, mesmo `client_id` do grupo.
        tarefa('Cobrar retorno', { sale_id: 'v-gama-matriz' }),
      ]
    );
    (tabelas.sales as Row[]).push(
      {
        id: 'v-delta-cancelada',
        salesperson_id: COM_LOGIN,
        client_name: ' delta ',
        status: 'cancelled',
      },
      {
        id: 'v-gama-matriz',
        salesperson_id: COM_LOGIN,
        client_name: 'Gama Matriz',
        client_id: 'c-gama',
        status: 'cancelled',
      }
    );

    const { corpo, gravado } = await executar('detect-client-churn-alerts', cron(), {
      ...tabelas,
      clients: [{ id: 'c-beta', name: 'BETA' }],
    });

    iguais(corpo.created, 5, 'avisos criados');
    iguais(
      gravado.tasks.map(t => t.title),
      ['Follow-up de retenção · Zeta'],
      'tarefas criadas'
    );
  },
});

Deno.test({
  ...opcoes,
  name: 'churn: mesmo cliente com duas grafias ganha uma tarefa só',
  async fn() {
    const { corpo } = await executar(
      'detect-client-churn-alerts',
      cron(),
      churn(
        [
          { client_name: 'Gama', client_id: 'c-gama' },
          { client_name: 'Gama Ltda', client_id: 'c-gama' },
        ],
        []
      )
    );

    iguais(corpo.created, 2, 'avisos criados');
    iguais(corpo.tasks_created, 1, 'tarefas criadas');
  },
});

Deno.test({
  ...opcoes,
  name: 'churn: sem conseguir ler as tarefas, não grava nada',
  async fn() {
    const { status, gravado } = await executar(
      'detect-client-churn-alerts',
      cron(),
      churn([{ client_name: 'Cliente' }], []),
      'tasks'
    );

    iguais(status, 500, 'status');
    iguais(gravado, {}, 'nada gravado');
  },
});
