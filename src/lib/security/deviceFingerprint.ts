/**
 * Impressão digital do dispositivo usada pelo aviso de login em aparelho novo
 * (tabela `known_devices`, chave única `(user_id, device_fingerprint)`).
 *
 * Só entram sinais que o navegador já envia ou expõe em qualquer requisição:
 * user agent, plataforma, idioma, fuso horário e resolução de tela. De
 * propósito ficam de fora:
 *   - geolocalização (há pendência de LGPD em aberto; é decisão do dono);
 *   - canvas/WebGL/áudio, que são coleta nova de dado e servem para
 *     identificar um visitante de forma única — aqui basta distinguir
 *     "mesmo aparelho" de "aparelho novo".
 *
 * A impressão tem de ser estável entre sessões do mesmo aparelho, senão todo
 * login dispara e-mail. Por isso nada de aleatoriedade nem de valor guardado
 * em storage (que some ao limpar o navegador e viraria aparelho "novo").
 */

/** FNV-1a de 32 bits: determinístico, síncrono e sem dependência. */
function fnv1a(texto: string, semente: number): number {
  let hash = semente;
  for (let i = 0; i < texto.length; i++) {
    hash ^= texto.charCodeAt(i);
    // multiplicação por 16777619 em 32 bits sem estourar o Number
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash >>> 0;
}

/** Lê uma propriedade do ambiente do navegador sem quebrar em SSR/jsdom. */
function sinal(valor: unknown): string {
  if (valor === null || valor === undefined) return '';
  return String(valor);
}

/**
 * Sinais do aparelho, na ordem em que entram na impressão digital.
 * Exportado para o teste provar que a ordem e o conteúdo não mudam à toa.
 */
export function coletarSinaisDoDispositivo(): string[] {
  const nav = typeof navigator === 'undefined' ? undefined : navigator;
  const tela = typeof screen === 'undefined' ? undefined : screen;

  let fuso = '';
  try {
    fuso = sinal(Intl.DateTimeFormat().resolvedOptions().timeZone);
  } catch {
    /* Intl indisponível: o fuso simplesmente não entra na impressão */
  }

  return [
    sinal(nav?.userAgent),
    sinal(nav?.language),
    sinal((nav as Navigator & { platform?: string })?.platform),
    sinal(nav?.hardwareConcurrency),
    fuso,
    sinal(tela?.width),
    sinal(tela?.height),
    sinal(tela?.colorDepth),
  ];
}

/**
 * Impressão digital estável do aparelho atual, em hexadecimal.
 *
 * Duas passagens de FNV-1a com sementes diferentes dão 64 bits, o que mantém
 * a colisão improvável o bastante para a finalidade (um login de aparelho novo
 * que passasse por conhecido deixaria de avisar).
 */
export function derivarImpressaoDigital(): string {
  const base = coletarSinaisDoDispositivo().join('|');
  const alto = fnv1a(base, 0x811c9dc5);
  const baixo = fnv1a(`${base}#2`, 0x01000193);
  return `${alto.toString(16).padStart(8, '0')}${baixo.toString(16).padStart(8, '0')}`;
}
