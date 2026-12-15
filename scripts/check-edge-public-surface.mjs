#!/usr/bin/env node
/**
 * Etapa 161 (docs/qa/10-SUPERFICIE-PUBLICA-EDGE.md): impede a superficie publica
 * das edge functions de divergir de novo.
 *
 * O problema medido na etapa 160: `supabase/config.toml` declara
 * `verify_jwt = false` para 29 funcoes, mas o gateway NAO e a autoridade real —
 * medicao ao vivo de 12/12/2026 mostra funcoes declaradas fechadas executando
 * sem JWT (`generate-coaching-actions` responde `Method not allowed` sem header).
 * Logo, quem abre a superficie e a funcao, nao o `verify_jwt`. Sem uma guarda,
 * uma funcao nova nasce publica por descuido e ninguem percebe.
 *
 * Regras verificadas (offline, deterministicas, sem rede):
 *   1. Toda funcao aberta precisa de credencial propria no `index.ts`
 *      (HMAC, segredo compartilhado, token validado, cron secret, getUser).
 *   2. Funcao aberta sem credencial propria so passa se estiver em ALLOWLIST
 *      com o motivo escrito — e a allowlist nao pode ficar obsoleta.
 *   3. Funcao com cara de webhook externo (`receive-*`, `*inbound-webhook`,
 *      `twilio-*`) precisa estar declarada aberta OU listada como interna.
 *
 * Sai 1 em qualquer violacao. Sem `supabase/config.toml`, imprime skip e sai 0.
 */
import { readFileSync, existsSync, readdirSync, realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const CONFIG = join(ROOT, 'supabase/config.toml');
const FUNCTIONS = join(ROOT, 'supabase/functions');

/**
 * Credencial propria: o `verify_jwt` nao vale como defesa, entao a funcao
 * precisa recusar sozinha quem nao tem direito. Cada padrao abaixo e um
 * mecanismo real em uso no repositorio.
 */
export const CREDENCIAIS = [
  /webhook-auth/, // _shared/webhook-auth.ts
  /_internal_secrets/, // cron secret lido do banco
  /[Hh][Mm][Aa][Cc]/,
  /_(WEBHOOK|API)_(SECRET|KEY)\b/,
  /x-webhook-signature/i,
  /X-Embed-Token/i,
  /embed_?[Tt]oken/,
  /x-cron-secret/i,
  /getUserClient\s*\(/,
  /\.auth\.getUser\s*\(/,
  /validateToken\s*\(/,
  /verify[A-Za-z]*Token\s*\(/,
  /headers\.get\(\s*["']authorization["']\s*\)/i,
  /verifyTwilioSignature/,
  /signatureMatches|verificarAssinatura|verifyHmac|timingSafeEqual/,
];

/**
 * Superficie publica por desenho: nao ha credencial a conferir, e o motivo fica
 * escrito para a proxima pessoa nao reabrir a discussao.
 */
export const ALLOWLIST = {
  // sonda de disponibilidade — responde so status/version, nenhum dado
  health: 'sonda de disponibilidade; resposta tem apenas status, version e timestamp',
  // telemetria do navegador: dado de performance, sem conteudo de negocio,
  // com limite de volume antes do parse (ver enforceRateLimit no proprio arquivo)
  'log-web-vitals':
    'telemetria de performance do front; rate-limit antes do parse e nenhum dado de negocio',
  // portao de IP do login: consultado ANTES de existir sessao, entao nao ha JWT
  // para o gateway validar. Le as RPCs com service_role e devolve somente o
  // booleano para o IP do proprio chamador; nenhuma escrita.
  // Ver supabase/functions/ip-gate/index.ts
  'ip-gate': 'portao de IP pre-login; devolve so o resultado para o proprio IP',
  // coletor da CSP Report-Only: quem posta e o proprio navegador, sem sessao, e
  // um header Authorization mataria a coleta. Corpo limitado a 8 KB, lote de 20
  // violacoes e agrupamento por fingerprint no RPC — um flood so incrementa
  // `occurrences`. Ver supabase/functions/csp-report/index.ts (ADR-009).
  'csp-report':
    'coletor da CSP enviado pelo navegador sem sessao; corpo limitado e agrupado por fingerprint',
};

/**
 * Funcoes que parecem webhook externo mas sao internas: quem chama e o cron ou
 * outra funcao com service_role, e por isso nao recebem trafego da internet.
 */
export const INTERNAS_POR_DESENHO = {
  'dispatch-webhook': 'despachante interno chamado por funcao/cron com service_role',
  'twilio-click-to-call':
    'chamada autenticada do app (usuario logado), nao callback da Twilio',
  'winloss-webhook-dispatcher':
    'despachante interno; o receptor externo e winloss-webhook-drain',
  'winloss-webhook-drain': 'drenado por cron com service_role',
  'winloss-webhook-health-monitor': 'monitor interno agendado',
  'winloss-webhook-replay': 'reprocessamento manual autenticado no app',
  'winloss-webhook-replay-batch': 'reprocessamento em lote por cron',
  'winloss-webhook-timeline': 'leitura autenticada no app',
};

/** Extrai os nomes com `verify_jwt = false` do TOML, sem parser externo. */
export function funcoesAbertas(toml) {
  const abertas = [];
  let atual = null;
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

const PADRAO_WEBHOOK_EXTERNO =
  /^(receive-.*|.*inbound.*webhook.*|twilio-call-(status|twiml))$/;

/**
 * Nucleo puro: recebe os dados ja lidos para poder ser testado sem disco.
 * `fontes` e um mapa nome -> texto do index.ts (null quando nao existe).
 */
export function avaliarSuperficie({
  abertas,
  fontes,
  nomesFuncoes,
  allowlist = ALLOWLIST,
  internas = INTERNAS_POR_DESENHO,
}) {
  const violacoes = [];
  const avisos = [];

  for (const nome of abertas) {
    const fonte = fontes[nome];
    if (fonte == null) {
      violacoes.push(
        `${nome}: aberta no config.toml sem supabase/functions/${nome}/index.ts`
      );
      continue;
    }
    if (CREDENCIAIS.some(re => re.test(fonte))) continue;
    if (allowlist[nome]) continue;
    violacoes.push(
      `${nome}: aberta (verify_jwt = false) e sem credencial propria — o gateway nao barra; ` +
        `adicione a verificacao no index.ts ou justifique em ALLOWLIST`
    );
  }

  for (const [nome, motivo] of Object.entries(allowlist)) {
    if (!abertas.includes(nome)) {
      violacoes.push(
        `ALLOWLIST tem "${nome}" mas ele nao esta aberto no config.toml — entrada obsoleta ` +
          `(motivo registrado: ${motivo})`
      );
    }
  }

  for (const nome of nomesFuncoes) {
    if (!PADRAO_WEBHOOK_EXTERNO.test(nome)) continue;
    if (abertas.includes(nome)) continue;
    if (internas[nome]) continue;
    avisos.push(
      `${nome}: nome sugere webhook externo e nao esta declarada aberta — ` +
        `confirme se e interna e registre em INTERNAS_POR_DESENHO`
    );
  }

  return { violacoes, avisos };
}

function main() {
  if (!existsSync(CONFIG)) {
    console.log('[superficie-edge] sem supabase/config.toml — skip');
    return 0;
  }
  const abertas = funcoesAbertas(readFileSync(CONFIG, 'utf8'));
  const nomesFuncoes = existsSync(FUNCTIONS)
    ? readdirSync(FUNCTIONS, { withFileTypes: true })
        .filter(e => e.isDirectory())
        .map(e => e.name)
    : [];
  const fontes = {};
  for (const nome of abertas) {
    const caminho = join(FUNCTIONS, nome, 'index.ts');
    fontes[nome] = existsSync(caminho) ? readFileSync(caminho, 'utf8') : null;
  }

  const { violacoes, avisos } = avaliarSuperficie({ abertas, fontes, nomesFuncoes });

  console.log(`[superficie-edge] ${abertas.length} funcao(oes) declarada(s) aberta(s)`);
  for (const a of avisos) console.log(`  aviso: ${a}`);
  if (violacoes.length === 0) {
    console.log('[superficie-edge] ok: toda funcao aberta valida credencial propria');
    return 0;
  }
  for (const v of violacoes) console.error(`  VIOLACAO: ${v}`);
  console.error(`[superficie-edge] ${violacoes.length} violacao(oes)`);
  return 1;
}

/**
 * Guarda de execucao: so roda quando e chamado como CLI, nunca quando o teste
 * importa as funcoes puras. Comparar `file://` + argv[1] falha quando o argv
 * vem relativo ou com separador do Windows — por isso o realpath + pathToFileURL.
 */
const invocadoDiretamente =
  Boolean(process.argv[1]) &&
  pathToFileURL(realpathSync(process.argv[1])).href === import.meta.url;
if (invocadoDiretamente) {
  process.exit(main());
}
