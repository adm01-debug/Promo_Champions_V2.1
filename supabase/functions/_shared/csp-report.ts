// Normaliza relatório de violação de CSP nas duas formas que o browser envia:
//   application/csp-report   -> { "csp-report": { "document-uri", "blocked-uri", ... } }
//   application/reports+json -> [ { type: "csp-violation", url, body: { documentURL, blockedURL, ... } } ]
// O resto da aplicação só precisa do formato único de `CspViolation`.

export interface CspViolation {
  pageUrl: string;
  documentUri: string | null;
  blockedUri: string | null;
  violatedDirective: string | null;
  effectiveDirective: string | null;
  disposition: string | null;
  sourceFile: string | null;
  lineNumber: number | null;
  sample: string | null;
}

const MAX_TEXT = 500;

function texto(value: unknown, max = MAX_TEXT): string | null {
  if (typeof value !== 'string') return null;
  const limpo = value.trim();
  if (!limpo) return null;
  return limpo.length > max ? `${limpo.slice(0, max)}…` : limpo;
}

function inteiro(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.trunc(value);
  if (typeof value === 'string' && /^\d+$/.test(value)) return Number(value);
  return null;
}

// Query string e fragmento variam por navegação e explodem a cardinalidade do
// agrupamento; a página útil para triagem é só o path.
function semQuery(value: string): string {
  try {
    const url = new URL(value);
    return `${url.origin}${url.pathname}`;
  } catch {
    const corte = value.search(/[?#]/);
    return corte === -1 ? value : value.slice(0, corte);
  }
}

const VAZIO = new Set(['', 'inline', 'eval', 'data', 'blob']);

function blockedUriLegivel(value: unknown): string | null {
  const bruto = texto(value, 200);
  if (!bruto) return null;
  // O browser manda o esquema sozinho quando o bloqueio é de origem interna;
  // guardar "inline"/"eval" só repete a diretiva e não ajuda a triagem.
  if (VAZIO.has(bruto.toLowerCase())) return bruto.toLowerCase();
  return bruto;
}

function deRelatorioClassico(corpo: Record<string, unknown>): CspViolation | null {
  const pageUrl = texto(corpo['document-uri']) ?? texto(corpo['documentURI']);
  if (!pageUrl) return null;
  return {
    pageUrl: semQuery(pageUrl),
    documentUri: pageUrl,
    blockedUri: blockedUriLegivel(corpo['blocked-uri'] ?? corpo['blockedURL']),
    violatedDirective: texto(corpo['violated-directive'] ?? corpo['violatedDirective'], 200),
    effectiveDirective: texto(corpo['effective-directive'] ?? corpo['effectiveDirective'], 200),
    disposition: texto(corpo['disposition'], 40),
    sourceFile: texto(corpo['source-file'] ?? corpo['sourceFile']),
    lineNumber: inteiro(corpo['line-number'] ?? corpo['lineNumber']),
    sample: texto(corpo['script-sample'] ?? corpo['sample'], 200),
  };
}

function deReportApi(item: Record<string, unknown>): CspViolation | null {
  if (texto(item.type, 40) !== 'csp-violation') return null;
  const corpo = (item.body ?? {}) as Record<string, unknown>;
  const pageUrl = texto(item.url) ?? texto(corpo.documentURL) ?? texto(corpo['document-uri']);
  if (!pageUrl) return null;
  return {
    pageUrl: semQuery(pageUrl),
    documentUri: texto(corpo.documentURL) ?? pageUrl,
    blockedUri: blockedUriLegivel(corpo.blockedURL ?? corpo['blocked-uri']),
    violatedDirective: texto(corpo.violatedDirective ?? corpo['violated-directive'], 200),
    effectiveDirective: texto(corpo.effectiveDirective ?? corpo['effective-directive'], 200),
    disposition: texto(corpo.disposition, 40),
    sourceFile: texto(corpo.sourceFile ?? corpo['source-file']),
    lineNumber: inteiro(corpo.lineNumber ?? corpo['line-number']),
    sample: texto(corpo.sample ?? corpo['script-sample'], 200),
  };
}

/** Aceita o corpo já parseado e devolve todas as violações válidas dele. */
export function normalizeCspReport(payload: unknown): CspViolation[] {
  if (Array.isArray(payload)) {
    return payload
      .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
      .map(deReportApi)
      .filter((v): v is CspViolation => v !== null);
  }
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    const classico = obj['csp-report'];
    if (classico && typeof classico === 'object') {
      const v = deRelatorioClassico(classico as Record<string, unknown>);
      return v ? [v] : [];
    }
    // Alguns browsers mandam o corpo achatado, sem a chave "csp-report".
    const v = deRelatorioClassico(obj);
    return v ? [v] : [];
  }
  return [];
}

/** Chave de agrupamento: mesma página + mesma diretiva + mesmo destino = 1 linha. */
export function fingerprint(v: CspViolation): string {
  return [
    v.pageUrl,
    v.effectiveDirective ?? v.violatedDirective ?? 'desconhecida',
    v.blockedUri ?? 'desconhecida',
    v.sourceFile ?? 'sem-arquivo',
  ].join('|');
}
