/**
 * Regras do cadastro de escuderias (public.race_teams / race_team_members).
 * Lógica pura, sem React nem Supabase.
 *
 * O banco só garante UNIQUE(season_id, name) nas equipes e UNIQUE(team_id, car_id)
 * nos membros. O índice idx_race_team_members_car_per_season é (car_id, team_id) e
 * NÃO impede um carro de estar em duas equipes da mesma temporada: essa regra é
 * aplicada aqui, ao oferecer só carros que ainda não estão em nenhuma equipe.
 */

export const NOME_MAX = 40;
export const EMOJI_MAX = 8;

export interface EscuderiaValores {
  name: string;
  emoji: string;
  color_primary: string;
  color_secondary: string;
}

export type CampoEscuderia = 'name' | 'emoji' | 'color_primary' | 'color_secondary';
export type ErrosEscuderia = Partial<Record<CampoEscuderia, string>>;

export type ResultadoValidacao =
  { ok: true; payload: EscuderiaValores } | { ok: false; erros: ErrosEscuderia };

const HEX = /^#[0-9a-fA-F]{6}$/;

export function escuderiaVazia(): EscuderiaValores {
  return { name: '', emoji: '🏎️', color_primary: '#dc2626', color_secondary: '#fbbf24' };
}

export function validarEscuderia(
  valores: EscuderiaValores,
  existentes: readonly { id: string; name: string }[],
  editandoId: string | null
): ResultadoValidacao {
  const erros: ErrosEscuderia = {};

  const name = valores.name.trim();
  if (!name) {
    erros.name = 'Informe o nome da escuderia';
  } else if (name.length > NOME_MAX) {
    erros.name = `Use no máximo ${NOME_MAX} caracteres`;
  } else if (
    existentes.some(
      t => t.id !== editandoId && t.name.trim().toLowerCase() === name.toLowerCase()
    )
  ) {
    erros.name = 'Já existe uma escuderia com esse nome nesta temporada';
  }

  const emoji = valores.emoji.trim();
  if (Array.from(emoji).length > EMOJI_MAX) {
    erros.emoji = `Use no máximo ${EMOJI_MAX} caracteres`;
  }

  if (!HEX.test(valores.color_primary)) erros.color_primary = 'Cor inválida';
  if (!HEX.test(valores.color_secondary)) erros.color_secondary = 'Cor inválida';

  if (Object.keys(erros).length > 0) return { ok: false, erros };

  return {
    ok: true,
    payload: {
      name,
      emoji,
      color_primary: valores.color_primary,
      color_secondary: valores.color_secondary,
    },
  };
}

/** Carros que ainda não estão em nenhuma escuderia da temporada. */
export function carrosDisponiveis<T extends { id: string }>(
  carros: readonly T[],
  equipes: readonly { member_car_ids: readonly string[] }[]
): T[] {
  const ocupados = new Set(equipes.flatMap(e => e.member_car_ids));
  return carros.filter(c => !ocupados.has(c.id));
}

/** Traduz o erro do Postgres/PostgREST para o que o administrador precisa ler. */
export function mensagemDeErroDaEscuderia(err: unknown): string {
  const e = (err ?? {}) as { code?: string; message?: string };
  if (e.code === '23505') return 'Já existe um registro igual (nome ou carro repetido).';
  if (e.code === '42501') return 'Somente administradores podem gerenciar escuderias.';
  return e.message || 'Erro inesperado.';
}
