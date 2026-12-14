import { assertEquals } from "jsr:@std/assert@1";
import {
  dentroDaJanelaSilenciosa,
  explicarBloqueio,
  horaLocalEmSaoPaulo,
  inicioDoDiaLocal,
  lerRegras,
  minutosDoDia,
  minutosParaProximaTentativa,
  motivoParaNaoEnviar,
  REGRAS_PADRAO,
} from "./frequencia.ts";

Deno.test("janela silenciosa que cruza a meia-noite (20:00-08:00)", () => {
  assertEquals(dentroDaJanelaSilenciosa("21:30", "20:00", "08:00"), true);
  assertEquals(dentroDaJanelaSilenciosa("03:00", "20:00", "08:00"), true);
  assertEquals(dentroDaJanelaSilenciosa("07:59", "20:00", "08:00"), true);
  assertEquals(dentroDaJanelaSilenciosa("08:00", "20:00", "08:00"), false);
  assertEquals(dentroDaJanelaSilenciosa("12:00", "20:00", "08:00"), false);
});

Deno.test("janela silenciosa dentro do mesmo dia (12:00-13:00)", () => {
  assertEquals(dentroDaJanelaSilenciosa("12:30", "12:00", "13:00"), true);
  assertEquals(dentroDaJanelaSilenciosa("13:00", "12:00", "13:00"), false);
  assertEquals(dentroDaJanelaSilenciosa("11:59", "12:00", "13:00"), false);
});

Deno.test("janela degenerada ou inválida não bloqueia", () => {
  assertEquals(dentroDaJanelaSilenciosa("10:00", "10:00", "10:00"), false);
  assertEquals(dentroDaJanelaSilenciosa("10:00", "xx", "13:00"), false);
});

Deno.test("lerRegras respeita o que o vendedor salvou e cai no padrão no resto", () => {
  const regras = lerRegras({
    quiet_hours: { start: "22:00", end: "06:30" },
    max_messages_per_day: 10,
  });
  assertEquals(regras.quiet_hours_start, "22:00");
  assertEquals(regras.quiet_hours_end, "06:30");
  assertEquals(regras.max_messages_per_day, 10);
  assertEquals(regras.min_interval_minutes, REGRAS_PADRAO.min_interval_minutes);
});

Deno.test("lerRegras sobrevive a jsonb nulo, vazio ou corrompido", () => {
  assertEquals(lerRegras(null), REGRAS_PADRAO);
  assertEquals(lerRegras({}), REGRAS_PADRAO);
  assertEquals(lerRegras([]), REGRAS_PADRAO);
  assertEquals(lerRegras({ quiet_hours: { start: 9 as unknown as string } }), REGRAS_PADRAO);
  assertEquals(lerRegras({ max_messages_per_day: -3 }), REGRAS_PADRAO);
});

Deno.test("teto diário bloqueia e zera teto significa sem limite", () => {
  const base = { horaLocal: "14:00", minutosDesdeUltimoEnvio: null };
  assertEquals(
    motivoParaNaoEnviar({ ...base, regras: REGRAS_PADRAO, mensagensHoje: 3 }),
    "limite_do_dia",
  );
  assertEquals(
    motivoParaNaoEnviar({ ...base, regras: REGRAS_PADRAO, mensagensHoje: 2 }),
    null,
  );
  assertEquals(
    motivoParaNaoEnviar({
      ...base,
      regras: { ...REGRAS_PADRAO, max_messages_per_day: 0 },
      mensagensHoje: 999,
    }),
    null,
  );
});

Deno.test("intervalo mínimo bloqueia envio ao mesmo contato", () => {
  const base = { regras: REGRAS_PADRAO, horaLocal: "14:00", mensagensHoje: 0 };
  assertEquals(motivoParaNaoEnviar({ ...base, minutosDesdeUltimoEnvio: 30 }), "intervalo_minimo");
  assertEquals(motivoParaNaoEnviar({ ...base, minutosDesdeUltimoEnvio: 240 }), null);
  assertEquals(motivoParaNaoEnviar({ ...base, minutosDesdeUltimoEnvio: null }), null);
});

Deno.test("janela silenciosa bloqueia mesmo com teto e intervalo livres", () => {
  assertEquals(
    motivoParaNaoEnviar({
      regras: REGRAS_PADRAO,
      horaLocal: "22:15",
      mensagensHoje: 0,
      minutosDesdeUltimoEnvio: null,
    }),
    "quiet_hours",
  );
});

Deno.test("hora local é UTC-3 e vira o dia corretamente", () => {
  assertEquals(horaLocalEmSaoPaulo(new Date("2026-03-10T01:30:00Z")), "22:30");
  assertEquals(horaLocalEmSaoPaulo(new Date("2026-03-10T03:00:00Z")), "00:00");
  assertEquals(horaLocalEmSaoPaulo(new Date("2026-03-10T12:00:00Z")), "09:00");
});

Deno.test("início do dia local coincide com 03:00 UTC", () => {
  const inicio = inicioDoDiaLocal(new Date("2026-03-10T12:00:00Z"));
  assertEquals(inicio.toISOString(), "2026-03-10T03:00:00.000Z");
  const madrugada = inicioDoDiaLocal(new Date("2026-03-10T01:30:00Z"));
  assertEquals(madrugada.toISOString(), "2026-03-09T03:00:00.000Z");
});

Deno.test("minutosDoDia valida o formato", () => {
  assertEquals(minutosDoDia("00:00"), 0);
  assertEquals(minutosDoDia("23:59"), 1439);
  assertEquals(minutosDoDia("24:00"), null);
  assertEquals(minutosDoDia("7:00"), null);
});

Deno.test("explicarBloqueio descreve o motivo com os valores do vendedor", () => {
  assertEquals(explicarBloqueio("quiet_hours", REGRAS_PADRAO).includes("20:00-08:00"), true);
  assertEquals(explicarBloqueio("limite_do_dia", REGRAS_PADRAO).includes("3 mensagens"), true);
  assertEquals(explicarBloqueio("intervalo_minimo", REGRAS_PADRAO).includes("240 min"), true);
});

Deno.test("D059: bloqueio temporal devolve a tarefa para a hora permitida", () => {
  const regras = REGRAS_PADRAO; // silencio 20:00-08:00, teto 3, intervalo 240

  // Dentro da janela silenciosa: espera ate o fim dela (07:59 -> 08:00, ou seja 1 min + 1).
  assertEquals(
    minutosParaProximaTentativa("quiet_hours", {
      regras,
      horaLocal: "07:59",
      minutosDesdeUltimoEnvio: null,
    }),
    2,
  );
  // 22:30 -> 08:00 do dia seguinte = 570 min (+1 de folga).
  assertEquals(
    minutosParaProximaTentativa("quiet_hours", {
      regras,
      horaLocal: "22:30",
      minutosDesdeUltimoEnvio: null,
    }),
    571,
  );
  // Teto do dia estourado as 12:00: espera a virada local (720 min + 5).
  assertEquals(
    minutosParaProximaTentativa("limite_do_dia", {
      regras,
      horaLocal: "12:00",
      minutosDesdeUltimoEnvio: null,
    }),
    725,
  );
  // Intervalo minimo de 240 min, ultimo envio ha 30 min: faltam 210.
  assertEquals(
    minutosParaProximaTentativa("intervalo_minimo", {
      regras,
      horaLocal: "10:00",
      minutosDesdeUltimoEnvio: 30,
    }),
    210,
  );
  // Nunca enviado a este contato: o intervalo inteiro.
  assertEquals(
    minutosParaProximaTentativa("intervalo_minimo", {
      regras,
      horaLocal: "10:00",
      minutosDesdeUltimoEnvio: null,
    }),
    240,
  );
});
