import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { parsePgSizePretty } from "./pg-size.ts";

// A coluna `v_platform_wal_health.max_slot_lag_bytes` tem "bytes" no nome mas
// devolve `pg_size_pretty(...)`, isto é, texto. `Number('64 MB')` é NaN e
// `NaN > limite` é sempre false — era por isso que o alerta de replication slot
// lag nunca subia. Estes testes travam a conversão.

Deno.test("parsePgSizePretty: unidades do pg_size_pretty (potências de 1024)", () => {
  assertEquals(parsePgSizePretty("0 bytes"), 0);
  assertEquals(parsePgSizePretty("512 bytes"), 512);
  assertEquals(parsePgSizePretty("1 kB"), 1024);
  assertEquals(parsePgSizePretty("64 MB"), 64 * 1024 ** 2);
  assertEquals(parsePgSizePretty("1 GB"), 1024 ** 3);
  assertEquals(parsePgSizePretty("2 TB"), 2 * 1024 ** 4);
  assertEquals(parsePgSizePretty("1 PB"), 1024 ** 5);
});

Deno.test("parsePgSizePretty: casas decimais, que o pg_size_pretty emite", () => {
  // Ex. real: lag de 1,5 GiB sai como "1.5 GB".
  assertEquals(parsePgSizePretty("1.5 GB"), Math.round(1.5 * 1024 ** 3));
  assertEquals(parsePgSizePretty("499.9 MB"), Math.round(499.9 * 1024 ** 2));
});

Deno.test("parsePgSizePretty: tolera espaço extra e caixa diferente", () => {
  assertEquals(parsePgSizePretty("  64 mb  "), 64 * 1024 ** 2);
  assertEquals(parsePgSizePretty("64MB"), 64 * 1024 ** 2);
  assertEquals(parsePgSizePretty("1 Kb"), 1024);
});

Deno.test("parsePgSizePretty: número puro passa direto", () => {
  // Se um dia a view passar a devolver bytes de verdade, nada quebra.
  assertEquals(parsePgSizePretty(4096), 4096);
  assertEquals(parsePgSizePretty(0), 0);
});

Deno.test("parsePgSizePretty: entrada inválida devolve null, nunca 0", () => {
  // 0 significaria "está tudo bem" e esconderia a falha de parsing atrás de um
  // alerta que não sobe. O chamador precisa distinguir os dois casos.
  for (const v of [null, undefined, "", "   ", "muito grande", "64 XB", "MB", {}, [], NaN, Infinity]) {
    assertEquals(parsePgSizePretty(v), null, `esperado null para ${JSON.stringify(v)}`);
  }
});

Deno.test("parsePgSizePretty: valor negativo é preservado, não zerado", () => {
  // pg_wal_lsn_diff pode dar negativo em cenário de failover; esconder isso
  // viraria "lag zero".
  assertEquals(parsePgSizePretty("-1 kB"), -1024);
});
