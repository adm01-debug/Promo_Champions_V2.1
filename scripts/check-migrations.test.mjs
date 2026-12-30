// Testes de regressão da regra F0537: node --test scripts/check-migrations.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  colisoesDeVersaoNaFila,
  copiasIdenticas,
  findDestructiveWithoutScope,
  hasUtf8Bom,
  migrationsDasPrsAbertas,
  versoesJaAplicadasForaDeLista,
} from './check-migrations.mjs';

test('não acusa DELETE FROM com WHERE', () => {
  assert.deepEqual(findDestructiveWithoutScope('DELETE FROM public.sales WHERE id = 1;'), []);
});

test('acusa DELETE FROM sem WHERE', () => {
  assert.deepEqual(findDestructiveWithoutScope('DELETE FROM public.sales;'), [
    'DELETE FROM sem WHERE',
  ]);
});

test('acusa TRUNCATE', () => {
  assert.deepEqual(findDestructiveWithoutScope('TRUNCATE public.sales;'), [
    'TRUNCATE (limpa a tabela inteira, não aceita WHERE)',
  ]);
});

test('acusa TRUNCATE ... CASCADE', () => {
  assert.deepEqual(findDestructiveWithoutScope('TRUNCATE public.sales CASCADE;'), [
    'TRUNCATE (limpa a tabela inteira, não aceita WHERE)',
  ]);
});

test('não acusa hardening: REVOKE TRUNCATE e trigger ON TRUNCATE', () => {
  assert.deepEqual(
    findDestructiveWithoutScope(
      'REVOKE TRUNCATE ON public.sales FROM anon; ' +
        'CREATE TRIGGER t AFTER TRUNCATE ON public.sales FOR EACH STATEMENT EXECUTE FUNCTION public.f();',
    ),
    [],
  );
});

test('acusa TRUNCATE mesmo com REVOKE na mesma migration', () => {
  assert.deepEqual(
    findDestructiveWithoutScope('REVOKE ALL ON public.sales FROM anon; TRUNCATE public.sales;'),
    ['TRUNCATE (limpa a tabela inteira, não aceita WHERE)'],
  );
});

test('não acusa DROP TABLE nem DROP FUNCTION', () => {
  assert.deepEqual(
    findDestructiveWithoutScope('DROP TABLE public.old_stuff; DROP FUNCTION public.dead_fn();'),
    [],
  );
});

test('acusa cada statement destrutivo separadamente no mesmo arquivo', () => {
  const sql = 'TRUNCATE public.a; DELETE FROM public.b WHERE x = 1; DELETE FROM public.c;';
  assert.deepEqual(findDestructiveWithoutScope(sql), [
    'TRUNCATE (limpa a tabela inteira, não aceita WHERE)',
    'DELETE FROM sem WHERE',
  ]);
});

test('não acusa DELETE dentro de bloco DO $$ ... $$ com WHERE', () => {
  const sql = 'DO $$ BEGIN DELETE FROM public.sales WHERE archived_at < now(); END $$;';
  assert.deepEqual(findDestructiveWithoutScope(sql), []);
});

test('acusa DELETE sem WHERE dentro de bloco DO $$ ... $$', () => {
  const sql = 'DO $$ BEGIN DELETE FROM public.sales; END $$;';
  assert.deepEqual(findDestructiveWithoutScope(sql), ['DELETE FROM sem WHERE']);
});
test('hasUtf8Bom acusa BOM UTF-8 no inicio do arquivo', () => {
  assert.equal(hasUtf8Bom(Buffer.from([0xef, 0xbb, 0xbf, 0x2d, 0x2d, 0x20])), true);
});

test('hasUtf8Bom aceita SQL sem BOM', () => {
  assert.equal(hasUtf8Bom(Buffer.from('-- migration\nCREATE TABLE x ();', 'utf8')), false);
});

test('hasUtf8Bom ignora arquivo vazio e truncado', () => {
  assert.equal(hasUtf8Bom(Buffer.from([])), false);
  assert.equal(hasUtf8Bom(Buffer.from([0xef, 0xbb])), false);
});

// --- Regra 9: colisão de versão com a fila de PRs abertas --------------------
// Contexto: em 2026-12-18 três pares de PRs abertas escolheram a mesma versão
// (#1591×#1665, #1592×#1668, #1653×#1658). A regra 2 não via nada, porque ela
// compara só os arquivos da árvore. O ledger registra cada versão uma vez só,
// então a segunda a ser mergeada seria pulada em silêncio em produção.

test('regra 9: acusa versão já usada por outra PR aberta', () => {
  const minhas = new Map([['20270120000000', '20270120000000_religa_aviso.sql']]);
  const fila = [
    { numero: 1591, paths: ['supabase/migrations/20270120000000_reaplica_guarda.sql'] },
  ];
  const problemas = colisoesDeVersaoNaFila(minhas, fila, 1665);
  assert.equal(problemas.length, 1);
  assert.match(problemas[0], /20270120000000/);
  assert.match(problemas[0], /#1591/);
  assert.match(problemas[0], /PULADA EM SIL/);
});

test('regra 9: não acusa a própria PR', () => {
  const minhas = new Map([['20270120000000', '20270120000000_religa_aviso.sql']]);
  const fila = [
    { numero: 1665, paths: ['supabase/migrations/20270120000000_religa_aviso.sql'] },
  ];
  assert.deepEqual(colisoesDeVersaoNaFila(minhas, fila, 1665), []);
});

test('regra 9: número da PR vem como texto do GITHUB_REF e ainda assim é excluído', () => {
  const minhas = new Map([['20270120000000', '20270120000000_religa_aviso.sql']]);
  const fila = [
    { numero: 1665, paths: ['supabase/migrations/20270120000000_religa_aviso.sql'] },
  ];
  assert.deepEqual(colisoesDeVersaoNaFila(minhas, fila, '1665'), []);
});

test('regra 9: versões diferentes não colidem', () => {
  const minhas = new Map([['20270214000000', '20270214000000_religa_aviso.sql']]);
  const fila = [
    { numero: 1591, paths: ['supabase/migrations/20270120000000_reaplica_guarda.sql'] },
    { numero: 1592, paths: ['supabase/migrations/20270121000000_corrige_guarda.sql'] },
  ];
  assert.deepEqual(colisoesDeVersaoNaFila(minhas, fila, 1665), []);
});

test('regra 9: ignora arquivo fora de supabase/migrations e nome fora do padrão', () => {
  const minhas = new Map([['20270120000000', '20270120000000_religa_aviso.sql']]);
  const fila = [
    { numero: 1, paths: ['docs/20270120000000_nota.sql', 'supabase/migrations/leia-me.md'] },
  ];
  assert.deepEqual(colisoesDeVersaoNaFila(minhas, fila, 1665), []);
});

test('regra 9: acusa todas as colisões quando o PR adiciona mais de uma migration', () => {
  const minhas = new Map([
    ['20270120000000', '20270120000000_a.sql'],
    ['20270121000000', '20270121000000_b.sql'],
  ]);
  const fila = [
    { numero: 1591, paths: ['supabase/migrations/20270120000000_outra.sql'] },
    { numero: 1592, paths: ['supabase/migrations/20270121000000_outra.sql'] },
  ];
  assert.equal(colisoesDeVersaoNaFila(minhas, fila, 1665).length, 2);
});

test('regra 9: cópia idêntica em outra PR não é colisão; conteúdo ou nome diferente continua sendo', async () => {
  const nome = '20270120000000_a.sql';
  const path = `supabase/migrations/${nome}`;
  const minhas = new Map([['20270120000000', nome]]);
  const fila = [
    { numero: 1, head: 'h1', paths: [path] }, // mesmo arquivo
    { numero: 2, head: 'h2', paths: [path] }, // mesmo nome, outro conteúdo
    { numero: 3, head: 'h3', paths: ['supabase/migrations/20270120000000_outra.sql'] },
    { numero: 4, head: 'h4', paths: [path] }, // API respondeu erro
    { numero: 5, head: 'h5', paths: [path] }, // rede caiu no meio
  ];
  const sha = { h1: 'igual', h2: 'diferente', h3: 'igual' };
  const fetchImpl = async (url) => {
    const ref = url.split('ref=')[1];
    if (ref === 'h5') throw new Error('fetch failed');
    return { ok: ref in sha, json: async () => ({ sha: sha[ref] }) };
  };
  const identicas = await copiasIdenticas(minhas, fila, 1665, {
    repoSlug: 'dono/repo',
    token: 'tok',
    hashLocal: () => 'igual',
    fetchImpl,
  });
  assert.deepEqual([...identicas], [`1:${path}`]);
  const problemas = colisoesDeVersaoNaFila(minhas, fila, 1665, identicas);
  assert.deepEqual(
    problemas.map((p) => /#(\d+)/.exec(p)[1]),
    ['2', '3', '4', '5'],
  );
});

test('regra 9 (rede): monta a consulta, pagina e devolve as migrations por PR', async () => {
  const chamadas = [];
  const paginas = [
    {
      data: {
        repository: {
          pullRequests: {
            pageInfo: { hasNextPage: true, endCursor: 'c1' },
            nodes: [
              { number: 10, headRefOid: 'abc', files: { nodes: [{ path: 'supabase/migrations/1_a.sql' }] } },
            ],
          },
        },
      },
    },
    {
      data: {
        repository: {
          pullRequests: {
            pageInfo: { hasNextPage: false, endCursor: null },
            nodes: [{ number: 11, headRefOid: 'def', files: { nodes: [{ path: 'src/x.ts' }] } }],
          },
        },
      },
    },
  ];
  const fakeFetch = async (url, init) => {
    chamadas.push({ url, cursor: JSON.parse(init.body).variables.cursor });
    return { ok: true, json: async () => paginas[chamadas.length - 1] };
  };
  const r = await migrationsDasPrsAbertas('dono/repo', 'tok', fakeFetch);
  assert.equal(chamadas.length, 2);
  assert.equal(chamadas[0].cursor, null);
  assert.equal(chamadas[1].cursor, 'c1');
  assert.equal(chamadas[0].url, 'https://api.github.com/graphql');
  assert.deepEqual(r, [
    { numero: 10, head: 'abc', paths: ['supabase/migrations/1_a.sql'] },
    { numero: 11, head: 'def', paths: ['src/x.ts'] },
  ]);
});

test('regra 9 (rede): HTTP ruim vira erro, para o chamador transformar em aviso', async () => {
  const fakeFetch = async () => ({ ok: false, status: 403, json: async () => ({}) });
  await assert.rejects(() => migrationsDasPrsAbertas('dono/repo', 'tok', fakeFetch), /HTTP 403/);
});

test('regra 9 (rede): erro do GraphQL vira erro, não resultado vazio', async () => {
  const fakeFetch = async () => ({
    ok: true,
    json: async () => ({ errors: [{ message: 'sem permissão' }] }),
  });
  await assert.rejects(
    () => migrationsDasPrsAbertas('dono/repo', 'tok', fakeFetch),
    /sem permissão/,
  );
});

// Regra 4-bis: versão menor que a maior da base só passa com versão E sha256
// na lista scripts/db-audit/versoes-ja-aplicadas.json.
const LISTA = [
  {
    versao: '20270370000000',
    sha256: 'eca00a12638d74df6922fdaf1eddae7a6b06f20bbf9bd80db76aa6beca33bece',
    motivo: 'aplicada em producao antes do arquivo entrar no repo',
  },
];

test('versão já aplicada com o mesmo conteúdo passa', () => {
  assert.deepEqual(
    versoesJaAplicadasForaDeLista(
      LISTA,
      [
        {
          path: 'supabase/migrations/20270370000000_x.sql',
          versao: '20270370000000',
          sha256: 'eca00a12638d74df6922fdaf1eddae7a6b06f20bbf9bd80db76aa6beca33bece',
        },
      ],
      '20270379000000',
    ),
    [],
  );
});

test('versão já aplicada com conteúdo diferente reprova', () => {
  const recusas = versoesJaAplicadasForaDeLista(
    LISTA,
    [
      {
        path: 'supabase/migrations/20270370000000_x.sql',
        versao: '20270370000000',
        sha256: '0000000000000000000000000000000000000000000000000000000000000000',
      },
    ],
    '20270379000000',
  );
  assert.equal(recusas.length, 1);
  assert.match(recusas[0], /conteúdo é diferente do registrado/);
});

test('versão fora da lista reprova mesmo sendo menor que a maior da base', () => {
  const recusas = versoesJaAplicadasForaDeLista(
    LISTA,
    [
      {
        path: 'supabase/migrations/20270371000000_y.sql',
        versao: '20270371000000',
        sha256: 'eca00a12638d74df6922fdaf1eddae7a6b06f20bbf9bd80db76aa6beca33bece',
      },
    ],
    '20270379000000',
  );
  assert.equal(recusas.length, 1);
  assert.match(recusas[0], /não consta de/);
});

test('versão maior que a maior da base não passa por esta regra', () => {
  assert.deepEqual(
    versoesJaAplicadasForaDeLista(
      [],
      [
        {
          path: 'supabase/migrations/20270380000000_z.sql',
          versao: '20270380000000',
          sha256: 'eca00a12638d74df6922fdaf1eddae7a6b06f20bbf9bd80db76aa6beca33bece',
        },
      ],
      '20270379000000',
    ),
    [],
  );
});
