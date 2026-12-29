/**
 * Chave "mostrar demonstração": uma visão só de leitura, desta aba e desta pessoa.
 *
 * Ligada, as leituras vão com o cabeçalho x-demonstracao e o banco devolve também o dado de teste
 * (public.ve_demonstracao: só administrador, só em leitura). Gravação direta em tabela é recusada aqui,
 * porque a tela pode estar mostrando números que somam teste.
 */
const CHAVE = 'champions:demonstracao';
const CABECALHO = 'x-demonstracao';

export const AVISO_SO_LEITURA =
  'A demonstração está ligada e é só para olhar. Desligue para gravar.';

/** Sessão, segurança, registro de uso e preferência: não levam número da tela. */
const GRAVA_SEMPRE = new Set([
  'access_denied_logs',
  'active_sessions',
  'circuit_breaker_events',
  'dashboard_layouts',
  'error_logs',
  'known_devices',
  'notification_preferences',
  'notifications',
  'page_analytics',
  'product_usage_events',
  'query_telemetry',
  'race_user_preferences',
  'reauthentication_requests',
  'salesperson_preferences',
  'slow_query_alerts',
  'user_2fa',
  'user_2fa_backup_codes',
  'user_app_settings',
  'user_mfa_settings',
]);

const ouvintes = new Set<() => void>();

/** Quem ligou, nesta aba; null quando está desligada. */
export function donoDaDemonstracao(): string | null {
  try {
    return sessionStorage.getItem(CHAVE);
  } catch {
    return null;
  }
}

export function definirDemonstracao(userId: string | null): void {
  try {
    if (userId) sessionStorage.setItem(CHAVE, userId);
    else sessionStorage.removeItem(CHAVE);
  } catch {
    // sem sessionStorage a chave não liga: as telas seguem só com dado real
  }
  ouvintes.forEach(avisar => avisar());
}

export function ouvirDemonstracao(avisar: () => void): () => void {
  ouvintes.add(avisar);
  return () => ouvintes.delete(avisar);
}

/** fetch do cliente do Supabase. Desligada, é o fetch de sempre. */
export const fetchComDemonstracao: typeof fetch = (entrada, opcoes) => {
  if (!donoDaDemonstracao()) return fetch(entrada, opcoes);

  const url = new URL(entrada instanceof Request ? entrada.url : String(entrada));
  const recurso = url.pathname.split('/rest/v1/')[1];
  // Login, arquivos e funções publicadas seguem iguais: sem o cabeçalho, só usam dado real.
  if (!recurso) return fetch(entrada, opcoes);

  const metodo = (
    opcoes?.method ?? (entrada instanceof Request ? entrada.method : 'GET')
  ).toUpperCase();
  const leitura = metodo === 'GET' || metodo === 'HEAD' || recurso.startsWith('rpc/');
  if (!leitura) {
    if (GRAVA_SEMPRE.has(recurso)) return fetch(entrada, opcoes);
    return Promise.resolve(
      Response.json({ code: 'DEMONSTRACAO', message: AVISO_SO_LEITURA }, { status: 403 })
    );
  }

  const headers = new Headers(
    opcoes?.headers ?? (entrada instanceof Request ? entrada.headers : undefined)
  );
  headers.set(CABECALHO, '1');
  return fetch(entrada, { ...opcoes, headers });
};
