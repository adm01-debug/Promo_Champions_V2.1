/**
 * Regras de exibição de `website_visitor_logs` (dado pessoal — LGPD).
 * Módulo puro: a tela nunca mostra o IP completo e sempre mostra a base legal
 * e a retenção de cada registro.
 */

/**
 * Mascara o IP: IPv4 mantém os dois primeiros octetos (`203.0.x.x`); IPv6
 * mantém os dois primeiros grupos (`2001:db8:…`). Qualquer outra coisa vira
 * "—" para nunca vazar valor fora do formato esperado.
 */
export function mascararIp(ip: string | null | undefined): string {
  if (!ip) return '—';
  const valor = ip.trim();
  const v4 = /^(\d{1,3})\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/.exec(valor);
  if (v4) return `${v4[1]}.${v4[2]}.x.x`;
  if (valor.includes(':') && /^[0-9a-fA-F:.]+$/.test(valor)) {
    const grupos = valor.split(':').filter(Boolean);
    if (grupos.length >= 2) return `${grupos[0]}:${grupos[1]}:…`;
  }
  return '—';
}

const BASES_LEGAIS: Record<string, string> = {
  consent: 'Consentimento',
  legitimate_interest: 'Legítimo interesse',
  contract: 'Execução de contrato',
  legal_obligation: 'Obrigação legal',
};

export function rotuloBaseLegal(base: string | null | undefined): string {
  if (!base) return 'Não informada';
  return BASES_LEGAIS[base] ?? base;
}

export type SituacaoRetencao =
  | { tipo: 'expirado'; dias: number }
  | { tipo: 'vigente'; dias: number }
  | { tipo: 'consentimento' }
  | { tipo: 'indefinida' };

const DIA_MS = 86_400_000;

/**
 * Situação de retenção do registro. Registro com consentimento não tem prazo
 * (`retention_expires_at` fica nulo — a guarda segue o consentimento, ver
 * `fn_website_visitor_log_consent`). Sem prazo e sem consentimento = indefinida
 * (precisa de revisão).
 */
export function situacaoRetencao(
  expiraEm: string | null | undefined,
  baseLegal: string | null | undefined,
  agora: Date = new Date()
): SituacaoRetencao {
  if (!expiraEm) {
    return baseLegal === 'consent' ? { tipo: 'consentimento' } : { tipo: 'indefinida' };
  }
  const fim = Date.parse(expiraEm);
  if (!Number.isFinite(fim)) return { tipo: 'indefinida' };
  const diff = fim - agora.getTime();
  return diff < 0
    ? { tipo: 'expirado', dias: Math.ceil(-diff / DIA_MS) }
    : { tipo: 'vigente', dias: Math.ceil(diff / DIA_MS) };
}
