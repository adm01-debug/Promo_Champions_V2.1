/**
 * Preferências da Race Arena (modo de visão, calm, mudo, tour) — regras puras.
 *
 * A fonte de verdade passa a ser a tabela race_user_preferences; o localStorage
 * segue como cache de leitura imediata (os hooks da arena leem síncrono na
 * montagem) e fallback offline. Os hooks existentes só EMITEM a mudança
 * (`emitirPreferenciaDaArena`); quem persiste é `useRacePreferencesSync`.
 */
export type RaceViewMode = 'focus' | 'immersive' | 'competitive' | 'analysis';

export const MODOS_DE_VISAO: readonly RaceViewMode[] = [
  'focus',
  'immersive',
  'competitive',
  'analysis',
];

export const MODO_DE_VISAO_PADRAO: RaceViewMode = 'focus';

export interface RacePrefs {
  view_mode: RaceViewMode;
  calm_mode: boolean;
  audio_muted: boolean;
  tour_completed: boolean;
}

/** Chaves do localStorage já usadas pelos hooks/componentes da arena. */
export const CHAVES_LOCAIS = {
  view_mode: 'race_view_mode',
  calm_mode: 'race_calm_mode',
  audio_muted: 'race_sound_muted',
  tour_completed: 'race_onboarding_dismissed',
} as const;

export const EVENTO_DE_PREFERENCIA = 'race-preference-change';

export function normalizarModoDeVisao(valor: unknown): RaceViewMode {
  return MODOS_DE_VISAO.includes(valor as RaceViewMode)
    ? (valor as RaceViewMode)
    : MODO_DE_VISAO_PADRAO;
}

type Armazenamento = Pick<Storage, 'getItem' | 'setItem'>;

export function lerPreferenciasLocais(storage: Armazenamento): RacePrefs {
  return {
    view_mode: normalizarModoDeVisao(storage.getItem(CHAVES_LOCAIS.view_mode)),
    calm_mode: storage.getItem(CHAVES_LOCAIS.calm_mode) === '1',
    audio_muted: storage.getItem(CHAVES_LOCAIS.audio_muted) === '1',
    tour_completed: storage.getItem(CHAVES_LOCAIS.tour_completed) === '1',
  };
}

/**
 * Grava no cache local o que veio do banco e devolve as chaves que de fato
 * mudaram (para o chamador avisar os hooks que releem o localStorage).
 */
export function aplicarPreferenciasLocais(
  storage: Armazenamento,
  prefs: RacePrefs
): Array<{ chave: string; valor: string }> {
  const alvo: Record<string, string> = {
    [CHAVES_LOCAIS.view_mode]: prefs.view_mode,
    [CHAVES_LOCAIS.calm_mode]: prefs.calm_mode ? '1' : '0',
    [CHAVES_LOCAIS.audio_muted]: prefs.audio_muted ? '1' : '0',
    [CHAVES_LOCAIS.tour_completed]: prefs.tour_completed ? '1' : '0',
  };
  const mudancas: Array<{ chave: string; valor: string }> = [];
  for (const [chave, valor] of Object.entries(alvo)) {
    if (storage.getItem(chave) !== valor) {
      storage.setItem(chave, valor);
      mudancas.push({ chave, valor });
    }
  }
  return mudancas;
}

/** Avisa a arena que o usuário mudou uma preferência (persistência fica a cargo do sync). */
export function emitirPreferenciaDaArena(parcial: Partial<RacePrefs>): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(EVENTO_DE_PREFERENCIA, { detail: parcial }));
}
