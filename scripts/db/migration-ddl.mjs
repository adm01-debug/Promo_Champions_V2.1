/**
 * Detecta se uma migration declara DDL — isto e, se ela muda a ESTRUTURA do
 * banco e portanto precisa aparecer em `supabase/schema.sql`.
 *
 * Existe porque o gate `check-schema-sql-fresh.mjs` exigia que TODA PR que
 * toca `supabase/migrations/` tambem tocasse `supabase/schema.sql`, sem
 * excecao. Para uma migration que so mexe em DADO (INSERT numa allowlist,
 * `cron.schedule`, backfill de coluna), nao ha nada para regenerar: o
 * `schema.sql` sai identico. O autor ficava entre reprovar o gate ou editar o
 * dump so para enganar a comparacao — as duas saidas ruins.
 *
 * A isencao nao e na palavra do autor. Ela exige as DUAS coisas:
 *   1. o marcador `-- SEM DDL: INTENCIONAL` no arquivo, que registra a
 *      intencao para quem revisa; e
 *   2. a conferencia estatica aqui, que reprova se houver DDL de verdade.
 *
 * Na duvida o resultado e "tem DDL": e melhor o gate pedir um `schema.sql`
 * desnecessario do que deixar passar estrutura sem retrato.
 */

/** Marcador que o autor escreve na migration para pedir a isencao. */
export const MARCADOR_SEM_DDL = '-- SEM DDL: INTENCIONAL';

// CREATE / ALTER / DROP de objeto de schema. Cobre as formas com OR REPLACE,
// UNIQUE, MATERIALIZED e IF (NOT) EXISTS no meio.
const DDL_OBJETO =
  /\b(?:CREATE|ALTER|DROP)\s+(?:OR\s+REPLACE\s+)?(?:UNIQUE\s+)?(?:MATERIALIZED\s+)?(?:FOREIGN\s+)?(?:TABLE|VIEW|FUNCTION|PROCEDURE|TRIGGER|INDEX|TYPE|POLICY|SEQUENCE|SCHEMA|EXTENSION|PUBLICATION|SUBSCRIPTION|DOMAIN|RULE|AGGREGATE|OPERATOR|CAST|SERVER|ROLE|USER|DATABASE|TABLESPACE|COLLATION|STATISTICS)\b/i;

// Mudancas que nao casam o padrao acima mas tambem vivem no schema.sql.
const DDL_OUTROS = [
  /\bGRANT\b/i,
  /\bREVOKE\b/i,
  /\bCOMMENT\s+ON\b/i,
  /\bROW\s+LEVEL\s+SECURITY\b/i,
  /\bSECURITY\s+(?:DEFINER|INVOKER)\b/i,
  /\bOWNER\s+TO\b/i,
  /\bRENAME\s+TO\b/i,
];

/**
 * Remove comentarios de linha (`-- ...`) e de bloco. Nao remove literais nem
 * blocos dollar-quoted: DDL dentro de `EXECUTE '...'` ou de `DO $$ ... $$`
 * continua contando como DDL, que e o que se quer.
 */
export function semComentarios(sql) {
  return String(sql)
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/--[^\n]*/g, ' ');
}

/** True quando a migration muda a estrutura do banco. */
export function declaraDdl(sql) {
  const limpo = semComentarios(sql);
  if (DDL_OBJETO.test(limpo)) return true;
  return DDL_OUTROS.some(re => re.test(limpo));
}

/**
 * True quando o autor escreveu o marcador de isencao. Exige a linha inteira,
 * para que a palavra solta no meio de um texto nao valha como pedido.
 */
export function pediuIsencao(sql) {
  return String(sql)
    .split('\n')
    .some(linha => linha.trim() === MARCADOR_SEM_DDL);
}

/**
 * Decide a isencao de um arquivo de migration.
 * @returns {{isenta: boolean, motivo: string}}
 */
export function avaliarIsencao(caminho, sql) {
  const pediu = pediuIsencao(sql);
  const temDdl = declaraDdl(sql);

  if (!pediu && !temDdl) {
    return {
      isenta: false,
      motivo:
        `${caminho}: nao declara DDL, mas tambem nao tem o marcador. ` +
        `Escreva a linha \`${MARCADOR_SEM_DDL}\` na migration para pedir a isencao.`,
    };
  }
  if (pediu && temDdl) {
    return {
      isenta: false,
      motivo:
        `${caminho}: tem o marcador \`${MARCADOR_SEM_DDL}\`, mas o arquivo declara DDL. ` +
        'O marcador nao dispensa a conferencia: regenere o schema.sql ou tire o marcador.',
    };
  }
  if (!pediu && temDdl) {
    return { isenta: false, motivo: `${caminho}: declara DDL.` };
  }
  return { isenta: true, motivo: `${caminho}: sem DDL, marcador presente.` };
}
