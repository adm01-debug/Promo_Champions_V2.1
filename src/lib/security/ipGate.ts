/**
 * Portao de IP no login (uma unica chamada de I/O por checagem).
 *
 * Fonte unica da regra: `is_ip_blocked` + `is_ip_whitelisted` no banco, lidas
 * pela edge function `ip-gate` (o navegador nao tem acesso a essas RPCs e nao
 * conhece o proprio IP publico; ver supabase/functions/ip-gate/index.ts).
 *
 * Falha aberta por decisao explicita: se a checagem nao concluir em
 * `TEMPO_LIMITE_MS` (rede, gateway, banco), o login NAO e bloqueado. Derrubar o
 * login inteiro por indisponibilidade de um controle auxiliar seria pior que o
 * risco que ele cobre - e o bloqueio por tentativas (`lockoutPolicy`, aplicado
 * no banco) continua valendo.
 */

export interface ResultadoPortaoIp {
  bloqueado: boolean;
  ip: string | null;
  /** false quando a checagem nao pode ser concluida (falha aberta). */
  verificado: boolean;
}

/** Valor devolvido pelo gateway quando nao informa o IP. */
export const IP_DESCONHECIDO = 'unknown';

export const TEMPO_LIMITE_MS = 2000;

export const MENSAGEM_IP_BLOQUEADO =
  'Acesso bloqueado para este endereco de rede. Fale com o administrador.';

/** Cliente minimo necessario - evita acoplar o modulo ao tipo gerado do banco. */
export interface ClienteDoPortaoIp {
  functions: {
    invoke: (nome: 'ip-gate') => PromiseLike<{ data: unknown; error: Error | null }>;
  };
}

/** IP utilizavel: presente, nao vazio e diferente do sentinela do gateway. */
export function ipUtilizavel(ip: unknown): ip is string {
  if (typeof ip !== 'string') return false;
  const limpo = ip.trim();
  return limpo.length > 0 && limpo !== IP_DESCONHECIDO;
}

/** Regra do bloqueio: bloqueado e nao liberado pela whitelist. */
export function decidirBloqueioDeIp(
  bloqueado: boolean,
  liberadoPorWhitelist: boolean
): boolean {
  return bloqueado && !liberadoPorWhitelist;
}

async function comTempoLimite<T>(promessa: PromiseLike<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limite = new Promise<never>((_, rejeitar) => {
    timer = setTimeout(() => rejeitar(new Error('tempo limite da checagem de IP')), ms);
  });
  try {
    return await Promise.race([Promise.resolve(promessa), limite]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

interface CorpoDoPortaoIp {
  ip?: unknown;
  bloqueado?: unknown;
  liberadoPorWhitelist?: unknown;
}

/**
 * Consulta o resultado do portao para o IP do chamador.
 * Nunca lanca: qualquer falha vira `{ bloqueado: false, verificado: false }`.
 */
export async function checarPortaoDeIp(
  cliente: ClienteDoPortaoIp,
  tempoLimiteMs: number = TEMPO_LIMITE_MS
): Promise<ResultadoPortaoIp> {
  const semChecagem: ResultadoPortaoIp = {
    bloqueado: false,
    ip: null,
    verificado: false,
  };
  try {
    const resposta = await comTempoLimite(
      cliente.functions.invoke('ip-gate'),
      tempoLimiteMs
    );
    if (resposta.error) return semChecagem;

    const corpo = resposta.data as CorpoDoPortaoIp | null;
    if (!ipUtilizavel(corpo?.ip)) return semChecagem;

    return {
      bloqueado: decidirBloqueioDeIp(
        corpo.bloqueado === true,
        corpo.liberadoPorWhitelist === true
      ),
      ip: corpo.ip.trim(),
      verificado: true,
    };
  } catch {
    return semChecagem;
  }
}
