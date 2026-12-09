/**
 * Regra de sequência (streak) do check-in diário da Race Arena.
 *
 * O servidor é a autoridade (register_race_daily_checkin, migration
 * 20261216051503): streak de hoje = streak de ontem + 1, e o XP sai dos marcos
 * abaixo. Este módulo espelha a regra para a tela mostrar a sequência atual,
 * o calendário e quanto falta para o próximo marco — MARCOS_DO_CHECKIN precisa
 * ficar igual ao CASE da função SQL.
 */
export interface MarcoDoCheckin {
  dias: number;
  xp: number;
}

export const MARCOS_DO_CHECKIN: readonly MarcoDoCheckin[] = [
  { dias: 3, xp: 10 },
  { dias: 7, xp: 30 },
  { dias: 14, xp: 75 },
  { dias: 30, xp: 200 },
];

/** Datas no formato YYYY-MM-DD (dia civil de São Paulo, o mesmo do banco). */
const DIA_EM_MS = 24 * 60 * 60 * 1000;

function paraDia(iso: string): number {
  const [a = NaN, m = NaN, d = NaN] = iso.split('-').map(Number);
  return Date.UTC(a, m - 1, d);
}

export function somarDias(iso: string, n: number): string {
  return new Date(paraDia(iso) + n * DIA_EM_MS).toISOString().slice(0, 10);
}

export interface SituacaoDaSequencia {
  /** Dias seguidos até hoje (ou até ontem, se hoje ainda não teve check-in). */
  streak: number;
  hojeFeito: boolean;
  /** true se a sequência segue viva (check-in hoje ou ontem). */
  viva: boolean;
}

/**
 * Conta dias consecutivos terminando em hoje; se hoje ainda não tem check-in,
 * a sequência segue viva até o fim do dia contando de ontem para trás.
 */
export function calcularSequencia(datas: string[], hoje: string): SituacaoDaSequencia {
  const dias = new Set(datas);
  const hojeFeito = dias.has(hoje);
  let cursor = hojeFeito ? hoje : somarDias(hoje, -1);
  let streak = 0;
  while (dias.has(cursor)) {
    streak += 1;
    cursor = somarDias(cursor, -1);
  }
  return { streak, hojeFeito, viva: streak > 0 };
}

/** XP concedido quando o check-in de hoje fecha exatamente este nº de dias. */
export function recompensaDoMarco(streak: number): number {
  return MARCOS_DO_CHECKIN.find(m => m.dias === streak)?.xp ?? 0;
}

export interface ProximoMarco extends MarcoDoCheckin {
  faltam: number;
}

/** Próximo marco ainda não alcançado; null depois do último. */
export function proximoMarco(streak: number): ProximoMarco | null {
  const m = MARCOS_DO_CHECKIN.find(x => x.dias > streak);
  return m ? { ...m, faltam: m.dias - streak } : null;
}

/** Últimos `n` dias (do mais antigo ao de hoje) marcando em quais houve check-in. */
export function ultimosDias(
  datas: string[],
  hoje: string,
  n = 14
): Array<{ data: string; feito: boolean }> {
  const dias = new Set(datas);
  return Array.from({ length: n }, (_, i) => {
    const data = somarDias(hoje, i - (n - 1));
    return { data, feito: dias.has(data) };
  });
}
