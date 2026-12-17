/**
 * Feriados nacionais brasileiros de um ano, no mesmo vocabulário que a migration
 * `20261230140000_prazo_dias_uteis_e_pontualidade.sql` usou para semear
 * `calendario_feriado` (2025–2027).
 *
 * Existe porque o calendário semeado acaba em 2027 e `eh_dia_util`,
 * `dias_uteis_somar/subtrair/entre` e `prazo_politica_avaliar` dependem dele: ano sem
 * feriado cadastrado conta feriado como dia útil e encurta todo prazo.
 *
 * Módulo puro, sem acesso a banco — a gravação é da camada de dados
 * (`src/hooks/calendario/useCalendarioFeriados.ts`).
 */

/** Feriado nacional de uma data, pronto para virar linha de `calendario_feriado`. */
export interface FeriadoNacional {
  /** Data em ISO `AAAA-MM-DD` (fuso-neutro: a coluna é `date`). */
  data: string;
  nome: string;
}

/** Datas fixas, com o nome exatamente como está no seed da migration. */
const FIXOS: ReadonlyArray<{ mes: number; dia: number; nome: string }> = [
  { mes: 1, dia: 1, nome: 'Confraternização Universal' },
  { mes: 4, dia: 21, nome: 'Tiradentes' },
  { mes: 5, dia: 1, nome: 'Dia do Trabalho' },
  { mes: 9, dia: 7, nome: 'Independência' },
  { mes: 10, dia: 12, nome: 'Nossa Senhora Aparecida' },
  { mes: 11, dia: 2, nome: 'Finados' },
  { mes: 11, dia: 15, nome: 'Proclamação da República' },
  { mes: 11, dia: 20, nome: 'Consciência Negra' },
  { mes: 12, dia: 25, nome: 'Natal' },
];

/** Deslocamento em dias a partir do domingo de Páscoa, com o nome do seed. */
const MOVEIS: ReadonlyArray<{ offset: number; nome: string }> = [
  { offset: -48, nome: 'Carnaval (segunda)' },
  { offset: -47, nome: 'Carnaval (terça)' },
  { offset: -2, nome: 'Sexta-feira Santa' },
  { offset: 60, nome: 'Corpus Christi' },
];

function paraISO(ano: number, mes: number, dia: number): string {
  const mm = String(mes).padStart(2, '0');
  const dd = String(dia).padStart(2, '0');
  return `${ano}-${mm}-${dd}`;
}

/**
 * Domingo de Páscoa do ano (algoritmo de Meeus/Butcher, calendário gregoriano).
 * Confere com o seed: 2025-04-20, 2026-04-05, 2027-03-28.
 */
export function domingoDePascoa(ano: number): string {
  const a = ano % 19;
  const b = Math.floor(ano / 100);
  const c = ano % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return paraISO(ano, mes, dia);
}

/** Soma dias a uma data ISO sem depender do fuso local (UTC puro). */
function somarDiasISO(iso: string, dias: number): string {
  const base = new Date(`${iso}T00:00:00Z`);
  base.setUTCDate(base.getUTCDate() + dias);
  return base.toISOString().slice(0, 10);
}

/**
 * Feriados nacionais do ano, ordenados por data: as 9 datas fixas mais as 4
 * móveis derivadas da Páscoa. Carnaval e Corpus Christi entram porque a empresa
 * não opera nesses dias — o gestor apaga na tela o que não se aplicar.
 */
export function feriadosNacionaisDoAno(ano: number): FeriadoNacional[] {
  if (!Number.isInteger(ano) || ano < 1900 || ano > 2200) {
    throw new RangeError(`ano fora da faixa suportada: ${ano}`);
  }
  const pascoa = domingoDePascoa(ano);
  const lista: FeriadoNacional[] = [
    ...FIXOS.map(f => ({ data: paraISO(ano, f.mes, f.dia), nome: f.nome })),
    ...MOVEIS.map(m => ({ data: somarDiasISO(pascoa, m.offset), nome: m.nome })),
  ];
  return lista.sort((x, y) => x.data.localeCompare(y.data));
}
