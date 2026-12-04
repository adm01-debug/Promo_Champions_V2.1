/**
 * Gate: toda tabela que uma edge function consulta tem de existir no contrato
 * gerado (`src/integrations/supabase/types.ts`).
 *
 * POR QUE ISSO EXISTE
 *
 * Duas functions publicadas em producao consultavam relacoes que NAO EXISTEM
 * no banco, e o erro nao aparecia em teste nenhum:
 *
 *  * `ai-agent-orchestrator` fazia `.from('leads').update({ score })` — nao
 *    existe `public.leads` (a tabela de score e `lead_scores`, chaveada por
 *    `sale_id`). A ferramenta `update_lead_score` falhava em toda execucao e a
 *    run ficava marcada como executada sem ter escrito nada.
 *  * `ranking-api` consultava `.from("team_members")` em seis pontos — tambem
 *    inexistente; toda rota de time respondia erro, incluindo as tres
 *    checagens de pertencimento que protegem dado entre times.
 *
 * Os dois foram corrigidos. Este teste existe para o terceiro nao acontecer:
 * um nome de tabela errado deixa de ser um erro de producao e passa a ser uma
 * falha de CI, no job `Edge Functions Tests (deno)` que ja roda.
 *
 * Mesma ideia do `chunked_in_lint_test.ts`: lint escrito como teste, para nao
 * depender de mudanca em workflow.
 *
 * LIMITES CONHECIDOS
 * Pega so `.from('literal')`. Nome em variavel ou template string nao e
 * verificado — e seria falso positivo garantido. Comentarios sao removidos
 * antes da varredura, senao a propria documentacao de um conserto (que cita o
 * nome errado para explicar o bug) quebraria o gate.
 */
import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';

const RAIZ = new URL('../../../', import.meta.url).pathname;

/** Nomes de tabela/view do schema public, como o types.ts gerado declara. */
async function relacoesDoContrato(): Promise<Set<string>> {
  const types = await Deno.readTextFile(`${RAIZ}src/integrations/supabase/types.ts`);
  const nomes = new Set<string>();
  for (const m of types.matchAll(/\n {6}(\w+): \{\n {8}Row: \{/g)) {
    if (m[1]) nomes.add(m[1]);
  }
  return nomes;
}

/**
 * Remove comentarios de bloco e de linha.
 *
 * Nao e um parser: strings que contenham `//` ou `/*` podem ser recortadas por
 * engano. Para esta varredura isso e aceitavel — o pior caso e deixar de
 * checar um `.from()`, nunca acusar um nome valido.
 */
function semComentarios(fonte: string): string {
  return fonte.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\/\/.*$/gm, '');
}

async function arquivosDeFunction(): Promise<string[]> {
  const base = `${RAIZ}supabase/functions`;
  const encontrados: string[] = [];
  for await (const dir of Deno.readDir(base)) {
    if (!dir.isDirectory || dir.name === '_shared') continue;
    for await (const arquivo of Deno.readDir(`${base}/${dir.name}`)) {
      if (arquivo.isFile && arquivo.name.endsWith('.ts') && !arquivo.name.endsWith('_test.ts')) {
        encontrados.push(`${base}/${dir.name}/${arquivo.name}`);
      }
    }
  }
  return encontrados.sort();
}

Deno.test('nenhuma edge function consulta tabela fora do contrato gerado', async () => {
  const contrato = await relacoesDoContrato();
  // Guarda do proprio gate: se o types.ts nao for lido, `contrato` fica vazio
  // e o teste passaria sem verificar nada.
  if (contrato.size < 100) {
    throw new Error(
      `types.ts devolveu só ${contrato.size} relações — o gate não teria o que comparar`,
    );
  }

  const violacoes: string[] = [];
  for (const caminho of await arquivosDeFunction()) {
    const fonte = semComentarios(await Deno.readTextFile(caminho));
    for (const m of fonte.matchAll(/\.from\(\s*['"]([A-Za-z_][A-Za-z0-9_]*)['"]/g)) {
      const tabela = m[1];
      if (!tabela || contrato.has(tabela)) continue;
      const linha = fonte.slice(0, m.index).split('\n').length;
      violacoes.push(`${caminho.replace(RAIZ, '')}:${linha} → .from('${tabela}')`);
    }
  }

  assertEquals(
    violacoes,
    [],
    `Tabela inexistente em edge function (confira o nome em types.ts; se a tabela é nova, rode o types-sync):\n${violacoes.join('\n')}`,
  );
});
