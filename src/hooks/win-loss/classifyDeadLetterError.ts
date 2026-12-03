/**
 * Classify a dead-letter into a coarse error group from last_status + last_error.
 * Returns a stable key (used for grouping/filter) and a human label.
 */

interface ErrorGroup {
  key: string;
  label: string;
}

type PatternRule = readonly [patterns: readonly string[], group: ErrorGroup];

const NETWORK_RULES: readonly PatternRule[] = [
  [['timeout', 'timed out', 'deadline'], { key: 'network:timeout', label: 'Timeout' }],
  [
    ['dns', 'enotfound', 'getaddrinfo'],
    { key: 'network:dns', label: 'DNS / host inacessível' },
  ],
  [['ssl', 'tls', 'certificate'], { key: 'network:tls', label: 'Erro TLS/SSL' }],
  [
    ['econnrefused', 'connection refused'],
    { key: 'network:refused', label: 'Conexão recusada' },
  ],
  [
    ['econnreset', 'socket hang up'],
    { key: 'network:reset', label: 'Conexão interrompida' },
  ],
  [['abort'], { key: 'network:abort', label: 'Requisição abortada' }],
];

const NETWORK_OTHER: ErrorGroup = { key: 'network:other', label: 'Erro de rede' };

const HTTP_RULES: Readonly<Record<number, ErrorGroup>> = {
  401: { key: 'http:401', label: '401 não autorizado' },
  403: { key: 'http:403', label: '403 proibido' },
  404: { key: 'http:404', label: '404 não encontrado' },
  408: { key: 'http:408', label: '408 timeout' },
  409: { key: 'http:409', label: '409 conflito' },
  410: { key: 'http:410', label: '410 removido' },
  413: { key: 'http:413', label: '413 payload grande' },
  422: { key: 'http:422', label: '422 inválido' },
  429: { key: 'http:429', label: '429 rate limit' },
  500: { key: 'http:500', label: '500 erro interno' },
  502: { key: 'http:502', label: '502 bad gateway' },
  503: { key: 'http:503', label: '503 indisponível' },
  504: { key: 'http:504', label: '504 gateway timeout' },
};

function classifyNetworkError(err: string): ErrorGroup {
  const hit = NETWORK_RULES.find(([patterns]) => patterns.some(p => err.includes(p)));
  return hit ? hit[1] : NETWORK_OTHER;
}

function classifyHttpStatus(status: number): ErrorGroup {
  const exact = HTTP_RULES[status];
  if (exact) return exact;
  if (status >= 400 && status < 500) {
    return { key: `http:4xx`, label: `4xx (${status})` };
  }
  if (status >= 500 && status < 600) {
    return { key: `http:5xx`, label: `5xx (${status})` };
  }
  return { key: `http:${status}`, label: `HTTP ${status}` };
}

export function classifyDeadLetterError(input: {
  last_status: number | null | undefined;
  last_error: string | null | undefined;
}): ErrorGroup {
  const status = input.last_status ?? 0;
  if (!status) {
    return classifyNetworkError((input.last_error ?? '').toLowerCase());
  }
  return classifyHttpStatus(status);
}
