import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { agendarLote, calcularAgenda, janelaDoLote, paraPassos } from "./agendamento.ts";
import { CALENDARIO_PADRAO } from "../_shared/calendario-horas-uteis.ts";

// Matrícula de um orçamento Alta na segunda 07/12/2026 às 10h (America/Sao_Paulo).
const MATRICULA = "2026-12-07T13:00:00.000Z";

Deno.test("orçamento Alta: passos em +4, +24 e +48 h úteis (critério do RB-043)", () => {
  const agenda = calcularAgenda([
    { id: "a", inicio: MATRICULA, offsetHoras: 4 },
    { id: "b", inicio: MATRICULA, offsetHoras: 24 },
    { id: "c", inicio: MATRICULA, offsetHoras: 48 },
  ], CALENDARIO_PADRAO);
  assertEquals(agenda, [
    { id: "a", scheduled_at: "2026-12-07T17:00:00.000Z", scheduled_date: "2026-12-07" },
    { id: "b", scheduled_at: "2026-12-09T17:00:00.000Z", scheduled_date: "2026-12-09" },
    { id: "c", scheduled_at: "2026-12-11T21:00:00.000Z", scheduled_date: "2026-12-11" },
  ]);
});

Deno.test("data de negócio sai no fuso de São Paulo, não em UTC", () => {
  // Sexta 16h + 2 h = 18h em SP = 21h UTC; a data continua sendo sexta.
  const [item] = calcularAgenda([{ id: "x", inicio: "2026-12-11T19:00:00.000Z", offsetHoras: 2 }], CALENDARIO_PADRAO);
  assertEquals(item.scheduled_date, "2026-12-11");
});

Deno.test("paraPassos descarta linha sem início ou sem prazo em horas", () => {
  const passos = paraPassos([
    { id: "ok", cadence_step: { offset_hours: "24.00" }, prospect_cadence: { started_at: MATRICULA } },
    { id: "sem-offset", cadence_step: { offset_hours: null }, prospect_cadence: { started_at: MATRICULA } },
    { id: "sem-inicio", cadence_step: { offset_hours: 4 }, prospect_cadence: { started_at: null } },
    { id: "sem-join", cadence_step: null, prospect_cadence: null },
  ]);
  assertEquals(passos, [{ id: "ok", inicio: MATRICULA, offsetHoras: 24 }]);
});

Deno.test("janelaDoLote começa no dia da matrícula mais antiga", () => {
  assertEquals(janelaDoLote([]), null);
  const janela = janelaDoLote([
    { id: "a", inicio: "2026-12-07T13:00:00.000Z", offsetHoras: 4 },
    { id: "b", inicio: "2026-12-02T02:00:00.000Z", offsetHoras: 4 }, // 01/12 23h em SP
  ]);
  assertEquals(janela?.de, "2026-12-01");
  assertEquals(janela?.ate, "2028-01-05");
});

Deno.test("agendarLote sem segredo do DP usa o expediente padrão", async () => {
  const { agenda, fonte } = await agendarLote([{ id: "a", inicio: MATRICULA, offsetHoras: 4 }], null);
  assertEquals(fonte, "padrao");
  assertEquals(agenda[0].scheduled_at, "2026-12-07T17:00:00.000Z");
});
