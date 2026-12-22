// Guard-rail estático do ÚNICO escritor de public.client_interactions.
//
// Causa do bug que este teste fixa: supabase/functions/send-quote-to-client/index.ts
// gravava `interaction_type` e `notes`, colunas que a tabela não tem — as reais são
// `type` (NOT NULL) e `content` (supabase/schema.sql, CREATE TABLE client_interactions;
// src/integrations/supabase/types.ts, bloco client_interactions). O PostgREST recusava a
// linha inteira, e como o retorno do .insert() não era desestruturado o erro sumia sem
// rastro. Efeito para o dono: o diálogo "Timeline — <cliente>" em /clientes (aba de
// interações, src/components/clients/ClientTimeline.tsx) nunca mostrava proposta enviada.
//
// A função é Deno e não roda em Vitest, então o teste lê o fonte — mesmo estilo de
// src/hooks/tasks/createStagnantTasksCronAuth.guard.test.ts. O contrato de colunas é
// extraído de types.ts (gerado do banco) em vez de ser repetido à mão aqui: assim a
// asserção acompanha o schema em vez de envelhecer junto com o bug.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const FONTE = join(process.cwd(), 'supabase/functions/send-quote-to-client/index.ts');
const TYPES = join(process.cwd(), 'src/integrations/supabase/types.ts');
const TIMELINE = join(process.cwd(), 'src/components/clients/ClientTimeline.tsx');

const src = readFileSync(FONTE, 'utf8');
/** Sem comentários: senão a explicação acima casaria com as asserções. */
const executavel = src.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');

/** Colunas aceitas no INSERT, lidas do bloco `client_interactions > Insert` de types.ts. */
function colunasDeInsert(): string[] {
  const types = readFileSync(TYPES, 'utf8');
  const tabela = types.indexOf('      client_interactions: {');
  expect(tabela).toBeGreaterThanOrEqual(0);
  const insert = types.indexOf('Insert: {', tabela);
  const fim = types.indexOf('Update: {', insert);
  expect(insert).toBeGreaterThanOrEqual(0);
  expect(fim).toBeGreaterThan(insert);
  return [...types.slice(insert, fim).matchAll(/^\s{10}(\w+)\??:/gm)].map(m => m[1]!);
}

/** Chaves do objeto passado ao .insert() de client_interactions no fonte da function. */
function chavesGravadas(): string[] {
  const from = executavel.indexOf('.from("client_interactions")');
  expect(from).toBeGreaterThanOrEqual(0);
  const insert = executavel.indexOf('.insert({', from);
  expect(insert).toBeGreaterThanOrEqual(0);
  // Vai até o fecho do objeto no mesmo nível de indentação da chamada.
  const trecho = executavel.slice(insert, executavel.indexOf('\n        });', insert));
  // Só o primeiro nível: `metadata` é um objeto aninhado e suas chaves não são colunas.
  return [...trecho.matchAll(/^\s{10}(\w+):/gm)].map(m => m[1]!);
}

describe('send-quote-to-client: registro da proposta na timeline do cliente', () => {
  it('grava apenas colunas que existem em client_interactions', () => {
    const colunas = colunasDeInsert();
    expect(colunas).toContain('type');
    expect(colunas).toContain('content');

    const gravadas = chavesGravadas();
    expect(gravadas.length).toBeGreaterThan(0);
    for (const chave of gravadas) {
      expect(colunas, `coluna inexistente no INSERT: ${chave}`).toContain(chave);
    }
  });

  it('preenche `type`, que é NOT NULL, e o texto em `content`', () => {
    const gravadas = chavesGravadas();
    // Sem `type` o INSERT morre na constraint, mesmo com o resto correto.
    expect(gravadas).toContain('type');
    expect(gravadas).toContain('content');
    expect(gravadas).toContain('client_id');
  });

  it('não volta a usar os nomes errados que quebraram o registro', () => {
    expect(executavel).not.toMatch(/interaction_type:/);
    const gravadas = chavesGravadas();
    expect(gravadas).not.toContain('notes');
  });

  it('usa um `type` que a Timeline do cliente sabe renderizar', () => {
    // A Timeline tem dicionário próprio de ícone e rótulo por tipo; gravar um tipo fora
    // dele faria a interação aparecer como texto cru no filtro e sem ícone.
    const tipo = /type:\s*"([a-z_]+)"/.exec(executavel)?.[1];
    expect(tipo).toBeTruthy();
    const timeline = readFileSync(TIMELINE, 'utf8');
    const rotulos = timeline.slice(
      timeline.indexOf('const activityLabels'),
      timeline.indexOf('const outcomeColors')
    );
    expect(rotulos).toContain(`${tipo}:`);
  });

  it('confere o erro do INSERT em vez de engoli-lo', () => {
    // A causa raiz de o bug ter durado tanto: o retorno não era lido, então o PostgREST
    // recusava a linha em silêncio.
    const from = executavel.indexOf('.from("client_interactions")');
    const trecho = executavel.slice(Math.max(0, from - 200), from + 600);
    expect(trecho).toMatch(/const \{ error: \w+ \}/);
    expect(trecho).toMatch(/if \(\w*[Ee]rror\w*\)/);
  });
});
