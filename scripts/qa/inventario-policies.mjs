#!/usr/bin/env node
/**
 * Etapa 023 (achado A-43) — inventário das policies permissivas.
 *
 * Problema: sobraram dezenas de policies `USING (true)` / `WITH CHECK (true)`
 * depois das etapas 018-022, e ninguém listou quais são desenho (tabela de
 * referência) e quais são buraco (dado de pessoa, de dinheiro ou credencial
 * exposto a qualquer usuário logado).
 *
 * Fonte: `docs/estado/policies-snapshot.json`, o snapshot normalizado do banco
 * real exportado por `scripts/check-rls-policies-diff.mjs --export`, e as
 * colunas de `supabase/schema.sql`, que é introspecção de catálogo do banco
 * oficial. Nenhum dos dois vem do texto das migrations — o achado A-43 é
 * justamente a divergência entre repositório e banco.
 *
 * Uso:
 *   node scripts/qa/inventario-policies.mjs          # reescreve o documento
 *   node scripts/qa/inventario-policies.mjs --check  # falha se estiver defasado
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const SNAPSHOT = join(ROOT, 'docs', 'estado', 'policies-snapshot.json');
const SCHEMA = join(ROOT, 'supabase', 'schema.sql');
const DOC = join(ROOT, 'docs', 'qa', '023-POLICIES-PERMISSIVAS.md');

const norm = s =>
  String(s ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
const ehTrue = s => ['true', '(true)'].includes(norm(s));

// Credencial: só sufixo. `email_template_id` não é e-mail de pessoa; `api_url` não é chave.
const CREDENCIAL =
  /(^|_)(token|secret|password|senha|api_key|apikey|credentials?|private_key|service_role_key)$/;

// Dado de pessoa: nome de coluna exato. `email_template_id`, `email_from`,
// `email_recipients` e `whatsapp_template` são configuração de disparo, não
// dado de pessoa — entraram como falso positivo na primeira versão deste script.
const PII = new Set([
  'email',
  'contact_email',
  'email_pessoal',
  'phone',
  'telefone',
  'celular',
  'whatsapp',
  'cpf',
  'cnpj',
  'birth_date',
  'birthday',
  'data_nascimento',
  'address',
  'endereco',
  'full_name',
  'nome_completo',
  'recipient',
  'destinatario',
  'linkedin',
  'instagram',
]);

// Dinheiro de pessoa: o que sai do bolso da empresa para alguém. Agregado de
// BI (`forecast_snapshots.weighted_amount`, `territories.total_revenue`) e
// preço de catálogo (`products.price`) são leitura ampla por desenho.
const DINHEIRO_PESSOAL = new Set([
  'comissao',
  'commission',
  'commission_value',
  'valor_comissao',
  'bonus',
  'bonus_amount',
  'valor_bonus',
  'premio',
  'premio_valor',
  'valor_premio',
  'prize',
  'prize_value',
  'payment',
  'payment_amount',
  'pagamento',
  'payout',
  'salary',
  'salario',
  'amount_paid',
]);

const DONO =
  /(^|_)(user_id|salesperson_id|owner_id|created_by|updated_by|requested_by|approved_by|assigned_to|assignee_id|closer_id|sdr_id|manager_id|reviewer_id|reactor_user_id)$/;

const SCHEMAS_DO_APP = new Set(['public']);

// Gamificação e ranking: o placar precisa ver o de todos, então leitura ampla é
// provável desenho. Fica dentro de "investigar" para conferência, não de "corrigir".
const GAMIFICACAO =
  /^(race_|salesperson_|league_|kudos$|achievements$|sales_streaks$|prize_wheel_)/;

function colunasPorTabela(schemaSql) {
  const map = new Map();
  const re = /CREATE TABLE (?:IF NOT EXISTS )?(public|private)\.(\w+) \(([\s\S]*?)\n\);/g;
  let m;
  while ((m = re.exec(schemaSql))) {
    const [, schema, tabela, corpo] = m;
    const cols = corpo
      .split('\n')
      .map(l => l.trim())
      .filter(l => /^[a-z_][a-z0-9_]*\s/.test(l))
      .map(l => l.split(/\s+/)[0]);
    map.set(`${schema}.${tabela}`, cols);
  }
  return map;
}

function decidir(policy, cols) {
  if (!SCHEMAS_DO_APP.has(policy.schema)) {
    return {
      decisao: 'fora-do-escopo',
      motivo: `schema \`${policy.schema}\` é da plataforma Supabase, não do app`,
    };
  }

  if (policy.roles !== 'authenticated') {
    return {
      decisao: 'descartada',
      motivo: `roles=${policy.roles} — não muda o que esse papel vê`,
    };
  }

  if (cols.length === 0) {
    const allTrue =
      norm(policy.comando) === 'all' && ehTrue(policy.using) && ehTrue(policy.with_check);
    return {
      decisao: 'investigar',
      motivo: allTrue
        ? 'tabela ausente de `supabase/schema.sql` e policy `ALL` com `USING` e `WITH CHECK` `true` — sem coluna para classificar; conferir no banco antes de corrigir'
        : 'tabela ausente de `supabase/schema.sql` — policy órfã (ver etapa 207)',
    };
  }

  const cred = cols.filter(c => CREDENCIAL.test(c));
  if (cred.length)
    return { decisao: 'corrigir', motivo: `coluna de credencial: ${cred.join(', ')}` };

  const pii = cols.filter(c => PII.has(c));
  if (pii.length)
    return { decisao: 'corrigir', motivo: `dado de pessoa: ${pii.join(', ')}` };

  const dinheiro = cols.filter(c => DINHEIRO_PESSOAL.has(c));
  if (dinheiro.length)
    return { decisao: 'corrigir', motivo: `dinheiro de pessoa: ${dinheiro.join(', ')}` };

  if (
    norm(policy.comando) === 'all' &&
    ehTrue(policy.using) &&
    ehTrue(policy.with_check)
  ) {
    return {
      decisao: 'corrigir',
      motivo:
        'ALL com USING e WITH CHECK `true` — qualquer logado lê, insere, altera e apaga',
    };
  }

  const dono = cols.filter(c => DONO.test(c));
  if (dono.length) {
    return {
      decisao: 'investigar',
      motivo: `tabela tem coluna de dono (${dono.join(', ')}) e a policy permissiva anula o filtro`,
    };
  }

  const comando = norm(policy.comando);
  if (comando === 'insert' || comando === 'update') {
    return {
      decisao: 'investigar',
      motivo: `${comando.toUpperCase()} com \`WITH CHECK\` \`true\` — qualquer logado escreve nesta tabela`,
    };
  }

  return {
    decisao: 'intencional',
    motivo:
      'referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial',
  };
}

async function formatar(texto) {
  try {
    const prettier = await import('prettier');
    return await prettier.format(texto, { parser: 'markdown' });
  } catch {
    return texto;
  }
}

async function main() {
  const check = process.argv.includes('--check');
  if (!existsSync(SNAPSHOT)) {
    console.error(`[inventario-policies] snapshot ausente: ${SNAPSHOT}`);
    process.exit(1);
  }
  const policies = JSON.parse(readFileSync(SNAPSHOT, 'utf8'));
  const cols = colunasPorTabela(readFileSync(SCHEMA, 'utf8'));

  const permissivas = policies.filter(p => ehTrue(p.using) || ehTrue(p.with_check));
  const linhas = permissivas.map(p => {
    const tabelaCols = cols.get(`${p.schema}.${p.tabela}`) ?? [];
    const { decisao, motivo } = decidir(p, tabelaCols);
    return { ...p, decisao, motivo, nColunas: tabelaCols.length };
  });

  const ordem = {
    corrigir: 0,
    investigar: 1,
    intencional: 2,
    descartada: 3,
    'fora-do-escopo': 4,
  };
  linhas.sort(
    (a, b) =>
      ordem[a.decisao] - ordem[b.decisao] ||
      a.schema.localeCompare(b.schema) ||
      a.tabela.localeCompare(b.tabela)
  );

  const conta = d => linhas.filter(l => l.decisao === d).length;
  const motivoConta = trecho =>
    linhas.filter(l => l.decisao === 'investigar' && l.motivo.startsWith(trecho)).length;
  const nGamificacao = linhas.filter(
    l =>
      l.decisao === 'investigar' &&
      l.motivo.startsWith('tabela tem coluna de dono') &&
      GAMIFICACAO.test(l.tabela)
  ).length;
  const nDono = motivoConta('tabela tem coluna de dono');
  const nOrfa = motivoConta('tabela ausente de');
  const nEscrita = motivoConta('INSERT com');
  const nAllTrueService = policies.filter(
    p =>
      norm(p.comando) === 'all' &&
      ehTrue(p.using) &&
      ehTrue(p.with_check) &&
      p.roles !== 'authenticated'
  ).length;
  const publicas = policies.filter(p => p.schema === 'public');
  const tabelas = new Set(linhas.filter(l => l.schema === 'public').map(l => l.tabela));

  const tabela = filtro =>
    [
      '| Schema | Tabela | Comando | Policy | USING | WITH CHECK | Decisão | Por quê |',
      '| --- | --- | --- | --- | --- | --- | --- | --- |',
      ...linhas
        .filter(filtro)
        .map(
          l =>
            `| ${l.schema} | \`${l.tabela}\` | ${l.comando} | \`${l.nome}\` | ${l.using || '—'} | ${
              l.with_check || '—'
            } | **${l.decisao}** | ${l.motivo} |`
        ),
    ].join('\n');

  const doc = `# 023 — Inventário das policies permissivas

**Achado:** A-43 · **Onda 1 · Alta · Banco (RLS)** · etapa 023 de \`docs/qa/04-PLANO.md\`

Gerado por \`scripts/qa/inventario-policies.mjs\`. Para regerar:

\`\`\`bash
node scripts/qa/inventario-policies.mjs
\`\`\`

## Como este inventário foi levantado

A etapa pede a varredura das policies \`USING (true)\` / \`WITH CHECK (true)\` que sobraram depois
das etapas 018–022. A consulta de apoio do plano é sobre \`pg_policies\`, e é ela que este
documento reproduz — **não** a leitura do texto das migrations:

- **Policies:** \`docs/estado/policies-snapshot.json\`, snapshot normalizado do banco real
  exportado por \`scripts/check-rls-policies-diff.mjs --export\` (${policies.length} policies,
  ${publicas.length} em \`public\`).
- **Colunas de cada tabela:** \`supabase/schema.sql\`, introspecção de catálogo do banco oficial
  (ref \`usyxfpqlsspldubptrdl\`) — não é \`pg_dump\` e não é replay de migration.

Isso importa porque A-43 é exatamente a divergência entre o que o repositório diz e o que o banco
faz: um inventário montado a partir de \`supabase/migrations/\` repetiria o erro que a etapa existe
para corrigir.

### Critério de decisão

Aplicado nesta ordem; o primeiro que casar decide.

1. **fora-do-escopo** — schema \`storage\`, \`realtime\` ou \`cron\`: pertencem à plataforma Supabase, não ao app. Listados à parte, sem decisão de correção aqui.
2. **descartada** — \`roles\` diferente de \`authenticated\`.
3. **investigar** — a tabela não existe em \`supabase/schema.sql\`: policy órfã (tratada pela etapa 207).
4. **corrigir** — a tabela tem coluna de **credencial** (\`token\`, \`secret\`, \`password\`, \`api_key\`…), de **pessoa** (\`email\`, \`telefone\`, \`cpf\`, \`endereco\`…, em nome exato) ou de **dinheiro de pessoa** (\`comissao\`, \`bonus\`, \`premio\`, \`payment\`, \`salario\`…).
5. **corrigir** — comando \`ALL\` com \`USING\` **e** \`WITH CHECK\` \`true\`: qualquer logado lê, insere, altera e apaga.
6. **investigar** — a tabela tem coluna de dono (\`user_id\`, \`salesperson_id\`, \`owner_id\`, \`created_by\`, \`closer_id\`…): a policy permissiva anula o filtro que a tabela foi desenhada para ter.
7. **investigar** — \`INSERT\` ou \`UPDATE\` com \`WITH CHECK\` \`true\`: qualquer logado escreve na tabela.
8. **intencional** — referência ou configuração compartilhada, ou agregado de BI: sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial.

Duas escolhas do critério merecem registro, porque a primeira versão do script errou nelas:

- **Agregado de BI não é "dinheiro".** \`forecast_snapshots.weighted_amount\`,
  \`territories.total_revenue\` e \`products.price\` são leitura ampla por desenho. O que entra em
  "corrigir" é o dinheiro que vai para uma pessoa: comissão, bônus, premiação, pagamento, salário.
- **Configuração de disparo não é "dado de pessoa".** \`email_from\`, \`email_recipients\`,
  \`email_template_id\` e \`whatsapp_template\` são ajustes de envio; \`email\`, \`telefone\` e \`cpf\` em
  nome exato são dado de pessoa.

Nenhuma policy foi removida nesta etapa. O plano é explícito: primeiro o inventário, depois etapas
de correção para o que for "corrigir".

## Resultado

| Decisão | Policies |
| --- | --- |
| corrigir | ${conta('corrigir')} |
| investigar | ${conta('investigar')} |
| intencional | ${conta('intencional')} |
| descartada (\`roles\` ≠ \`authenticated\`) | ${conta('descartada')} |
| fora do escopo (schema da plataforma) | ${conta('fora-do-escopo')} |
| **total permissivas** | **${linhas.length}** |

Tabelas distintas em \`public\` com policy permissiva: **${tabelas.size}**.

## Leitura do resultado

- **"Corrigir" está em ${conta('corrigir')} porque as ${nAllTrueService} policies \`ALL\` com \`USING\` e \`WITH CHECK\`
  \`true\` que ainda existem são de \`service_role\`, que ignora RLS por definição. As escritas abertas
  para \`authenticated\` já foram fechadas nas etapas 018–022.
- **O risco remanescente está em "investigar", e é horizontal:** ${nDono} tabelas têm \`SELECT true\` e coluna
  de dono, o que permite a um vendedor ler o pipeline, as metas ou os clientes do outro — mas ${nGamificacao}
  dessas ${nDono} são de gamificação e ranking (\`race_*\`, \`salesperson_*\`, \`league_*\`, \`kudos\`),
  onde o placar precisar ver o de todos é desenho, não buraco; ${nOrfa} policies
  estão sobre tabelas que não existem no catálogo (etapa 207); ${nEscrita} \`INSERT\` com
  \`WITH CHECK\` \`true\` continua aberto.
- **O plano estima 110 policies permissivas e o snapshot tem ${linhas.length}.** A diferença é o próprio
  desvio que A-43 descreve: a estimativa do plano foi feita à mão, a deste documento sai do banco.
- **Nenhuma correção foi aplicada aqui.** A etapa 023 entrega o inventário; fechar cada caso de "investigar"
  é migration em produção e passa pela regra 8.

## Corrigir (${conta('corrigir')})

${tabela(l => l.decisao === 'corrigir')}

## Investigar (${conta('investigar')})

${tabela(l => l.decisao === 'investigar')}

## Intencional (${conta('intencional')})

${tabela(l => l.decisao === 'intencional')}

## Descartada — \`roles\` ≠ \`authenticated\` (${conta('descartada')})

${tabela(l => l.decisao === 'descartada')}

## Fora do escopo — schema da plataforma (${conta('fora-do-escopo')})

${tabela(l => l.decisao === 'fora-do-escopo')}

## O que este documento não prova

- **A consulta não foi executada contra o banco nesta rodada.** O snapshot é
  \`docs/estado/policies-snapshot.json\`; se ele estiver defasado, o inventário herda a
  defasagem. \`scripts/check-rls-policies-diff.mjs --export\` regenera o snapshot quando houver
  \`SUPABASE_DB_URL\`, e \`node scripts/gerar-rls-matriz.mjs --check\` acusa defasagem na CI.
- **A classificação é por coluna, não por linha.** Uma tabela entra em "corrigir" porque tem
  coluna de pessoa ou de dinheiro de pessoa, mesmo que a policy seja \`SELECT\` e o dado já esteja
  publicado em relatório. Cada caso de "corrigir" ainda precisa de confirmação antes de virar
  migration.
- **"Intencional" não é aprovação de segurança.** É a ausência dos sinais que este critério
  consegue ver; um dado de negócio sensível que não se chama \`email\` nem \`commission\` passa como
  intencional.
`;

  const canonico = await formatar(doc);

  if (check) {
    const atual = existsSync(DOC) ? readFileSync(DOC, 'utf8') : '';
    if (atual.trim() !== canonico.trim()) {
      console.error(
        '[inventario-policies] documento defasado — rode sem --check para regerar'
      );
      process.exit(1);
    }
    console.log('[inventario-policies] ok — documento em dia');
    return;
  }

  writeFileSync(DOC, canonico, 'utf8');
  console.log(
    `[inventario-policies] ${linhas.length} permissivas ` +
      `(corrigir ${conta('corrigir')}, investigar ${conta('investigar')}, ` +
      `intencional ${conta('intencional')}, descartada ${conta('descartada')}, ` +
      `fora-do-escopo ${conta('fora-do-escopo')}) -> ${DOC}`
  );
}

await main();
