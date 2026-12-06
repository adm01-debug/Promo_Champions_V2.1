/**
 * Percentual decorrido da temporada competitiva, de 0 a 100, calculado a partir
 * das datas da propria temporada (`competitive_seasons.starts_at` / `ends_at`).
 *
 * Antes a barra de progresso animava sempre para 65%, fixo, sem nenhuma relacao
 * com a temporada em curso.
 */
export function progressoDaTemporada(
  inicio: string,
  fim: string,
  agora: Date = new Date()
): number {
  const comeco = new Date(inicio).getTime();
  const termino = new Date(fim).getTime();

  if (!Number.isFinite(comeco) || !Number.isFinite(termino) || termino <= comeco) {
    return 0;
  }

  const fracao = (agora.getTime() - comeco) / (termino - comeco);
  return Math.min(100, Math.max(0, Math.round(fracao * 100)));
}
