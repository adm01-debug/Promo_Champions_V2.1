/**
 * Leitura do jsonb `insight_content` de public.ai_sales_insights, cujo formato
 * não é fixado pelo banco. Módulo puro.
 */

const CHAVES_DE_TEXTO = [
  'summary',
  'resumo',
  'text',
  'texto',
  'message',
  'mensagem',
  'recommendation',
  'recomendacao',
];

export interface InsightLegivel {
  titulo: string | null;
  texto: string;
  detalhes: Array<{ chave: string; valor: string }>;
}

const legivel = (v: unknown): string => {
  if (v === null || v === undefined) return '—';
  if (typeof v === 'string') return v;
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (Array.isArray(v)) return v.map(legivel).join(', ');
  return JSON.stringify(v);
};

export function lerInsight(conteudo: unknown): InsightLegivel {
  if (typeof conteudo === 'string') {
    return { titulo: null, texto: conteudo, detalhes: [] };
  }
  if (!conteudo || typeof conteudo !== 'object' || Array.isArray(conteudo)) {
    return { titulo: null, texto: legivel(conteudo), detalhes: [] };
  }
  const obj = conteudo as Record<string, unknown>;
  const chaveTexto = CHAVES_DE_TEXTO.find(
    c => typeof obj[c] === 'string' && obj[c] !== ''
  );
  const titulo =
    typeof obj.title === 'string'
      ? obj.title
      : typeof obj.titulo === 'string'
        ? obj.titulo
        : null;
  const usadas = new Set([chaveTexto, 'title', 'titulo']);
  const detalhes = Object.entries(obj)
    .filter(([k]) => !usadas.has(k))
    .map(([chave, valor]) => ({ chave, valor: legivel(valor) }));
  return {
    titulo,
    texto: chaveTexto ? (obj[chaveTexto] as string) : '',
    detalhes,
  };
}

/** confidence_score pode vir em 0-1 ou 0-100; devolve 0-100 inteiro, ou null. */
export function confiancaEmPorcentagem(score: number | null | undefined): number | null {
  if (score === null || score === undefined || Number.isNaN(Number(score))) return null;
  const n = Number(score);
  return Math.round(Math.max(0, Math.min(100, n <= 1 ? n * 100 : n)));
}

export function rotuloDoTipoDeInsight(tipo: string): string {
  return tipo
    .replace(/[_-]+/g, ' ')
    .trim()
    .replace(/^\w/, c => c.toUpperCase());
}
