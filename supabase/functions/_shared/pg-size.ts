/**
 * Converte a saída de `pg_size_pretty()` de volta para bytes.
 *
 * Por que existe: a view `public.v_platform_wal_health` tem uma coluna chamada
 * `max_slot_lag_bytes` que NÃO devolve bytes — ela é
 * `pg_size_pretty(...)`, ou seja, texto como `'64 MB'` (confirmado na
 * migration 20260711134320:129 e nos tipos gerados:
 * `max_slot_lag_bytes: string | null`). Quem fazia `Number(...)` nela recebia
 * `NaN`, e `NaN > limite` é sempre `false` — o alerta nunca disparava.
 *
 * Formato do `pg_size_pretty`: número (com casas decimais e ponto), espaço,
 * unidade. Unidades: `bytes`, `kB`, `MB`, `GB`, `TB`, `PB` (potências de 1024).
 */

const FATOR: Record<string, number> = {
  bytes: 1,
  byte: 1,
  b: 1,
  kb: 1024,
  mb: 1024 ** 2,
  gb: 1024 ** 3,
  tb: 1024 ** 4,
  pb: 1024 ** 5,
};

/**
 * @returns bytes, ou `null` quando a entrada não é um tamanho reconhecível.
 *          `null` em vez de 0 de propósito: 0 significaria "está tudo bem" e
 *          esconderia um problema de parsing atrás de um alerta que não sobe.
 */
export function parsePgSizePretty(valor: unknown): number | null {
  if (typeof valor === "number" && Number.isFinite(valor)) return valor;
  if (typeof valor !== "string") return null;

  const m = /^\s*(-?\d+(?:\.\d+)?)\s*([A-Za-z]+)\s*$/.exec(valor);
  if (!m) return null;

  const fator = FATOR[m[2].toLowerCase()];
  if (fator === undefined) return null;

  const n = Number(m[1]);
  if (!Number.isFinite(n)) return null;

  return Math.round(n * fator);
}
