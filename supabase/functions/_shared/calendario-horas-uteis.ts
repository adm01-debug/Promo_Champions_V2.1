/**
 * Horas úteis do ecossistema (RB-043; fonte: DP V3, RB-005/DEC-02, RN-16).
 *
 * Adaptador com duas fontes de feriado e UMA conta:
 *   - "dp": lista de feriados lida da edge `calendario-api` do Departamento
 *     Pessoal V3 (leitura assinada por HMAC; contrato em
 *     Departamento_Pessoal_V3/supabase/functions/calendario-api/logica.ts).
 *     Liga sozinho quando os três segredos CALENDARIO_DP_* existem.
 *   - "padrao": sem os segredos, expediente seg–sex 08:00–18:00
 *     America/Sao_Paulo e NENHUM feriado (não inventamos feriado aqui).
 *
 * A soma de horas úteis repete o algoritmo de `calendario_somar_horas_uteis`
 * do DP (mesmo expediente, prazo que cai no fim do expediente fica nele), para
 * quem calcula aqui contar igual ao DP — é o uso previsto pela própria API
 * ("toda resposta traz o expediente usado, para quem calcula localmente").
 *
 * Puro TypeScript (Intl + WebCrypto): roda no Deno e no navegador.
 */
import { BUSINESS_TZ } from "./business-date.ts";

/** Expediente único (o mesmo que o DP devolve em `expediente`). */
export const EXPEDIENTE = {
  inicio: "08:00",
  fim: "18:00",
  dias: "seg-sex",
  fuso: BUSINESS_TZ,
} as const;

const INICIO_MS = 8 * 3_600_000;
const FIM_MS = 18 * 3_600_000;
const DIA_MS = 86_400_000;
const MAX_HORAS = 20_000;
const MAX_DIAS_VARRIDOS = 3_700;
/** Teto da janela de feriados aceita pela API do DP. */
export const MAX_DIAS_JANELA = 1_100;

export interface Calendario {
  fonte: "dp" | "padrao";
  /** Dias sem expediente, "AAAA-MM-DD" no fuso de negócio. */
  feriados: ReadonlySet<string>;
}

export const CALENDARIO_PADRAO: Calendario = Object.freeze({
  fonte: "padrao",
  feriados: new Set<string>(),
});

// ── Relógio de parede em America/Sao_Paulo ─────────────────────────────────

const PARTES_FMT = new Intl.DateTimeFormat("en-US", {
  timeZone: BUSINESS_TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

/** Instante → (dia de parede como meia-noite UTC, ms desde 00:00 de parede). */
function paraParede(instante: Date): { diaUtc: number; msDoDia: number } {
  const partes = PARTES_FMT.formatToParts(instante);
  const n = (t: string) => Number(partes.find((p) => p.type === t)?.value ?? 0);
  const diaUtc = Date.UTC(n("year"), n("month") - 1, n("day"));
  const msDoDia = n("hour") * 3_600_000 + n("minute") * 60_000 + n("second") * 1000 +
    instante.getUTCMilliseconds();
  return { diaUtc, msDoDia };
}

/** Diferença parede − UTC no instante dado (SP: −3 h desde 2019). */
function deslocamentoMs(instante: Date): number {
  const { diaUtc, msDoDia } = paraParede(instante);
  return diaUtc + msDoDia - instante.getTime();
}

/** (dia de parede, ms do dia) → instante real. */
function deParede(diaUtc: number, msDoDia: number): Date {
  const comoUtc = diaUtc + msDoDia;
  // Duas passadas acertam o deslocamento mesmo perto de troca de horário.
  let instante = comoUtc - deslocamentoMs(new Date(comoUtc));
  instante = comoUtc - deslocamentoMs(new Date(instante));
  return new Date(instante);
}

function isoDoDia(diaUtc: number): string {
  return new Date(diaUtc).toISOString().slice(0, 10);
}

/** "AAAA-MM-DD" é dia útil: seg–sex e fora da lista de feriados. */
export function ehDiaUtil(dataIso: string, calendario: Calendario = CALENDARIO_PADRAO): boolean {
  const dia = new Date(`${dataIso}T00:00:00Z`).getUTCDay();
  return dia >= 1 && dia <= 5 && !calendario.feriados.has(dataIso);
}

/**
 * Prazo = início + `horas` úteis. Mesmo algoritmo de
 * `calendario_somar_horas_uteis` do DP V3.
 */
export function somarHorasUteis(
  inicio: Date,
  horas: number,
  calendario: Calendario = CALENDARIO_PADRAO,
): Date {
  if (!Number.isFinite(inicio.getTime())) throw new RangeError("início inválido");
  if (!Number.isFinite(horas) || horas < 0 || horas > MAX_HORAS) {
    throw new RangeError(`horas fora da faixa 0..${MAX_HORAS} (${horas})`);
  }
  if (horas === 0) return new Date(inicio.getTime());

  let { diaUtc, msDoDia } = paraParede(inicio);
  let resta = horas * 3_600_000;

  for (let varridos = 1; varridos <= MAX_DIAS_VARRIDOS; varridos++) {
    if (msDoDia < FIM_MS && ehDiaUtil(isoDoDia(diaUtc), calendario)) {
      if (msDoDia < INICIO_MS) msDoDia = INICIO_MS;
      const livre = FIM_MS - msDoDia;
      if (resta <= livre) return deParede(diaUtc, msDoDia + resta);
      resta -= livre;
    }
    diaUtc += DIA_MS;
    msDoDia = INICIO_MS;
  }
  throw new RangeError("prazo passa de 10 anos");
}

// ── Leitura assinada da lista de feriados do DP ────────────────────────────

export interface ConfigCalendarioDp {
  url: string;
  segredo: string;
  empresaId: string;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATA_ISO = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Configuração do DP a partir do ambiente. Devolve null (→ calendário padrão)
 * se faltar qualquer peça; segredo curto ou URL/empresa inválidas também
 * contam como "não configurado" (o DP recusaria a chamada).
 */
export function lerConfigDp(env: (nome: string) => string | undefined): ConfigCalendarioDp | null {
  const url = env("CALENDARIO_DP_URL")?.trim();
  const segredo = env("CALENDARIO_DP_SEGREDO")?.trim();
  const empresaId = env("CALENDARIO_DP_EMPRESA_ID")?.trim();
  if (!url || !segredo || !empresaId) return null;
  if (!url.startsWith("https://") || segredo.length < 32 || !UUID.test(empresaId)) return null;
  return { url, segredo, empresaId };
}

async function hmacHex(segredo: string, mensagem: string): Promise<string> {
  const chave = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(segredo),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const assinatura = await crypto.subtle.sign("HMAC", chave, new TextEncoder().encode(mensagem));
  return Array.from(new Uint8Array(assinatura)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Cabeçalhos exigidos pela calendario-api: x-timestamp e x-signature. */
export async function assinarPedidoDp(
  segredo: string,
  corpo: string,
  agoraMs: number,
): Promise<{ "x-timestamp": string; "x-signature": string }> {
  const ts = String(Math.floor(agoraMs / 1000));
  return { "x-timestamp": ts, "x-signature": `sha256=${await hmacHex(segredo, `${ts}.${corpo}`)}` };
}

/**
 * Calendário para a janela [de, ate]. Sem configuração → padrão. Com
 * configuração, qualquer falha do DP LANÇA: quem chama decide esperar a
 * próxima rodada em vez de agendar ignorando feriado.
 */
export async function carregarCalendario(
  config: ConfigCalendarioDp | null,
  de: string,
  ate: string,
  opcoes: { fetch?: typeof fetch; agoraMs?: number; timeoutMs?: number } = {},
): Promise<Calendario> {
  if (!config) return CALENDARIO_PADRAO;
  if (!DATA_ISO.test(de) || !DATA_ISO.test(ate)) throw new RangeError("janela inválida");

  const corpo = JSON.stringify({ acao: "feriados", empresa_id: config.empresaId, de, ate });
  const cabecalhos = await assinarPedidoDp(config.segredo, corpo, opcoes.agoraMs ?? Date.now());
  const resposta = await (opcoes.fetch ?? fetch)(config.url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...cabecalhos },
    body: corpo,
    signal: AbortSignal.timeout(opcoes.timeoutMs ?? 8_000),
  });
  if (!resposta.ok) throw new Error(`calendario_dp_http_${resposta.status}`);

  const dados = await resposta.json() as {
    expediente?: { inicio?: unknown; fim?: unknown; fuso?: unknown };
    feriados?: unknown;
  };
  // Contar igual ao DP: se o expediente do DP mudar, paramos em vez de errar.
  if (
    dados?.expediente?.inicio !== EXPEDIENTE.inicio ||
    dados?.expediente?.fim !== EXPEDIENTE.fim ||
    dados?.expediente?.fuso !== EXPEDIENTE.fuso
  ) {
    throw new Error("calendario_dp_expediente_diferente");
  }
  if (!Array.isArray(dados.feriados)) throw new Error("calendario_dp_resposta_invalida");
  const feriados = new Set<string>();
  for (const linha of dados.feriados) {
    const data = (linha as { data?: unknown })?.data;
    if (typeof data !== "string" || !DATA_ISO.test(data)) {
      throw new Error("calendario_dp_resposta_invalida");
    }
    feriados.add(data);
  }
  return { fonte: "dp", feriados };
}
