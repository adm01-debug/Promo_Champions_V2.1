/**
 * Move o player da ligação para um segundo específico.
 *
 * Os controles de timestamp da Inteligência Conversacional (momento crítico,
 * menção a concorrente, turno de fala, ponto da curva de sentimento) só existem
 * para levar o usuário ao trecho da gravação. Quem chama é a tela dona do
 * `<audio>`, que guarda o elemento numa `ref` — por isso o elemento pode ser
 * `null` (áudio ainda carregando, gravação sem áudio) e isso não é erro.
 *
 * `play()` devolve promessa que o navegador rejeita quando a reprodução
 * automática está bloqueada; nesse caso o tempo já foi movido e o usuário só
 * precisa apertar play, então a rejeição é engolida de propósito.
 *
 * @returns `true` se o tempo foi movido.
 */
export function irParaSegundo(
  elemento: HTMLAudioElement | null | undefined,
  segundo: number
): boolean {
  if (!elemento) return false;
  if (!Number.isFinite(segundo)) return false;

  const duracao = elemento.duration;
  const limite = Number.isFinite(duracao) && duracao > 0 ? duracao : Infinity;
  elemento.currentTime = Math.min(Math.max(segundo, 0), limite);

  const reproducao: unknown = elemento.play();
  if (reproducao instanceof Promise) void reproducao.catch(() => undefined);

  return true;
}
