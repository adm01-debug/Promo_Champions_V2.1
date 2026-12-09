export interface PontoDeTelemetria {
  id: string;
  metric_type: string | null;
  metric_value: number | null;
  captured_at: string | null;
}

export interface SerieDeTelemetria {
  tipo: string;
  pontos: Array<{ data: string; valor: number }>;
  ultimo: number;
  /** Variação do último ponto contra o anterior; null com um ponto só. */
  variacao: number | null;
}

/** Agrupa por metric_type, ordena por data e descarta ponto sem valor/data. */
export function agruparSeries(pontos: PontoDeTelemetria[]): SerieDeTelemetria[] {
  const porTipo = new Map<string, Array<{ data: string; valor: number }>>();
  for (const p of pontos) {
    if (!p.captured_at || typeof p.metric_value !== 'number') continue;
    const tipo = p.metric_type?.trim() || 'sem_tipo';
    const lista = porTipo.get(tipo) ?? [];
    lista.push({ data: p.captured_at, valor: p.metric_value });
    porTipo.set(tipo, lista);
  }
  return [...porTipo.entries()]
    .map(([tipo, lista]) => {
      const pontosOrdenados = lista.sort((a, b) => a.data.localeCompare(b.data));
      const ultimo = pontosOrdenados[pontosOrdenados.length - 1]?.valor ?? 0;
      const anterior =
        pontosOrdenados.length > 1
          ? (pontosOrdenados[pontosOrdenados.length - 2]?.valor ?? null)
          : null;
      return {
        tipo,
        pontos: pontosOrdenados,
        ultimo,
        variacao: anterior === null ? null : ultimo - anterior,
      };
    })
    .sort((a, b) => b.pontos.length - a.pontos.length || a.tipo.localeCompare(b.tipo));
}

/** "tempo_resposta_min" -> "Tempo resposta min". */
export function rotuloDaMetrica(tipo: string): string {
  const limpo = tipo.replace(/_/g, ' ').trim();
  return limpo.charAt(0).toUpperCase() + limpo.slice(1);
}
