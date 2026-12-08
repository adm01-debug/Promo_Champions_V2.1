/**
 * Regras do cadastro de liga (public.leagues). Lógica pura, sem React nem Supabase.
 *
 * Os limites espelham o banco: a rotina semanal de promoção
 * (20260512143013_d0ee44c6-25d4-42a1-8f86-4492bda7491c.sql:65-84) acha a próxima
 * liga por `tier + 1` e fixa `tier < 5`, e a migration 20261214120000 impõe
 * UNIQUE(tier) e CHECK(tier entre 1 e 5).
 */

export const TIER_MIN = 1;
export const TIER_MAX = 5;
export const VAGAS_MAX = 20;
export const NOME_MAX = 40;
export const ICONE_MAX = 8;

export interface LigaExistente {
  id: string;
  name: string;
  tier: number;
}

/** Estado do formulário: campos numéricos ficam como texto até validar. */
export interface LigaFormValores {
  name: string;
  icon: string;
  /** null = ainda não escolhido; a tela assume o primeiro nível livre. */
  tier: number | null;
  promotion_slots: string;
  demotion_slots: string;
}

export interface LigaPayload {
  name: string;
  icon: string;
  tier: number;
  promotion_slots: number;
  demotion_slots: number;
}

export type CampoLiga = 'name' | 'icon' | 'tier' | 'promotion_slots' | 'demotion_slots';
export type ErrosLiga = Partial<Record<CampoLiga, string>>;

export type ResultadoValidacao =
  { ok: true; payload: LigaPayload } | { ok: false; erros: ErrosLiga };

export function formularioVazio(): LigaFormValores {
  return { name: '', icon: '🏅', tier: null, promotion_slots: '3', demotion_slots: '3' };
}

export function formularioDaLiga(liga: {
  name: string;
  icon: string;
  tier: number;
  promotion_slots: number;
  demotion_slots: number;
}): LigaFormValores {
  return {
    name: liga.name,
    icon: liga.icon,
    tier: liga.tier,
    promotion_slots: String(liga.promotion_slots),
    demotion_slots: String(liga.demotion_slots),
  };
}

/** Níveis ainda sem liga. Ao editar, o nível da própria liga continua disponível. */
export function tiersLivres(
  existentes: readonly LigaExistente[],
  editandoId: string | null
): number[] {
  const ocupados = new Set(existentes.filter(l => l.id !== editandoId).map(l => l.tier));
  const livres: number[] = [];
  for (let t = TIER_MIN; t <= TIER_MAX; t++) {
    if (!ocupados.has(t)) livres.push(t);
  }
  return livres;
}

function lerVagas(texto: string): number | null {
  const limpo = texto.trim();
  if (!/^\d+$/.test(limpo)) return null;
  const n = Number(limpo);
  return n <= VAGAS_MAX ? n : null;
}

export function validarLiga(
  valores: LigaFormValores,
  existentes: readonly LigaExistente[],
  editandoId: string | null
): ResultadoValidacao {
  const erros: ErrosLiga = {};

  const name = valores.name.trim();
  if (!name) {
    erros.name = 'Informe o nome da liga';
  } else if (name.length > NOME_MAX) {
    erros.name = `Use no máximo ${NOME_MAX} caracteres`;
  } else if (
    existentes.some(
      l => l.id !== editandoId && l.name.trim().toLowerCase() === name.toLowerCase()
    )
  ) {
    erros.name = 'Já existe uma liga com esse nome';
  }

  const icon = valores.icon.trim();
  if (!icon) {
    erros.icon = 'Informe um ícone (um emoji)';
  } else if (Array.from(icon).length > ICONE_MAX) {
    erros.icon = `Use no máximo ${ICONE_MAX} caracteres`;
  }

  const tier = valores.tier;
  if (tier === null || !Number.isInteger(tier) || tier < TIER_MIN || tier > TIER_MAX) {
    erros.tier = `Escolha um nível de ${TIER_MIN} a ${TIER_MAX}`;
  } else if (!tiersLivres(existentes, editandoId).includes(tier)) {
    erros.tier = 'Já existe uma liga neste nível';
  }

  const promotion = lerVagas(valores.promotion_slots);
  if (promotion === null) {
    erros.promotion_slots = `Informe um número de 0 a ${VAGAS_MAX}`;
  }
  const demotion = lerVagas(valores.demotion_slots);
  if (demotion === null) {
    erros.demotion_slots = `Informe um número de 0 a ${VAGAS_MAX}`;
  }

  if (Object.keys(erros).length > 0) return { ok: false, erros };

  return {
    ok: true,
    payload: {
      name,
      icon,
      tier: tier as number,
      promotion_slots: promotion as number,
      demotion_slots: demotion as number,
    },
  };
}

/** Traduz o erro do Postgres/PostgREST para o que o gestor precisa ler. */
export function mensagemDeErroDaLiga(err: unknown): string {
  const e = (err ?? {}) as { code?: string; message?: string };
  if (e.code === '23505') return 'Já existe uma liga neste nível.';
  if (e.code === '23514') return `Nível inválido: use de ${TIER_MIN} a ${TIER_MAX}.`;
  if (e.code === '42501') return 'Você não tem permissão para gerenciar ligas.';
  return e.message || 'Erro inesperado.';
}
