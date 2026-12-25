#!/usr/bin/env node
/**
 * Etapa 037 - guarda da rede de seguranca do schema (docs/qa/04-PLANO.md).
 *
 * `supabase/schema.sql` e o unico artefato capaz de reconstruir o banco: as
 * migrations nao replayam (docs/agentes/replay-do-repo-261117.md) e o projeto
 * nao tem PITR. Ele so serve se for retrato fiel do banco vivo.
 *
 * Dois casos, de proposito:
 *
 * 1. O que esta sendo commitado. Se a PR mexe em migration, tem que mexer em
 *    schema.sql no mesmo commit. Regenerar e responsabilidade do autor, porque
 *    o CI nao tem credencial do banco.
 *
 * 2. O que ja esta no repo. Se o schema.sql esta em dia, ele descreve as 1052
 *    policies de producao; se ficou para tras, descreve menos. O inventario de
 *    producao (docs/estado/policies-snapshot.json) e o retrato do banco real:
 *    cada policy dele tem que aparecer no schema.sql. Policy nova em producao
 *    sem schema.sql regenerado reprova aqui, mesmo com o commit (1) limpo.
 *
 * O que NAO entra na conta: os schemas da plataforma Supabase (auth, storage,
 * realtime, cron, net, vault) e as extensoes. O schema.sql cobre public e
 * private e as policies de storage.objects/realtime/cron vivem fora deles.
 *
 * Baseline: as policies que ja estavam faltando quando a regra (2) entrou
 * (12/12/2026) ficam registradas em BASELINE e nao reprovam; so a policy
 * NOVA conta como regressao. Regenerar o schema.sql derruba o baseline para
 * zero sem precisar editar este arquivo.
 *
 * Uso no CI:  node scripts/db/check-schema-sql-fresh.mjs --base origin/main
 * Uso local:  node scripts/db/check-schema-sql-fresh.mjs
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { MARCADOR_SEM_DDL, avaliarIsencao, declaraDdl, semComentarios } from './migration-ddl.mjs';

const SCHEMA = 'supabase/schema.sql';
const MIGRATIONS_DIR = 'supabase/migrations/';
const SNAPSHOT = 'docs/estado/policies-snapshot.json';

// Policies de producao que ja faltavam quando a regra (2) entrou. O gate
// compara nomes: so uma ausencia fora desta lista reprova.
const BASELINE_PATH = 'scripts/db/schema-sql-policies-baseline.json';

function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  return i === -1 ? fallback : process.argv[i + 1];
}

function changedFiles(base) {
  // Compara contra o merge-base para nao pegar o que a base andou sozinha,
  // e contra o working tree para o guard valer antes do commit tambem.
  let from = base;
  try {
    from =
      execFileSync('git', ['merge-base', base, 'HEAD'], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim() || base;
  } catch {
    // base sem merge-base (ex.: base == HEAD~1 num repo raso): usa ela direto.
  }
  const out = execFileSync('git', ['diff', '--name-only', from], {
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });
  // `git diff` nao enxerga arquivo novo ainda nao rastreado.
  const untracked = execFileSync('git', ['ls-files', '--others', '--exclude-standard'], {
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });
  const files = new Set(
    [...out.split('\n'), ...untracked.split('\n')].map(l => l.trim()).filter(Boolean)
  );
  return [...files];
}

const base = arg('--base', null);

let files;
try {
  files = base ? changedFiles(base) : changedFiles('HEAD~1');
} catch (error) {
  console.error(
    `check-schema-sql-fresh: nao consegui calcular o diff contra ${base ?? 'HEAD~1'}: ${error.message}`
  );
  process.exit(2);
}

const tocouMigration = files.some(f => f.startsWith(MIGRATIONS_DIR));
const tocouSchema = files.includes(SCHEMA);

const schemaSql = readFileSync(SCHEMA, 'utf8');

/**
 * Regra (1), com uma segunda forma de isencao: a migration cria ou substitui um
 * objeto (`create or replace function`, `create function`) cujo corpo ja esta no
 * schema.sql, identico byte a byte. Isso acontece quando o objeto foi aplicado
 * em producao antes de o arquivo entrar no repo (o dump ja o trouxe): regenerar
 * o schema.sql sairia igual, e reprovar so trava a PR. So vale quando TODOS os
 * objetos do arquivo batem E nao sobra DDL fora de bloco dollar-quoted.
 */
function objetosDeDdl(sql) {
  const limpo = semComentarios(sql);
  // Tira os blocos dollar-quoted (corpo das funcoes, DO $$ ... $$). O que sobra
  // e o cabecalho da funcao e os comandos de fora; nao pode haver DDL de outro
  // objeto ali.
  const foraDeBlocos = limpo.replace(/\$([A-Za-z_]*)\$[\s\S]*?\$\1\$/g, ' ');
  // `COMMENT ON ...` e DDL descritivo: nao cria nem altera schema, mas o dump
  // o emite. Sai do teste de "DDL de outro objeto" para nao mascarar funcao.
  const ddlAlemDoComentario = foraDeBlocos.replace(
    // Consome string literal no meio ('...''...') para o `;` de dentro dela
    // nao encerrar o COMMENT antes da hora.
    /\bCOMMENT\s+ON\s+(?:'(?:[^']|'')*'|[^;'])*;/gi,
    ' '
  );
  const objeto =
    /\b(?:CREATE|ALTER|DROP)\s+(?:OR\s+REPLACE\s+)?(?:UNIQUE\s+)?(?:MATERIALIZED\s+)?(?:FOREIGN\s+)?(?:TABLE|VIEW|TRIGGER|INDEX|TYPE|POLICY|SEQUENCE|SCHEMA|EXTENSION|PUBLICATION|SUBSCRIPTION|DOMAIN|RULE|AGGREGATE|OPERATOR|CAST|SERVER|ROLE|USER|DATABASE|TABLESPACE|COLLATION|STATISTICS)\b/i;
  const funcao = /\b(?:CREATE|ALTER|DROP)\s+(?:OR\s+REPLACE\s+)?(?:FUNCTION|PROCEDURE)\b/i;
  if (objeto.test(ddlAlemDoComentario)) return null;
  const funcoesFora = ddlAlemDoComentario.match(funcao) ?? [];
  if (declaraDdl(sql) === false) return null;

  const criados = [];
  const re =
    /\bcreate\s+(?:or\s+replace\s+)?(?:function|procedure)\s+((?:"[^"]+"|[A-Za-z_][\w$]*)(?:\s*\.\s*(?:"[^"]+"|[A-Za-z_][\w$]*))?)\s*\(/gi;
  for (const m of sql.matchAll(re)) {
    // `create function` e DDL da funcao nova. `create or replace` da mesma
    // assinatura nao cria nada: reescreve o corpo, e o corpo tem que bater.
    const criarNovo = !/\bor\s+replace\b/i.test(m[0]);
    const nome = m[1].replace(/"| /g, '').toLowerCase();
    const assinatura = assinaturaDaFuncao(sql, m.index + m[0].length - 1);
    const corpo = recortarObjeto(sql, m.index);
    // `''` e assinatura legitima (funcao sem parametro); so `null` e falha.
    if (assinatura === null || !corpo) return null;
    const doSchema = recortarDoSchema(schemaSql, nome, assinatura);
    if (!doSchema) {
      criados.push(`${nome}(${assinatura}): nao esta no ${SCHEMA}`);
      continue;
    }
    const corpoSchema = corpoDoObjeto(doSchema);
    // Sem corpo dollar-quoted (linguagem C, SQL puro sem AS) so o cabecalho
    // importa: compara o objeto inteiro.
    const a = corpoSchema === null ? normalizar(doSchema) : normalizar(corpoSchema);
    const b = corpoSchema === null ? normalizar(corpo) : normalizar(corpoDoObjeto(corpo) ?? corpo);
    if (a !== b) {
      criados.push(`${nome}(${assinatura}): corpo difere do ${SCHEMA}`);
      continue;
    }    criados.push(
      `${nome}(${assinatura}): ${criarNovo ? 'ja existe no' : 'identico ao'} ${SCHEMA}`
    );
  }
  // `alter`/`drop function` fora de bloco nao tem como ser conferido por corpo.
  if (funcoesFora.length > criados.length) return null;
  if (criados.length === 0) return null;
  return criados;
}

/** Texto entre os parenteses balanceados que comecam em `inicio`. */
function dentroDosParenteses(sql, inicio) {
  let nivel = 0;
  for (let i = inicio; i < sql.length; i += 1) {
    if (sql[i] === '(') nivel += 1;
    if (sql[i] === ')') {
      nivel -= 1;
      if (nivel === 0) return sql.slice(inicio + 1, i);
    }
  }
  return null;
}

/** Tipos dos argumentos, sem nome e sem default, separados por virgula. */
function assinaturaDaFuncao(sql, abreParenteses) {
  const dentro = dentroDosParenteses(sql, abreParenteses);
  if (dentro === null) return null;
  const comComentariosFora = dentro.replace(/\$([A-Za-z_]*)\$[\s\S]*?\$\1\$/g, ' ');
  return comComentariosFora
    .split(',')
    .map(p => p.split(/\bdefault\b/i)[0].trim())
    .filter(Boolean)
    .map(p => {
      const partes = p.split(/\s+/);
      const tipo = partes.length > 1 ? partes.slice(1).join(' ') : partes[0];
      return tipo
        .replace(/^public\./i, '')
        .replace(/^integer$/i, 'int')
        .replace(/^bigint$/i, 'int8')
        .replace(/^boolean$/i, 'bool')
        .replace(/^double precision$/i, 'float8');
    })
    .join(', ')
    .replace(/\s+/g, '')
    .toLowerCase();
}

/** Da posicao do `create` ate o `;` que fecha o comando. */
function recortarObjeto(sql, inicio) {
  let i = inicio;
  while (i < sql.length) {
    if (sql[i] === '$') {
      const marca = /^\$([A-Za-z_]*)\$/.exec(sql.slice(i));
      if (marca) {
        const fecha = sql.indexOf(marca[0], i + marca[0].length);
        if (fecha === -1) break;
        i = fecha + marca[0].length;
        continue;
      }
    }
    if (sql[i] === ';') return sql.slice(inicio, i + 1);
    i += 1;
  }
  return null;
}

/**
 * O corpo da funcao (entre a tag dollar-quoted), sem cabecalho. O cabecalho do
 * dump (`AS $function$`, `SET search_path TO 'public'`, `DEFAULT NULL::text`,
 * ordem das palavras-chave) nunca bate com o texto escrito a mao, mas nao muda
 * comportamento: o que importa e o que roda.
 */
function corpoDoObjeto(objeto) {
  const marca = /\bAS\s+(\$[A-Za-z_]*\$)/i.exec(objeto);
  if (!marca) return null;
  const tag = marca[1];
  const inicio = objeto.indexOf(tag, marca.index + marca[0].length - tag.length);
  if (inicio === -1) return null;
  const corpoInicio = inicio + tag.length;
  const corpoFim = objeto.indexOf(tag, corpoInicio);
  if (corpoFim === -1) return null;
  return objeto.slice(corpoInicio, corpoFim);
}

/** O mesmo objeto dentro do schema.sql, se estiver la. */
function recortarDoSchema(schemaSql, nome, assinatura) {
  const re =
    /\bcreate\s+(?:or\s+replace\s+)?(?:function|procedure)\s+((?:"[^"]+"|[A-Za-z_][\w$]*)(?:\s*\.\s*(?:"[^"]+"|[A-Za-z_][\w$]*))?)\s*\(/gi;
  for (const m of schemaSql.matchAll(re)) {
    if (m[1].replace(/"| /g, '').toLowerCase() !== nome) continue;
    const abre = m.index + m[0].length - 1;
    if (assinaturaDaFuncao(schemaSql, abre) !== assinatura) continue;
    return recortarObjeto(schemaSql, m.index);
  }
  return null;
}

/**
 * Objetos de DDL que nao sao funcao (coluna, indice, trigger, view, tabela) e
 * que a regra (1) sabe conferir no schema.sql quando a migration foi aplicada
 * antes de o arquivo entrar no repo. Sem isso o gate reprova PR cujo dump ja
 * esta na base: regenerar sairia identico e nao ha o que commitar.
 *
 * Cada item devolve { rotulo, presente } ou null quando o comando nao tem forma
 * conferivel (o chamador entao trata como nao isento).
 */
function semIfNotExiste(t) {
  return t
    .replace(/\bIF\s+NOT\s+EXISTS\b/i, '')
    .replace(/\bIF\s+EXISTS\b/i, '')
    // `ALTER TABLE ONLY` e como o pg_dump escreve o ALTER TABLE comum.
    .replace(/\bALTER\s+TABLE\s+ONLY\b/i, 'ALTER TABLE')
    // `NOT VALID` so adia a checagem: o dump traz a constraint ja validada,
    // com a mesma definicao. Nao e diferenca de schema.
    .replace(/\bNOT\s+VALID\b/i, '')
    // O dump escreve o cast explicito (`::text[]`); a migration pode omiti-lo
    // quando o destino ja e text[]. Mesma constraint.
    .replace(/::\s*text\s*\[\s*\]/gi, '')
    .replace(/::\s*text\b/gi, '');
}

function objetosNaoFuncao(sql) {
  const limpo = semComentarios(sql);
  const itens = [];
  const normal = t => normalizar(t).replace(/\s*;\s*$/, '');

  // DROP TRIGGER: a migration so derruba o gatilho. Quando ele ja nao esta no
  // schema.sql o DROP e no-op e regenerar sairia identico: isenta. Quando
  // ainda esta, o arquivo esta defasado e o gate reprova.
  const reDropTrigger =
    /(?:^|;)\s*drop\s+trigger\s+(?:if\s+exists\s+)?("?[A-Za-z_][\w$]*"?)\s+on\s+(?:("?[A-Za-z_][\w$]*"?)\s*\.\s*)?("?[A-Za-z_][\w$]*"?)\s*;/gim;
  for (const m of limpo.matchAll(reDropTrigger)) {
    const nome = m[1].replace(/"/g, '').toLowerCase();
    itens.push({
      rotulo: `trigger ${m[3].replace(/"/g, '')}.${nome} removido`,
      nome,
      tabela: m[3].replace(/"/g, ''),
      tipo: 'drop-trigger',
      corpo: normal(m[0]),
    });
  }

  // CREATE INDEX: o dump traz pg_get_indexdef, entao o corpo do indice bate.
  const reIndice =
    /(?:^|;)\s*create\s+(?:unique\s+)?index\s+(?:concurrently\s+)?(?:if\s+not\s+exists\s+)?("?[A-Za-z_][\w$]*"?)\s+on\s+([\s\S]*?);/gim;
  for (const m of limpo.matchAll(reIndice)) {
    const nome = m[1].replace(/"/g, '').toLowerCase();
    itens.push({ rotulo: `indice ${nome}`, nome, tipo: 'indice', corpo: normal(m[0]) });
  }

  // CREATE TRIGGER: idem, pg_get_triggerdef.
  const reTrigger =
    /(?:^|;)\s*create\s+(?:or\s+replace\s+)?(?:constraint\s+)?trigger\s+("?[A-Za-z_][\w$]*"?)\s+([\s\S]*?);/gim;
  for (const m of limpo.matchAll(reTrigger)) {
    const nome = m[1].replace(/"/g, '').toLowerCase();
    itens.push({ rotulo: `trigger ${nome}`, nome, tipo: 'trigger', corpo: normal(m[0]) });
  }

  // CREATE VIEW: o dump traz pg_get_viewdef; aqui nao ha corpo dollar-quoted,
  // entao compara-se a definicao normalizada depois de tirar espacos.
  const reView =
    /(?:^|;)\s*create\s+(?:or\s+replace\s+)?(?:materialized\s+)?view\s+("?[A-Za-z_][\w$]*"?)(?:\s*\.\s*("?[A-Za-z_][\w$]*"?))?\s+as\s+([\s\S]*?);/gim;
  for (const m of limpo.matchAll(reView)) {
    const schema = m[2] ? m[2].replace(/"/g, '') : null;
    const nome = m[1].replace(/"/g, '').toLowerCase();
    if (schema && schema.toLowerCase() !== 'public' && schema.toLowerCase() !== 'private') continue;
    itens.push({ rotulo: `view ${nome}`, nome, tipo: 'view', corpo: normal(m[0]) });
  }

  // ALTER TABLE ... ADD CONSTRAINT: o dump traz o mesmo ALTER TABLE no fim.
  const reConstraint =
    /(?:^|;)\s*alter\s+table\s+(?:if\s+exists\s+)?(?:only\s+)?(?:("?[A-Za-z_][\w$]*"?)\s*\.\s*)?("?[A-Za-z_][\w$]*"?)\s+([\s\S]*?);/gim;
  for (const m of limpo.matchAll(reConstraint)) {
    const nomeConstraint = /\badd\s+constraint\s+("?[A-Za-z_][\w$]*"?)/i.exec(m[3]);
    if (!nomeConstraint) continue;
    const nome = nomeConstraint[1].replace(/"/g, '').toLowerCase();
    const tabela = m[2].replace(/"/g, '');
    itens.push({
      rotulo: `constraint ${tabela}.${nome}`,
      nome,
      tabela,
      tipo: 'constraint',
      corpo: normal(m[0]),
    });
  }

  // ALTER TABLE ... ADD COLUMN: o dump lista a coluna no CREATE TABLE.
  const reColuna =
    /(?:^|;)\s*alter\s+table\s+(?:if\s+exists\s+)?(?:only\s+)?(?:("?[A-Za-z_][\w$]*"?)\s*\.\s*)?("?[A-Za-z_][\w$]*"?)\s+([\s\S]*?);/gim;
  for (const m of limpo.matchAll(reColuna)) {
    if (!/\badd\s+(?:column\s+)?/i.test(m[3])) continue;
    const partes = m[3].split(/\badd\s+(?:column\s+)?(?:if\s+not\s+exists\s+)?/i);
    for (const parte of partes) {
      const col = /^("?[A-Za-z_][\w$]*"?)\s+[A-Za-z]/i.exec(parte.trim());
      if (!col) continue;
      // `ADD CONSTRAINT nome CHECK (...)` nao cria coluna: o primeiro
      // identificador e o CONSTRAINT, que nao vive no CREATE TABLE do dump.
      // Sem esta guarda o rotulo virava "coluna tabela.constraint" e o gate
      // reprovava PR cujo CHECK ja estava no schema.sql.
      if (col[1].replace(/"/g, '').toLowerCase() === 'constraint') continue;
      const nome = col[1].replace(/"/g, '').toLowerCase();
      const tabela = m[2].replace(/"/g, '');
      itens.push({ rotulo: `coluna ${tabela}.${nome}`, nome, tabela, tipo: 'coluna' });
    }
  }

  return itens;
}

/** A mesma DDL dentro do schema.sql? Confere por nome e, quando ha, por corpo. */
function objetoEstaNoSchema(schemaSql, item) {
  if (item.tipo === 'drop-trigger') {
    // Isento quando o gatilho ja nao esta no arquivo: o DROP e no-op.
    const reTrigger = new RegExp(`\\bcreate\\s+trigger\\s+"?${item.nome}"?\\b`, 'i');
    return !reTrigger.test(schemaSql);
  }
  if (item.tipo === 'coluna') {
    // O dump declara a coluna dentro do CREATE TABLE da tabela.
    const reTabela = new RegExp(
      `\\bcreate\\s+table\\s+(?:if\\s+not\\s+exists\\s+)?(?:public\\.|"public"\\.)?${item.tabela}\\b`,
      'i'
    );
    const m = reTabela.exec(schemaSql);
    if (!m) return false;
    const corpo = recortarObjeto(schemaSql, m.index);
    if (!corpo) return false;
    return new RegExp(`["\\s(,]"?${item.nome}"?\\s+[A-Za-z]`, 'i').test(corpo);
  }
  const nomeLimpo = item.nome.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re =
    item.tipo === 'indice'
      ? new RegExp(`\\bcreate\\s+(?:unique\\s+)?index\\s+"?${nomeLimpo}"?\\b`, 'i')
      : item.tipo === 'trigger'
        ? new RegExp(`\\bcreate\\s+trigger\\s+"?${nomeLimpo}"?\\b`, 'i')
        : item.tipo === 'constraint'
          ? new RegExp(`\\badd\\s+constraint\\s+"?${nomeLimpo}"?\\b`, 'i')
          : new RegExp(`\\bcreate\\s+(?:or\\s+replace\\s+)?(?:materialized\\s+)?view\\s+"?${nomeLimpo}"?\\b`, 'i');
  const m = re.exec(schemaSql);
  if (!m) return false;
  const corpo = recortarObjeto(schemaSql, m.index);
  if (!corpo) return false;
  // `create index if not exists` / `create or replace view` nao contam como
  // diferenca: sao a mesma definicao escrita de outro jeito.
  // O dump escreve `CREATE INDEX nome ON public.tabela USING btree (col)`;
  // a migration escreve a mesma coisa com outro espacamento e sem `USING`.
  // Compara os tokens, e nao o texto: ordem e pontuacao nao contam.
  const tokens = t =>
    normalizar(semIfNotExiste(t))
      .replace(/[();,]/g, ' ')
      .replace(/\bpublic\s*\.\s*/g, '')
      .split(/\s+/)
      .filter(Boolean);
  // A constraint no dump vem como `ADD CONSTRAINT nome ...;` e na migration
  // como `ALTER TABLE tab ADD CONSTRAINT nome ...`: o prefixo ALTER TABLE
  // varia e nao faz parte da definicao. Compara do CONSTRAINT em diante.
  const soDefinicao = t =>
    item.tipo === 'constraint'
      ? t.slice(Math.max(0, t.search(/\bconstraint\b/i)))
      : t;
  const daBase = new Set(tokens(soDefinicao(corpo)));
  const daMigration = tokens(soDefinicao(item.corpo));
  return daMigration.every(t => daBase.has(t));
}

/** Espacos e caixa nao contam como diferenca de corpo. */
function normalizar(texto) {
  return texto.replace(/\s+/g, ' ').trim().toLowerCase();
}

function conferirMigration(caminho, sql) {
  const simples = avaliarIsencao(caminho, sql);
  if (simples.isenta) {
    return { isenta: true, motivo: `${caminho}: ${simples.motivo}.` };
  }
  if (!simples.motivo.includes('declara DDL')) return simples;

  const objetos = objetosDeDdl(sql);

  // Objetos nao-funcao (coluna, indice, trigger, view, constraint) ja no
  // schema.sql tambem isentam: a base recebeu a migration antes de o arquivo
  // entrar no repo e regenerar sairia identico. Confere antes do ramo de
  // funcao porque uma migration pode trazer os dois (funcao + CHECK).
  const naoFuncao = objetosNaoFuncao(sql);
  const naoFuncaoAusente = naoFuncao.filter(i => !objetoEstaNoSchema(schemaSql, i));

  if (!objetos) {
    // Sem funcao conferivel: a migration pode ainda so criar coluna, indice,
    // trigger, view ou constraint. Se TODOS esses objetos ja estao no
    // schema.sql (a base recebeu a migration antes de o arquivo entrar no
    // repo), regenerar sairia identico e nao ha o que commitar: isenta.
    if (naoFuncao.length > 0) {
      if (naoFuncaoAusente.length === 0) {
        return {
          isenta: true,
          motivo: `${caminho}: objeto ja no ${SCHEMA} (${naoFuncao
            .map(i => i.rotulo)
            .join('; ')}).`,
        };
      }
      return {
        isenta: false,
        motivo: `${caminho}: ${naoFuncaoAusente
          .map(i => i.rotulo)
          .join('; ')} nao esta(o) no ${SCHEMA}. Regenere o ${SCHEMA}.`,
      };
    }
    return {
      isenta: false,
      motivo: `${caminho}: declara DDL fora de bloco dollar-quoted; regenere o ${SCHEMA}.`,
    };
  }
  const faltando = objetos.filter(
    o => !o.includes('identico ao') && !o.includes('ja existe no')
  );
  if (faltando.length > 0) {
    return {
      isenta: false,
      motivo: `${caminho}: ${faltando.join('; ')}. Regenere o ${SCHEMA}.`,
    };
  }
  // A funcao ja bate: so falta conferir o resto (constraint, indice, trigger)
  // que a mesma migration traga.
  if (naoFuncaoAusente.length > 0) {
    return {
      isenta: false,
      motivo: `${caminho}: ${naoFuncaoAusente
        .map(i => i.rotulo)
        .join('; ')} nao esta(o) no ${SCHEMA}. Regenere o ${SCHEMA}.`,
    };
  }
  return {
    isenta: true,
    motivo: `${caminho}: objeto ja no ${SCHEMA} com corpo identico (${objetos.join('; ')}).`,
  };
}

if (tocouMigration && !tocouSchema) {
  const migrations = files.filter(f => f.startsWith(MIGRATIONS_DIR));

  // Isencao: migration que so mexe em DADO (INSERT em allowlist, cron.schedule,
  // backfill) nao tem o que regenerar — o schema.sql sairia identico. Vale
  // apenas quando TODOS os arquivos de migration da PR trazem o marcador E a
  // conferencia estatica confirma que nao ha DDL. Arquivo que sumiu do disco
  // (migration apagada) nao pode ser conferido, entao nao isenta.
  const avaliacoes = migrations.map(caminho =>
    existsSync(caminho)
      ? conferirMigration(caminho, readFileSync(caminho, 'utf8'))
      : { isenta: false, motivo: `${caminho}: arquivo nao esta no disco para conferir.` }
  );
  if (avaliacoes.every(a => a.isenta)) {
    console.log(
      `check-schema-sql-fresh: ${migrations.length} migration(s) isenta(s) da regra (1):\n` +
        avaliacoes.map(a => `  - ${a.motivo}`).join('\n')
    );
  } else {
    console.error(
      [
        'check-schema-sql-fresh: FALHOU.',
        '',
        `Esta PR altera ${migrations.length} arquivo(s) em ${MIGRATIONS_DIR} e nao regenerou ${SCHEMA}.`,
        '',
        'Conferencia por arquivo:',
        ...avaliacoes.map(a => `  - ${a.motivo}`),
        '',
        'Por que importa: as migrations nao replayam e nao ha PITR. O schema.sql e a unica',
        'forma de reconstruir o banco; se ele fica para tras, a rede de seguranca e falsa.',
        '',
        'Como corrigir:',
        '  SUPABASE_ACCESS_TOKEN=<token do painel> npm run schema:regen',
        '  git add supabase/schema.sql',
        '',
        `Se a migration realmente nao muda estrutura (so dado, cron ou backfill), escreva a`,
        `linha \`${MARCADOR_SEM_DDL}\` nela: o gate confere e isenta.`,
        '',
        'Se a funcao/objeto que a migration cria ja esta no schema.sql (a base foi',
        'aplicada antes de o arquivo entrar no repo), o gate isenta sozinho quando o',
        'corpo bate; confira se o objeto conferido e o mesmo.',
      ].join('\n')
    );
    process.exit(1);
  }
}

// ---- regra (2): schema.sql cobre as policies de producao ----

let snapshot;
try {
  snapshot = JSON.parse(readFileSync(SNAPSHOT, 'utf8'));
} catch {
  console.log(`check-schema-sql-fresh: sem ${SNAPSHOT} para comparar, regra (2) pulada.`);
  process.exit(0);
}

const politicas = Array.isArray(snapshot)
  ? snapshot
  : (snapshot.policies ?? snapshot.items ?? snapshot.rows ?? []);
const relevantes = politicas.filter(
  p => ['public', 'private'].includes(p.schema) && p.nome
);

const faltando = relevantes.filter(p => !schemaSql.includes(`POLICY "${p.nome}"`));

let baseline = [];
try {
  baseline = JSON.parse(readFileSync(BASELINE_PATH, 'utf8')).ausentes ?? [];
} catch {
  console.log(
    `check-schema-sql-fresh: sem ${BASELINE_PATH}, comparando todas as ausencias.`
  );
}
const aceitas = new Set(baseline.map(b => `${b.schema}.${b.tabela}.${b.nome}`));
const novas = faltando.filter(p => !aceitas.has(`${p.schema}.${p.tabela}.${p.nome}`));

if (novas.length === 0) {
  console.log(
    `check-schema-sql-fresh: ${faltando.length} policy(s) de producao ausentes do ${SCHEMA}, ` +
      `todas ja no baseline (${aceitas.size}); nenhuma nova.`
  );
  process.exit(0);
}

console.error(
  [
    'check-schema-sql-fresh: FALHOU.',
    '',
    `${faltando.length} policies de ${SNAPSHOT} nao estao em ${SCHEMA}, e ${novas.length} delas nao estao no baseline:`,
    'policy de producao entrou sem o schema.sql ser regenerado.',
    '',
    'Exemplos:',
    ...novas.slice(0, 40).map(p => `  - ${p.schema}.${p.tabela}: ${p.nome}`),
    '',
    'Como corrigir:',
    '  SUPABASE_ACCESS_TOKEN=<token do painel> npm run schema:regen',
    '  git add supabase/schema.sql',
    '',
    'Ou, se a policy foi removida de proposito em producao, atualize',
    `${SNAPSHOT} para refletir o banco e rode de novo.`,
  ].join('\n')
);
process.exit(1);
