// CT-01 — Gate de cobertura do registro de contratos de entrada.
//
// O que este teste impede: endpoint que recebe tráfego de fora (parceiro,
// provedor ou o próprio navegador), lê corpo e vai para produção sem contrato
// declarado nem motivo escrito. O gate `scripts/lint-input-validation.ts` já
// cobre "grava no banco sem importar validador"; este cobre o degrau seguinte,
// "aceita payload sem contrato versionado e testável".
//
// Também reprova registro podre: entrada apontando para função que não existe
// mais, função listada nos dois lados, e `schema_externo` cujo arquivo ou
// export sumiu (a regra shared-not-to-function impede importar e conferir de
// verdade, então aqui a conferência é no texto do arquivo).

import { assert, assertEquals } from "jsr:@std/assert@1";
import {
  CONTRATOS_DE_ENTRADA,
  SEM_CONTRATO_DE_PAYLOAD,
  VALIDACAO_FORA_DO_REGISTRO,
} from "./contract-registry.ts";

const RAIZ_FUNCOES = new URL("../", import.meta.url);
const CONFIG_TOML = new URL("../../config.toml", import.meta.url);

/**
 * Despachantes de SAÍDA: assinam HMAC porque mandam webhook para fora, não
 * porque recebem um. Não têm contrato de entrada a declarar. Espelha a ideia de
 * INTERNAS_POR_DESENHO em scripts/check-edge-public-surface.mjs.
 */
const DESPACHANTES_DE_SAIDA: Record<string, string> = {
  "dispatch-webhook": "despacha webhook assinado para o parceiro; quem chama é cron/função com service_role",
  "credit-dispatch": "despacha pedido de análise para o Promo Finance",
  "supply-dispatch": "despacha pedido de compra para o Promo Supply",
};

const PADRAO_CORPO =
  /req\.json\(\)|req\.text\(\)|req\.arrayBuffer\(\)|readUtf8BodyWithinLimit|lerPostAssinado|\.formData\(\)|URLSearchParams\(rawBody\)/;

/** Credencial típica de quem RECEBE de fora (não há JWT do app para validar). */
const PADRAO_CREDENCIAL_EXTERNA = [
  /x-webhook-signature/i,
  /verifyTwilioSignature/,
  /x-zapp-secret/i,
  /webhook-auth\.ts/,
  /criarHandlerRecebedor/,
  /hmacSha256/i,
  /HMAC/,
];

/** Abertos por desenho, sem credencial própria (ALLOWLIST do guard de superfície). */
const ABERTOS_SEM_CREDENCIAL = new Set(["csp-report", "log-web-vitals", "ip-gate", "health"]);

function funcoesAbertas(toml: string): string[] {
  const abertas: string[] = [];
  let atual: string | null = null;
  for (const linha of toml.split(/\r?\n/)) {
    const secao = linha.match(/^\[functions\.([A-Za-z0-9_.-]+)\]/);
    if (secao) {
      atual = secao[1];
      continue;
    }
    if (/^\s*\[/.test(linha)) {
      atual = null;
      continue;
    }
    if (atual && /^\s*verify_jwt\s*=\s*false\s*(#.*)?$/.test(linha)) {
      abertas.push(atual);
      atual = null;
    }
  }
  return abertas;
}

async function fonteDaFuncao(nome: string): Promise<string | null> {
  try {
    return await Deno.readTextFile(new URL(`${nome}/index.ts`, RAIZ_FUNCOES));
  } catch {
    return null;
  }
}

Deno.test("todo endpoint de entrada externa tem contrato registrado ou motivo escrito", async () => {
  const toml = await Deno.readTextFile(CONFIG_TOML);
  const faltando: string[] = [];

  for (const nome of funcoesAbertas(toml)) {
    if (DESPACHANTES_DE_SAIDA[nome]) continue;
    const fonte = await fonteDaFuncao(nome);
    if (fonte === null) continue; // superfície órfã é problema de outro guard
    if (!PADRAO_CORPO.test(fonte)) continue;
    const recebeDeFora = ABERTOS_SEM_CREDENCIAL.has(nome) ||
      PADRAO_CREDENCIAL_EXTERNA.some((re) => re.test(fonte));
    if (!recebeDeFora) continue;

    const temContrato = Object.hasOwn(CONTRATOS_DE_ENTRADA, nome);
    const temMotivo = Object.hasOwn(SEM_CONTRATO_DE_PAYLOAD, nome);
    if (!temContrato && !temMotivo) faltando.push(nome);
  }

  assertEquals(
    faltando,
    [],
    `endpoint(s) de entrada sem contrato: ${faltando.join(", ")} — registre em ` +
      `CONTRATOS_DE_ENTRADA ou justifique em SEM_CONTRATO_DE_PAYLOAD ` +
      `(supabase/functions/_shared/contract-registry.ts)`,
  );
});

Deno.test("registro não tem entrada morta nem função nos dois lados", async () => {
  const problemas: string[] = [];

  for (const [nome, contrato] of Object.entries(CONTRATOS_DE_ENTRADA)) {
    assertEquals(contrato.funcao, nome, `chave ${nome} diverge de contrato.funcao`);
    if (await fonteDaFuncao(nome) === null) {
      problemas.push(`${nome}: registrado mas supabase/functions/${nome}/index.ts não existe`);
    }
    if (Object.hasOwn(SEM_CONTRATO_DE_PAYLOAD, nome)) {
      problemas.push(`${nome}: está em CONTRATOS_DE_ENTRADA e em SEM_CONTRATO_DE_PAYLOAD`);
    }
  }

  for (const [nome, motivo] of Object.entries(SEM_CONTRATO_DE_PAYLOAD)) {
    if (await fonteDaFuncao(nome) === null) {
      problemas.push(`${nome}: dispensado mas a função não existe — entrada morta`);
    }
    if (motivo.trim().length < 40) {
      problemas.push(`${nome}: motivo curto demais para explicar a dispensa`);
    }
  }

  assertEquals(problemas, [], problemas.join(" | "));
});

Deno.test("todo contrato tem versão padrão coerente e pelo menos um schema alcançável", () => {
  for (const [nome, contrato] of Object.entries(CONTRATOS_DE_ENTRADA)) {
    const versoes = Object.keys(contrato.versoes);
    assert(versoes.length > 0, `${nome}: nenhuma versão declarada`);
    assert(
      Object.hasOwn(contrato.versoes, contrato.versao_padrao),
      `${nome}: versao_padrao "${contrato.versao_padrao}" não está em versoes (${versoes.join(", ")})`,
    );
    assertEquals(
      contrato.versoes[contrato.versao_padrao].estado,
      "atual",
      `${nome}: a versão padrão não pode estar descontinuada`,
    );
    const temSchema = versoes.some((v) => contrato.versoes[v].schema !== undefined);
    assert(
      temSchema || contrato.schema_externo !== undefined,
      `${nome}: nenhuma versão tem schema e não há schema_externo`,
    );
    for (const v of versoes) {
      const registro = contrato.versoes[v];
      if (registro.estado === "descontinuada") {
        assert(
          registro.aceita_ate !== undefined,
          `${nome} v${v}: versão descontinuada precisa de aceita_ate`,
        );
      }
      if (registro.divergencia_conhecida !== undefined) {
        assert(
          registro.divergencia_conhecida.includes("index.ts:"),
          `${nome} v${v}: divergência precisa apontar arquivo:linha`,
        );
      }
    }
    assert(contrato.emissor.trim().length > 0, `${nome}: emissor vazio`);
  }
});

Deno.test("schema_externo aponta para arquivo e export que existem", async () => {
  for (const [nome, contrato] of Object.entries(CONTRATOS_DE_ENTRADA)) {
    const externo = contrato.schema_externo;
    if (!externo) continue;
    // _shared não pode importar de função específica (shared-not-to-function),
    // então a conferência é textual: o arquivo existe e exporta o nome.
    const alvo = new URL(`../../../${externo.arquivo}`, import.meta.url);
    let fonte: string;
    try {
      fonte = await Deno.readTextFile(alvo);
    } catch {
      throw new Error(`${nome}: schema_externo.arquivo não existe: ${externo.arquivo}`);
    }
    assert(
      new RegExp(`export\\s+const\\s+${externo.exporta}\\b`).test(fonte),
      `${nome}: ${externo.arquivo} não exporta const ${externo.exporta}`,
    );
  }
});

// ---------------------------------------------------------------------------
// CT-02 — Censo completo: nenhum endpoint aberto que lê corpo fica de fora.
//
// O gate acima cobre só quem recebe de fora. Estes dois cobrem o resto: todo
// endpoint que o config.toml abre e que lê corpo tem de estar classificado em
// exatamente um lugar, e cada classificação tem de apontar a linha que decide o
// destino do corpo. Endpoint aberto NOVO que lê corpo reprova aqui até ser
// medido — é esse o ponto.
// ---------------------------------------------------------------------------

/** Todo endpoint aberto que lê corpo, qualquer que seja a credencial. */
async function abertosQueLeemCorpo(toml: string): Promise<string[]> {
  const nomes: string[] = [];
  for (const nome of funcoesAbertas(toml)) {
    if (DESPACHANTES_DE_SAIDA[nome]) continue;
    const fonte = await fonteDaFuncao(nome);
    if (fonte === null) continue; // superfície órfã é problema de outro guard
    if (!PADRAO_CORPO.test(fonte)) continue;
    nomes.push(nome);
  }
  return nomes;
}

Deno.test("todo endpoint aberto que lê corpo está classificado em exatamente um lugar", async () => {
  const toml = await Deno.readTextFile(CONFIG_TOML);
  const semClassificacao: string[] = [];
  const classificadoDuasVezes: string[] = [];

  for (const nome of await abertosQueLeemCorpo(toml)) {
    const onde = [
      Object.hasOwn(CONTRATOS_DE_ENTRADA, nome) ? "CONTRATOS_DE_ENTRADA" : null,
      Object.hasOwn(SEM_CONTRATO_DE_PAYLOAD, nome) ? "SEM_CONTRATO_DE_PAYLOAD" : null,
      Object.hasOwn(VALIDACAO_FORA_DO_REGISTRO, nome) ? "VALIDACAO_FORA_DO_REGISTRO" : null,
    ].filter((x): x is string => x !== null);

    if (onde.length === 0) semClassificacao.push(nome);
    if (onde.length > 1) classificadoDuasVezes.push(`${nome} (${onde.join(" + ")})`);
  }

  assertEquals(
    semClassificacao,
    [],
    `endpoint(s) aberto(s) que leem corpo e ninguém mediu: ${semClassificacao.join(", ")} — ` +
      `declare o contrato em CONTRATOS_DE_ENTRADA, dispense em SEM_CONTRATO_DE_PAYLOAD ou ` +
      `registre o que o handler faz hoje em VALIDACAO_FORA_DO_REGISTRO ` +
      `(supabase/functions/_shared/contract-registry.ts)`,
  );
  assertEquals(classificadoDuasVezes, [], classificadoDuasVezes.join(" | "));
});

Deno.test("censo de validação aponta linha e não guarda função morta", async () => {
  const problemas: string[] = [];

  for (const [nome, medida] of Object.entries(VALIDACAO_FORA_DO_REGISTRO)) {
    const fonte = await fonteDaFuncao(nome);
    if (fonte === null) {
      problemas.push(`${nome}: medido mas supabase/functions/${nome}/index.ts não existe`);
      continue;
    }
    const linha = medida.evidencia.match(/^index\.ts:(\d+)$/);
    if (!linha) {
      problemas.push(`${nome}: evidencia "${medida.evidencia}" não está na forma index.ts:LINHA`);
      continue;
    }
    const total = fonte.split(/\r?\n/).length;
    if (Number(linha[1]) > total) {
      problemas.push(
        `${nome}: evidencia aponta a linha ${linha[1]} mas o arquivo tem ${total} — remeça a medição`,
      );
    }
    if (medida.nota.trim().length < 30) {
      problemas.push(`${nome}: nota curta demais para dizer o que foi medido`);
    }
  }

  assertEquals(problemas, [], problemas.join(" | "));
});

// ---------------------------------------------------------------------------
// CT-04 — Cobertura TOTAL da superfície aberta.
//
// Os testes acima cobrem quem lê corpo. Este fecha a conta das 107 funções
// declaradas abertas em config.toml: cada uma precisa cair em exatamente um
// balde, e o balde "não recebe payload" é MEDIDO (ausência de qualquer forma
// de ler corpo), não presumido. Assim a frase "nenhum endpoint fica sem
// validação" passa a ter um número conferível em vez de ser promessa.
// ---------------------------------------------------------------------------

/**
 * Toda forma de um handler Deno chegar ao corpo da requisição. Mais ampla que
 * PADRAO_CORPO de propósito: aqui a ausência de match é que vira afirmação, e
 * afirmação precisa do teste mais severo, não do mais frouxo.
 */
const PADRAO_QUALQUER_CORPO = new RegExp(
  [
    // leituras diretas do Request
    /req\.json\(\)/, /req\.text\(\)/, /req\.arrayBuffer\(\)/, /req\.blob\(\)/,
    /req\.bytes\(\)/, /req\.formData\(\)/, /req\.body\b/,
    // variações de nome do parâmetro
    /request\.json\(\)/, /request\.text\(\)/, /request\.formData\(\)/, /request\.body\b/,
    // helpers compartilhados que leem corpo por dentro
    /readUtf8BodyWithinLimit/, /lerPostAssinado/, /criarHandlerRecebedor/,
    /validateWebhookPayload/, /lerEntradaInterna/,
    // parse de corpo já lido
    /URLSearchParams\(rawBody\)/, /\.formData\(\)/,
  ].map((r) => r.source).join("|"),
);

Deno.test("CT-04: toda função aberta cai em exatamente um balde", async () => {
  const toml = await Deno.readTextFile(CONFIG_TOML);
  const abertas = funcoesAbertas(toml);

  // Sanidade: se o parser de config.toml quebrar, o resto do teste vira teatro.
  assertEquals(
    abertas.length > 50,
    true,
    `esperava dezenas de funções abertas, achei ${abertas.length} — parser de config.toml quebrou?`,
  );

  const baldes = {
    contrato: [] as string[],
    censo: [] as string[],
    dispensado: [] as string[],
    despachante: [] as string[],
    semPayload: [] as string[],
    orfa: [] as string[],
  };
  const emDoisBaldes: string[] = [];
  const leCorpoSemClassificacao: string[] = [];

  for (const nome of abertas) {
    if (DESPACHANTES_DE_SAIDA[nome]) {
      baldes.despachante.push(nome);
      continue;
    }
    const fonte = await fonteDaFuncao(nome);
    if (fonte === null) {
      baldes.orfa.push(nome);
      continue;
    }

    const onde = [
      Object.hasOwn(CONTRATOS_DE_ENTRADA, nome) ? "contrato" : null,
      Object.hasOwn(VALIDACAO_FORA_DO_REGISTRO, nome) ? "censo" : null,
      Object.hasOwn(SEM_CONTRATO_DE_PAYLOAD, nome) ? "dispensado" : null,
    ].filter((x): x is string => x !== null);

    if (onde.length > 1) {
      emDoisBaldes.push(`${nome} (${onde.join(" + ")})`);
      continue;
    }
    if (onde.length === 1) {
      baldes[onde[0] as "contrato" | "censo" | "dispensado"].push(nome);
      continue;
    }

    // Sem classificação: só é aceitável se NENHUMA forma de ler corpo aparece.
    if (PADRAO_QUALQUER_CORPO.test(fonte)) {
      leCorpoSemClassificacao.push(nome);
    } else {
      baldes.semPayload.push(nome);
    }
  }

  assertEquals(
    leCorpoSemClassificacao,
    [],
    `função(ões) aberta(s) que tocam o corpo e ninguém mediu: ` +
      `${leCorpoSemClassificacao.join(", ")} — classifique em ` +
      `CONTRATOS_DE_ENTRADA, VALIDACAO_FORA_DO_REGISTRO ou SEM_CONTRATO_DE_PAYLOAD`,
  );
  assertEquals(emDoisBaldes, [], emDoisBaldes.join(" | "));
  assertEquals(
    baldes.orfa,
    [],
    `superfície aberta sem index.ts: ${baldes.orfa.join(", ")}`,
  );

  // A soma precisa fechar com o total — se não fechar, algum caminho acima
  // engoliu função em silêncio.
  const somados = baldes.contrato.length + baldes.censo.length +
    baldes.dispensado.length + baldes.despachante.length +
    baldes.semPayload.length;
  assertEquals(
    somados,
    abertas.length,
    `soma dos baldes (${somados}) não fecha com as abertas (${abertas.length})`,
  );
});

Deno.test("CT-04: nenhuma função aberta segue em estado fraco de validação", () => {
  const fracos = Object.entries(VALIDACAO_FORA_DO_REGISTRO)
    .filter(([, v]) => v.estado === "sem_recusa" || v.estado === "recusa_fora_do_padrao")
    .map(([nome, v]) => `${nome} (${v.estado}, ${v.evidencia})`);

  assertEquals(
    fracos,
    [],
    `endpoint(s) aberto(s) que ainda aceitam corpo inválido em silêncio ou ` +
      `recusam como 500/200: ${fracos.join(", ")} — ou conserte, ou explique a ` +
      `exceção aqui de propósito`,
  );
});

// ---------------------------------------------------------------------------
// CT-05 — A evidência do censo tem de continuar verdadeira.
//
// Censo é nota congelada: o `arquivo:linha` vira mentira no primeiro refactor
// que empurra as linhas. Estes testes conferem a nota contra a fonte, para que
// ninguém leia "recusa_400" de um handler que parou de recusar.
//
// Sobre a largura da janela: a primeira versão deste gate usava ±6 e foi
// REPROVADA no próprio teste de mutação — mover a evidência de visual-search de
// 58 para 200 continuou passando. Medindo, ±6 casa com 43 de 126 linhas
// arbitrárias (34%), ou seja, aceitaria um terço de qualquer chute. Por isso a
// janela é ±2, que cobre 37 dos 42, e os 5 que precisam de mais aparecem
// nomeados abaixo com o raio medido de cada um. Exceção escrita vale mais do
// que janela larga: a larga esconde todas as exceções de uma vez.
// ---------------------------------------------------------------------------

/** Formas de recusar payload nos handlers que respondem 4xx direto. */
const PADRAO_RECUSA_4XX = new RegExp(
  [
    /status:\s*4\d\d/, /status:\s*HTTP_STATUS/, /,\s*4\d\d\s*\)/,
    /validationErrorResponse/, /validationFailureResponse/,
    /validationErrorEnvelope/, /errorEnvelope\(/, /jsonErr\(/, /falha\(/,
    /validateString/, /validateUUID/, /validateNumber/, /validateEnum/,
    /validateArray/, /collectErrors/, /safeParse/, /\.parse\(/,
    /throw new (Error|BadRequest)/,
  ].map((r) => r.source).join("|"),
);

const JANELA_4XX = 2;
const JANELA_422 = 2;

/**
 * Raio medido, por endpoint, de quem precisa de mais que JANELA_4XX. Cada um
 * foi conferido à mão: a linha citada é a do ponto que decide o destino do
 * corpo, e a recusa aparece poucas linhas depois.
 */
const RAIO_MEDIDO: Record<string, number> = {
  "analyze-objection-handling": 4,
  "detect-competitor-mentions": 4,
  "forecast-narrative": 3,
  "predictive-scoring-explain": 4,
  "visual-search": 4,
};

function janela(fonte: string, linha: number, raio: number): string {
  const linhas = fonte.split("\n");
  return linhas.slice(Math.max(0, linha - 1 - raio), linha + raio).join("\n");
}

Deno.test("CT-05: cada recusa_400 do censo recusa mesmo, na linha citada", async () => {
  const errados: string[] = [];
  const folgaDemais: string[] = [];

  for (const [nome, medida] of Object.entries(VALIDACAO_FORA_DO_REGISTRO)) {
    if (medida.estado !== "recusa_400") continue;
    const fonte = await fonteDaFuncao(nome);
    if (fonte === null) {
      errados.push(`${nome}: sem index.ts`);
      continue;
    }
    const linha = Number(medida.evidencia.split(":")[1]);
    const raio = RAIO_MEDIDO[nome] ?? JANELA_4XX;

    if (!PADRAO_RECUSA_4XX.test(janela(fonte, linha, raio))) {
      errados.push(
        `${nome} (${medida.evidencia}): nenhuma recusa a ${raio} linha(s) do ponto citado`,
      );
      continue;
    }
    // Quem está na lista de exceção e passou a caber na janela padrão deve
    // sair da lista — exceção que não é mais exceção mascara regressão.
    if (
      RAIO_MEDIDO[nome] !== undefined &&
      PADRAO_RECUSA_4XX.test(janela(fonte, linha, JANELA_4XX))
    ) {
      folgaDemais.push(nome);
    }
  }

  assertEquals(
    errados,
    [],
    `censo desatualizado — a linha citada não mostra mais recusa:\n${errados.join("\n")}`,
  );
  assertEquals(
    folgaDemais,
    [],
    `tire de RAIO_MEDIDO, já cabe na janela padrão: ${folgaDemais.join(", ")}`,
  );
});

Deno.test("CT-05: cada recusa_422 do censo aponta a chamada que valida", async () => {
  const errados: string[] = [];
  for (const [nome, medida] of Object.entries(VALIDACAO_FORA_DO_REGISTRO)) {
    if (medida.estado !== "recusa_422") continue;
    const fonte = await fonteDaFuncao(nome);
    if (fonte === null) {
      errados.push(`${nome}: sem index.ts`);
      continue;
    }
    const linha = Number(medida.evidencia.split(":")[1]);
    if (!/lerEntradaInterna\(/.test(janela(fonte, linha, JANELA_422))) {
      errados.push(`${nome} (${medida.evidencia}): não aponta lerEntradaInterna`);
      continue;
    }
    // Validar sem dar return deixa o payload errado seguir adiante.
    if (!/if\s*\(!\w+\.ok\)\s*return/.test(fonte)) {
      errados.push(`${nome}: valida mas não dá return na recusa`);
    }
  }
  assertEquals(
    errados,
    [],
    `censo recusa_422 desatualizado:\n${errados.join("\n")}`,
  );
});
