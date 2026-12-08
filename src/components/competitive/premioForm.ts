/**
 * Regras do cadastro de prêmios da roleta (public.prize_wheel_prizes).
 * Lógica pura, sem React nem Supabase. Os limites espelham os CHECK do banco
 * (migration 20261214130000_premios_da_roleta_configuraveis.sql).
 */

export type TipoPremio = 'xp' | 'power_up' | 'badge';

export const TIPOS_PREMIO: { valor: TipoPremio; rotulo: string }[] = [
  { valor: 'xp', rotulo: 'XP' },
  { valor: 'power_up', rotulo: 'Multiplicador de XP (1h)' },
  { valor: 'badge', rotulo: 'Badge 🔥' },
];

export const LIMITES = {
  xp: { min: 1, max: 5000 },
  power_up: { min: 2, max: 5 },
  badge: { min: 1, max: 1 },
} as const;

export const NOME_MAX = 40;
export const PESO_MAX = 100;

export interface PremioExistente {
  id: string;
  label: string;
  is_active: boolean;
  probability: number;
}

/** Estado do formulário: números ficam como texto até validar. */
export interface PremioFormValores {
  label: string;
  prize_type: TipoPremio;
  prize_value: string;
  color: string;
  probability: string;
  is_active: boolean;
}

export interface PremioPayload {
  label: string;
  prize_type: TipoPremio;
  prize_value: number;
  color: string;
  probability: number;
  is_active: boolean;
}

export type CampoPremio = 'label' | 'prize_value' | 'color' | 'probability' | 'is_active';
export type ErrosPremio = Partial<Record<CampoPremio, string>>;

export type ResultadoValidacao =
  { ok: true; payload: PremioPayload } | { ok: false; erros: ErrosPremio };

export function premioVazio(): PremioFormValores {
  return {
    label: '',
    prize_type: 'xp',
    prize_value: '50',
    color: '#3B82F6',
    probability: '10',
    is_active: true,
  };
}

export function formularioDoPremio(p: {
  label: string;
  prize_type: string;
  prize_value: number;
  color: string;
  probability: number;
  is_active: boolean;
}): PremioFormValores {
  return {
    label: p.label,
    prize_type: (p.prize_type in LIMITES ? p.prize_type : 'xp') as TipoPremio,
    prize_value: String(p.prize_value),
    color: p.color,
    probability: String(p.probability),
    is_active: p.is_active,
  };
}

/** Valor padrão ao trocar de tipo: o que o banco aceita e o admin costuma querer. */
export function valorPadraoDoTipo(tipo: TipoPremio): string {
  return String(tipo === 'xp' ? 50 : tipo === 'power_up' ? 2 : 1);
}

function lerInteiro(texto: string): number | null {
  const limpo = texto.trim();
  return /^\d+$/.test(limpo) ? Number(limpo) : null;
}

export function validarPremio(
  v: PremioFormValores,
  existentes: readonly PremioExistente[],
  editandoId: string | null
): ResultadoValidacao {
  const erros: ErrosPremio = {};

  const label = v.label.trim();
  if (!label) erros.label = 'Informe o nome do prêmio';
  else if (label.length > NOME_MAX) erros.label = `Use no máximo ${NOME_MAX} caracteres`;
  else if (
    existentes.some(
      p => p.id !== editandoId && p.label.trim().toLowerCase() === label.toLowerCase()
    )
  ) {
    erros.label = 'Já existe um prêmio com esse nome';
  }

  const lim = LIMITES[v.prize_type];
  const valor = lerInteiro(v.prize_value);
  if (valor === null || valor < lim.min || valor > lim.max) {
    erros.prize_value =
      lim.min === lim.max
        ? `Para este tipo o valor é sempre ${lim.min}`
        : `Informe um número de ${lim.min} a ${lim.max}`;
  }

  if (!/^#[0-9a-fA-F]{6}$/.test(v.color)) erros.color = 'Cor inválida';

  const peso = lerInteiro(v.probability);
  if (peso === null || peso > PESO_MAX) {
    erros.probability = `Informe um número de 0 a ${PESO_MAX}`;
  }

  if (Object.keys(erros).length > 0) return { ok: false, erros };
  return {
    ok: true,
    payload: {
      label,
      prize_type: v.prize_type,
      prize_value: valor as number,
      color: v.color,
      probability: peso as number,
      is_active: v.is_active,
    },
  };
}

/** A roda precisa de ao menos 1 prêmio ativo com peso > 0, senão o giro falha no banco. */
export function rodaGiravel(
  premios: readonly { is_active: boolean; probability: number }[]
): boolean {
  return premios.some(p => p.is_active && p.probability > 0);
}

/** Impede a edição que deixaria a roda sem prêmio sorteável (o giro falharia). */
export function deixariaRodaSemPremio(
  premios: readonly PremioExistente[],
  editandoId: string | null,
  novo: { is_active: boolean; probability: number } | null
): boolean {
  const resto = premios.filter(p => p.id !== editandoId);
  return !rodaGiravel(novo ? [...resto, novo] : resto);
}

/** Chance real de cada prêmio ativo: peso / soma dos pesos ativos, em %, 1 casa. */
export function chanceReal(
  premio: { is_active: boolean; probability: number },
  premios: readonly { is_active: boolean; probability: number }[]
): number | null {
  if (!premio.is_active) return null;
  const total = premios.filter(p => p.is_active).reduce((s, p) => s + p.probability, 0);
  if (total <= 0) return null;
  return Math.round((premio.probability / total) * 1000) / 10;
}

export function somaDosPesosAtivos(
  premios: readonly { is_active: boolean; probability: number }[]
): number {
  return premios.filter(p => p.is_active).reduce((s, p) => s + p.probability, 0);
}

/** Traduz o erro do Postgres/PostgREST para o que o administrador precisa ler. */
export function mensagemDeErroDoPremio(err: unknown): string {
  const e = (err ?? {}) as { code?: string; message?: string };
  if (e.code === '23514')
    return 'Valor fora dos limites permitidos para este tipo de prêmio.';
  if (e.code === '42501') return 'Somente administradores podem configurar os prêmios.';
  return e.message || 'Erro inesperado.';
}
