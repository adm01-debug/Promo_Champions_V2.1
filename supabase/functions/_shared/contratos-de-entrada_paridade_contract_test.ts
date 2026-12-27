// Paridade entre o schema declarado e o que o handler realmente lê (CT-06).
//
// Os outros testes de contrato provam que payload inválido é recusado. Este
// prova outra coisa: que o schema descreve o handler. Dois jeitos de divergir,
// e os dois já apareceram ao medir:
//
//   1. O handler lê um campo que o schema não declara. Como todo schema é
//      `.strict()`, o campo é RECUSADO antes de chegar ao handler: o front
//      passa a tomar 422 e a leitura nunca vê o valor. É o erro caro.
//   2. O schema declara um campo que nenhum handler lê. Às vezes é correto —
//      o chamador manda e o handler ignora de propósito, e sem o campo no
//      schema o `.strict()` recusaria a chamada. Mas também é assim que um
//      campo inventado se esconde: foi o caso de `mode` em
//      EntradaAutoEnrollCadence, que ninguém mandava e ninguém lia, removido
//      junto com este teste.
//
// Por isso o caso 1 reprova sempre, e o caso 2 só passa se estiver em
// ACEITA_E_IGNORA com o chamador que manda o campo escrito ao lado.

import { assertEquals } from "jsr:@std/assert@1";

const DIR = new URL("../", import.meta.url).pathname;

/**
 * Campo declarado que nenhum handler lê, com o chamador que o envia. Sem o
 * campo aqui, `.strict()` recusaria a chamada desse chamador.
 */
const ACEITA_E_IGNORA: Record<string, string> = {
  "analyze-win-loss.insight_id":
    "src/hooks/win-loss/useInsightExplanation.ts manda junto de mode/title/description",
  "detect-winloss-at-risk.force":
    "src/hooks/win-loss/useAtRiskFromPatterns.ts manda no botão atualizar",
  "send-alert-notifications.scheduled_at":
    "o dispatcher do cron manda; o handler decide o destinatário por outro caminho",
  "auto-enroll-cadence.scheduled_at":
    "pg_cron (public.post_internal_edge_job) põe scheduled_at em toda chamada; o handler ignora",
  "predictive-intelligence.scheduled_at":
    "pg_cron (public.post_internal_edge_job) põe scheduled_at em toda chamada; o handler ignora",
  "extract-coaching-actions.scheduled_at":
    "pg_cron (public.post_internal_edge_job) põe scheduled_at em toda chamada; o handler ignora",
  "analyze-win-loss.scheduled_at":
    "pg_cron (public.post_internal_edge_job) põe scheduled_at em toda chamada; o handler ignora",
  "create-stagnant-tasks.scheduled_at":
    "pg_cron (public.post_internal_edge_job) põe scheduled_at em toda chamada; o handler ignora",
  "generate-executive-briefing.scheduled_at":
    "pg_cron (public.post_internal_edge_job) põe scheduled_at em toda chamada; o handler ignora",
  "detect-winloss-at-risk.scheduled_at":
    "pg_cron (public.post_internal_edge_job) põe scheduled_at em toda chamada; o handler ignora",
  "behavioral-analysis.scheduled_at":
    "pg_cron (public.post_internal_edge_job) põe scheduled_at em toda chamada; o handler ignora",
  "analyze-stage-conversion.scheduled_at":
    "pg_cron (public.post_internal_edge_job) põe scheduled_at em toda chamada; o handler ignora",
  "broadcast-sale-notification.scheduled_at":
    "pg_cron (public.post_internal_edge_job) põe scheduled_at em toda chamada; o handler ignora",
  "email-engagement-scorer.scheduled_at":
    "pg_cron (public.post_internal_edge_job) põe scheduled_at em toda chamada; o handler ignora",
  "engagement-score-recompute.scheduled_at":
    "pg_cron (public.post_internal_edge_job) põe scheduled_at em toda chamada; o handler ignora",
};

/** Corpo do `z.object` de um schema, por contagem de chaves (regex não aguenta aninhamento). */
function corpoDoObject(fonte: string, schema: string): string | null {
  const decl = fonte.indexOf(`export const ${schema}`);
  if (decl < 0) return null;
  const abre = fonte.indexOf(".object({", decl);
  if (abre < 0) return null;
  let nivel = 0, ini = -1;
  for (let i = abre + ".object(".length; i < fonte.length; i++) {
    const c = fonte[i];
    if (c === "{") {
      if (nivel === 0) ini = i + 1;
      nivel++;
    } else if (c === "}") {
      nivel--;
      if (nivel === 0) return fonte.slice(ini, i);
    }
  }
  return null;
}

/** Chaves de primeiro nível: as que aparecem fora de qualquer aninhamento. */
function chavesDeTopo(corpo: string): string[] {
  const chaves: string[] = [];
  let nivel = 0, inicioDeLinha = true, buf = "";
  for (const c of corpo) {
    if (c === "{" || c === "(" || c === "[") nivel++;
    else if (c === "}" || c === ")" || c === "]") nivel--;
    if (nivel !== 0) continue;
    if (c === "\n") {
      inicioDeLinha = true;
      buf = "";
      continue;
    }
    if (inicioDeLinha && /[\w:]/.test(c)) {
      buf += c;
      const m = buf.match(/^(\w+):$/);
      if (m) {
        chaves.push(m[1]);
        inicioDeLinha = false;
        buf = "";
      }
      continue;
    }
    if (!/\s/.test(c)) {
      inicioDeLinha = false;
      buf = "";
    }
  }
  return chaves;
}

/** Campos que o handler lê do corpo validado, direto, por alias ou desestruturados. */
function camposLidos(src: string): Set<string> {
  const lidas = new Set<string>();
  for (const m of src.matchAll(/entrada\.dados\??\.(\w+)/g)) lidas.add(m[1]);
  for (const m of src.matchAll(/const\s*\{([^}]*)\}\s*=\s*\n?\s*entrada\.dados/g)) {
    for (const parte of m[1].split(",")) {
      const nome = parte.split(":")[0].trim();
      if (nome) lidas.add(nome);
    }
  }
  // Alias só quando não vem ponto logo depois, senão `const days = entrada.dados.days`
  // seria lido como alias chamado "days".
  for (const m of src.matchAll(/const\s+(\w+)(?::\s*[\w<>[\]|]+)?\s*=\s*entrada\.dados(?!\s*\??\.)/g)) {
    for (const u of src.matchAll(new RegExp(`\\b${m[1]}\\s*\\??\\.(\\w+)`, "g"))) lidas.add(u[1]);
  }
  return lidas;
}

async function parear() {
  const compartilhado = await Deno.readTextFile(`${DIR}_shared/entrada-interna.ts`);
  const schemas: Record<string, string[]> = {};
  for (const m of compartilhado.matchAll(/export const (Entrada\w+)\s*=/g)) {
    const corpo = corpoDoObject(compartilhado, m[1]);
    if (corpo) schemas[m[1]] = chavesDeTopo(corpo);
  }

  const pares: { funcao: string; schema: string; chaves: string[]; lidas: Set<string> }[] = [];
  for (const entrada of Deno.readDirSync(DIR)) {
    if (!entrada.isDirectory || entrada.name.startsWith("_")) continue;
    let src: string;
    try {
      src = await Deno.readTextFile(`${DIR}${entrada.name}/index.ts`);
    } catch {
      continue;
    }
    const uso = src.match(/lerEntradaInterna\(\s*req,\s*(Entrada\w+)/);
    if (!uso) continue;
    pares.push({
      funcao: entrada.name,
      schema: uso[1],
      chaves: schemas[uso[1]] ?? [],
      lidas: camposLidos(src),
    });
  }
  return { pares, schemas };
}

Deno.test("CT-06: todo schema de entrada é achado e tem campo", async () => {
  const { pares } = await parear();
  assertEquals(pares.length, 13, "mudou o número de handlers com lerEntradaInterna");
  const vazios = pares.filter((p) => p.chaves.length === 0).map((p) => `${p.funcao} [${p.schema}]`);
  assertEquals(vazios, [], `schema não encontrado ou sem campo: ${vazios.join(", ")}`);
});

Deno.test("CT-06: handler não lê campo que o schema recusaria", async () => {
  const { pares } = await parear();
  const erros: string[] = [];
  for (const p of pares) {
    for (const lida of p.lidas) {
      if (!p.chaves.includes(lida)) {
        erros.push(
          `${p.funcao}: lê "${lida}", que ${p.schema} não declara — .strict() recusa o payload com 422 antes da leitura`,
        );
      }
    }
  }
  assertEquals(erros, [], `leitura fora do schema:\n${erros.join("\n")}`);
});

Deno.test("CT-06: campo declarado e não lido precisa de chamador escrito", async () => {
  const { pares } = await parear();
  const semJustificativa: string[] = [];
  const justificativaSobrando: string[] = [];

  for (const p of pares) {
    for (const chave of p.chaves) {
      const id = `${p.funcao}.${chave}`;
      if (!p.lidas.has(chave) && !ACEITA_E_IGNORA[id]) {
        semJustificativa.push(
          `${id}: declarado em ${p.schema} e lido por ninguém — ou o handler devia usar, ou o campo não existe`,
        );
      }
      // Justificativa que virou mentira: o handler passou a ler o campo.
      if (p.lidas.has(chave) && ACEITA_E_IGNORA[id]) {
        justificativaSobrando.push(id);
      }
    }
  }

  assertEquals(semJustificativa, [], semJustificativa.join("\n"));
  assertEquals(
    justificativaSobrando,
    [],
    `tire de ACEITA_E_IGNORA, o handler agora lê: ${justificativaSobrando.join(", ")}`,
  );
});

Deno.test("CT-06: ACEITA_E_IGNORA não tem entrada órfã", async () => {
  const { pares } = await parear();
  const existentes = new Set(pares.flatMap((p) => p.chaves.map((c) => `${p.funcao}.${c}`)));
  const orfas = Object.keys(ACEITA_E_IGNORA).filter((id) => !existentes.has(id));
  assertEquals(orfas, [], `campo não existe mais no schema: ${orfas.join(", ")}`);
});
