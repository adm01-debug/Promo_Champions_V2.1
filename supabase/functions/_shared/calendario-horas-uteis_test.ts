import { assertEquals, assertRejects, assertThrows } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  assinarPedidoDp,
  CALENDARIO_PADRAO,
  type Calendario,
  carregarCalendario,
  ehDiaUtil,
  lerConfigDp,
  somarHorasUteis,
} from "./calendario-horas-uteis.ts";

// Horários em America/Sao_Paulo (UTC−3). 07/12/2026 = segunda; 11/12 = sexta.
const sp = (iso: string) => new Date(`${iso}-03:00`);
const somar = (iso: string, horas: number, cal: Calendario = CALENDARIO_PADRAO) =>
  somarHorasUteis(sp(iso), horas, cal).toISOString();

Deno.test("régua 4/24/48 h úteis de um orçamento Alta enviado segunda 10h (critério do RB-043)", () => {
  assertEquals(somar("2026-12-07T10:00:00", 4), sp("2026-12-07T14:00:00").toISOString());
  // 8 h na segunda + 10 h na terça + 6 h na quarta.
  assertEquals(somar("2026-12-07T10:00:00", 24), sp("2026-12-09T14:00:00").toISOString());
  // 8 + 10 + 10 + 10 + 10 = 48 → fim do expediente de sexta.
  assertEquals(somar("2026-12-07T10:00:00", 48), sp("2026-12-11T18:00:00").toISOString());
});

Deno.test("sexta 17h + 4 h úteis cai segunda 11h (fim de semana não conta)", () => {
  assertEquals(somar("2026-12-11T17:00:00", 4), sp("2026-12-14T11:00:00").toISOString());
});

Deno.test("prazo que termina no fim do expediente fica no fim do expediente (igual ao DP)", () => {
  assertEquals(somar("2026-12-11T16:00:00", 2), sp("2026-12-11T18:00:00").toISOString());
});

Deno.test("início fora do expediente começa na abertura do próximo dia útil", () => {
  assertEquals(somar("2026-12-07T06:30:00", 1), sp("2026-12-07T09:00:00").toISOString());
  assertEquals(somar("2026-12-07T19:00:00", 1), sp("2026-12-08T09:00:00").toISOString());
  assertEquals(somar("2026-12-12T10:00:00", 1), sp("2026-12-14T09:00:00").toISOString());
});

Deno.test("minutos e frações de hora são preservados", () => {
  assertEquals(somar("2026-12-07T10:15:30", 1.5), sp("2026-12-07T11:45:30").toISOString());
});

Deno.test("feriado vindo do DP é pulado; o calendário padrão não inventa feriado", () => {
  const comNatal: Calendario = { fonte: "dp", feriados: new Set(["2026-12-25"]) };
  // Quinta 24/12 17h + 4 h: sem feriado → sexta 11h; com Natal → segunda 28/12 11h.
  assertEquals(somar("2026-12-24T17:00:00", 4), sp("2026-12-25T11:00:00").toISOString());
  assertEquals(somar("2026-12-24T17:00:00", 4, comNatal), sp("2026-12-28T11:00:00").toISOString());
  assertEquals(ehDiaUtil("2026-12-25"), true);
  assertEquals(ehDiaUtil("2026-12-25", comNatal), false);
  assertEquals(ehDiaUtil("2026-12-12"), false);
});

Deno.test("zero hora devolve o próprio início; faixa inválida lança", () => {
  assertEquals(somar("2026-12-12T10:00:00", 0), sp("2026-12-12T10:00:00").toISOString());
  assertThrows(() => somarHorasUteis(sp("2026-12-07T10:00:00"), -1), RangeError);
  assertThrows(() => somarHorasUteis(sp("2026-12-07T10:00:00"), Number.NaN), RangeError);
  assertThrows(() => somarHorasUteis(sp("2026-12-07T10:00:00"), 20_001), RangeError);
  assertThrows(() => somarHorasUteis(new Date("x"), 1), RangeError);
});

const SEGREDO = "s".repeat(40);
const EMPRESA = "6f1c2a7e-1d2b-4c3d-9e8f-0a1b2c3d4e5f";
const envDe = (vals: Record<string, string>) => (k: string) => vals[k];

Deno.test("lerConfigDp: só liga com URL https, segredo ≥ 32 e empresa uuid", () => {
  const ok = { CALENDARIO_DP_URL: "https://dp.exemplo/functions/v1/calendario-api", CALENDARIO_DP_SEGREDO: SEGREDO, CALENDARIO_DP_EMPRESA_ID: EMPRESA };
  assertEquals(lerConfigDp(envDe(ok))?.empresaId, EMPRESA);
  assertEquals(lerConfigDp(envDe({})), null);
  assertEquals(lerConfigDp(envDe({ ...ok, CALENDARIO_DP_SEGREDO: "curto" })), null);
  assertEquals(lerConfigDp(envDe({ ...ok, CALENDARIO_DP_URL: "http://dp.exemplo" })), null);
  assertEquals(lerConfigDp(envDe({ ...ok, CALENDARIO_DP_EMPRESA_ID: "nao-uuid" })), null);
});

Deno.test("carregarCalendario sem configuração usa o padrão e não chama rede", async () => {
  let chamou = false;
  const cal = await carregarCalendario(null, "2026-12-01", "2027-01-31", {
    fetch: (() => { chamou = true; return Promise.reject(new Error("não devia chamar")); }) as typeof fetch,
  });
  assertEquals(cal.fonte, "padrao");
  assertEquals(cal.feriados.size, 0);
  assertEquals(chamou, false);
});

const CONFIG = { url: "https://dp.exemplo/functions/v1/calendario-api", segredo: SEGREDO, empresaId: EMPRESA };
const respostaDp = (corpo: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } }));
const EXPEDIENTE_DP = { inicio: "08:00", fim: "18:00", dias: "seg-sex", fuso: "America/Sao_Paulo" };

Deno.test("carregarCalendario assina o pedido como a calendario-api do DP confere", async () => {
  const agoraMs = Date.parse("2026-12-07T13:00:00Z");
  let recebido: { headers: Headers; corpo: string } | null = null;
  const cal = await carregarCalendario(CONFIG, "2026-12-01", "2027-01-31", {
    agoraMs,
    fetch: ((_url: string, init: RequestInit) => {
      recebido = { headers: new Headers(init.headers), corpo: String(init.body) };
      return respostaDp({ acao: "feriados", expediente: EXPEDIENTE_DP, feriados: [{ data: "2026-12-25", descricao: "Natal" }] });
    }) as unknown as typeof fetch,
  });
  assertEquals(cal.fonte, "dp");
  assertEquals([...cal.feriados], ["2026-12-25"]);
  const r = recebido as unknown as { headers: Headers; corpo: string };
  assertEquals(JSON.parse(r.corpo), { acao: "feriados", empresa_id: EMPRESA, de: "2026-12-01", ate: "2027-01-31" });
  const esperado = await assinarPedidoDp(SEGREDO, r.corpo, agoraMs);
  assertEquals(r.headers.get("x-timestamp"), String(agoraMs / 1000));
  assertEquals(r.headers.get("x-signature"), esperado["x-signature"]);
});

Deno.test("carregarCalendario com DP configurado lança em vez de agendar sem feriado", async () => {
  const comResposta = (p: Promise<Response>) => ({ fetch: (() => p) as unknown as typeof fetch });
  await assertRejects(() => carregarCalendario(CONFIG, "2026-12-01", "2027-01-31", comResposta(respostaDp({ error: "x" }, 503))), Error, "calendario_dp_http_503");
  await assertRejects(
    () => carregarCalendario(CONFIG, "2026-12-01", "2027-01-31", comResposta(respostaDp({ expediente: { ...EXPEDIENTE_DP, fim: "17:00" }, feriados: [] }))),
    Error,
    "calendario_dp_expediente_diferente",
  );
  await assertRejects(
    () => carregarCalendario(CONFIG, "2026-12-01", "2027-01-31", comResposta(respostaDp({ expediente: EXPEDIENTE_DP, feriados: [{ data: "25/12/2026" }] }))),
    Error,
    "calendario_dp_resposta_invalida",
  );
});
