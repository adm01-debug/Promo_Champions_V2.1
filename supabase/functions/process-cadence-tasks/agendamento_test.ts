import { assertEquals } from "jsr:@std/assert@1";
import { CALENDARIO_PADRAO } from "../_shared/calendario-horas-uteis.ts";
import { andarDias, calcularAgenda, type PassoSemAgenda, paraPassos, recuarDias } from "./agendamento.ts";

const ENVIO = "2026-12-07T11:00:00-03:00"; // segunda-feira

function passo(over: Partial<PassoSemAgenda> = {}): PassoSemAgenda {
  return {
    id: "p1",
    lote: "lote-1",
    inicio: ENVIO,
    validade: null,
    hora: "09:00",
    diasDaSemana: [1, 2, 3, 4, 5],
    ancora: "depois_do_envio",
    offsetHoras: null,
    offsetDias: 1,
    ordem: 1,
    ...over,
  };
}

Deno.test("dias úteis pulam sábado e domingo", () => {
  // segunda 07/12 + 5 dias úteis = segunda 14/12
  assertEquals(andarDias("2026-12-07", 5, CALENDARIO_PADRAO), "2026-12-14");
  assertEquals(recuarDias("2026-12-14", 5, CALENDARIO_PADRAO), "2026-12-07");
});

Deno.test("feriado do calendário não é dia de toque", () => {
  const feriado = { fonte: "dp" as const, feriados: new Set(["2026-12-08"]) };
  assertEquals(andarDias("2026-12-07", 1, feriado), "2026-12-09");
});

Deno.test("passo em dias sai na hora da janela da cadência, não em 10:00", () => {
  const agenda = calcularAgenda([passo({ hora: "08:30" })], CALENDARIO_PADRAO);
  assertEquals(agenda.length, 1);
  assertEquals(agenda[0].scheduled_date, "2026-12-08");
  assertEquals(agenda[0].scheduled_at, "2026-12-08T11:30:00.000Z"); // 08:30 em São Paulo
});

Deno.test("passo antes do vencimento conta de trás a partir do último dia útil da validade", () => {
  // validade domingo 20/12 -> fecho sexta 18/12; 2 dias úteis antes = quarta 16/12
  const agenda = calcularAgenda(
    [
      passo({ id: "fecho", ancora: "antes_do_vencimento", offsetDias: 0, ordem: 2, validade: "2026-12-20" }),
      passo({ id: "aviso", ancora: "antes_do_vencimento", offsetDias: 2, ordem: 1, validade: "2026-12-20" }),
    ],
    CALENDARIO_PADRAO,
  );
  const porId = new Map(agenda.map((a) => [a.id, a.scheduled_date]));
  assertEquals(porId.get("fecho"), "2026-12-18");
  assertEquals(porId.get("aviso"), "2026-12-16");
});


Deno.test("um toque por dia útil dentro da mesma inscrição", () => {
  const agenda = calcularAgenda(
    [passo({ id: "a", offsetDias: 1, ordem: 1 }), passo({ id: "b", offsetDias: 1, ordem: 2 })],
    CALENDARIO_PADRAO,
  );
  assertEquals(agenda.map((a) => a.scheduled_date), ["2026-12-08", "2026-12-09"]);
});

Deno.test("passo que não cabe antes do fecho fica de fora", () => {
  // validade quarta 09/12: o toque de 5 dias úteis não cabe
  const agenda = calcularAgenda(
    [passo({ validade: "2026-12-09", offsetDias: 5, ordem: 1 })],
    CALENDARIO_PADRAO,
  );
  assertEquals(agenda.length, 0);
});

Deno.test("horas úteis têm precedência sobre dias", () => {
  const agenda = calcularAgenda([passo({ offsetHoras: 4, offsetDias: 9 })], CALENDARIO_PADRAO);
  assertEquals(agenda.length, 1);
  // 11:00 + 4 h úteis = 15:00 de segunda
  assertEquals(agenda[0].scheduled_at, "2026-12-07T18:00:00.000Z");
});

Deno.test("linha sem início ou sem passo fica fora da agenda", () => {
  const passos = paraPassos([
    {
      id: "sem-inicio",
      cadence_step: { offset_hours: 4, day_number: 1, ancora: null, dias_uteis: null, horas_uteis: null, step_order: 1 },
      prospect_cadence: { id: "l", started_at: null, quote: null, cadence: null },
    },
    {
      id: "ok",
      cadence_step: { offset_hours: null, day_number: 3, ancora: "depois_do_envio", dias_uteis: 2, horas_uteis: null, step_order: 2 },
      prospect_cadence: {
        id: "l",
        started_at: ENVIO,
        quote: { valid_until: "2026-12-30" },
        cadence: { allowed_start: "08:15:00", allowed_weekdays: [1, 2, 3, 4, 5] },
      },
    },
  ]);
  assertEquals(passos.length, 1);
  assertEquals(passos[0].hora, "08:15");
  assertEquals(passos[0].offsetDias, 2);
  assertEquals(passos[0].offsetHoras, null);
});

Deno.test("cadência só de terça e quinta respeita os dias da semana", () => {
  // segunda 07/12 + 1 dia permitido (ter/qui) = terça 08/12
  const agenda = calcularAgenda([passo({ diasDaSemana: [2, 4] })], CALENDARIO_PADRAO);
  assertEquals(agenda[0]?.scheduled_date, "2026-12-08");
});
