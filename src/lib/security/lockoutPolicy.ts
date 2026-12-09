/**
 * Política de bloqueio por tentativas de login (módulo puro, sem I/O).
 *
 * Fonte única do limiar e da janela usados pela UI de login
 * (`useLoginRateLimiter`) e pelo painel admin de segurança. O bloqueio real é
 * aplicado no banco (`get_login_lockout_status` / `record_failed_login_attempt`);
 * aqui ficam só as regras de leitura: quantas falhas contam, quando vira
 * "atenção" e quando vira "bloqueado".
 */

export interface PoliticaBloqueio {
  /** Falhas dentro da janela a partir das quais o acesso é bloqueado. */
  limiar: number;
  /** Janela, em minutos, em que as falhas são contadas. */
  janelaMinutos: number;
}

/**
 * Espelha o banco: `get_login_lockout_status` bloqueia a partir de 5 falhas e
 * `count_failed_login_attempts` / `check_failed_attempts` contam 15 minutos
 * por padrão.
 */
export const POLITICA_LOGIN_PADRAO: Readonly<PoliticaBloqueio> = Object.freeze({
  limiar: 5,
  janelaMinutos: 15,
});

export type NivelRisco = 'normal' | 'atencao' | 'bloqueado';

export interface AvaliacaoTentativas {
  falhas: number;
  nivel: NivelRisco;
  bloqueado: boolean;
  /** Tentativas que ainda sobram antes do bloqueio (0 quando bloqueado). */
  restantes: number;
}

/** Devolve a mensagem de erro da política, ou `null` quando ela é válida. */
export function validarPolitica(politica: PoliticaBloqueio): string | null {
  if (!Number.isInteger(politica.limiar) || politica.limiar < 1) {
    return 'O limiar de tentativas deve ser um número inteiro maior ou igual a 1.';
  }
  if (!Number.isInteger(politica.janelaMinutos) || politica.janelaMinutos < 1) {
    return 'A janela deve ser um número inteiro de minutos maior ou igual a 1.';
  }
  if (politica.janelaMinutos > 24 * 60) {
    return 'A janela não pode passar de 24 horas (1440 minutos).';
  }
  return null;
}

/**
 * Classifica uma contagem de falhas. "Atenção" começa na metade do limiar
 * (arredondada para cima) e "bloqueado" no próprio limiar.
 */
export function avaliarTentativas(
  falhas: number,
  politica: PoliticaBloqueio = POLITICA_LOGIN_PADRAO
): AvaliacaoTentativas {
  const total = Number.isFinite(falhas) ? Math.max(0, Math.floor(falhas)) : 0;
  const bloqueado = total >= politica.limiar;
  const restantes = Math.max(0, politica.limiar - total);
  const inicioAtencao = Math.max(1, Math.ceil(politica.limiar / 2));
  const nivel: NivelRisco = bloqueado
    ? 'bloqueado'
    : total >= inicioAtencao
      ? 'atencao'
      : 'normal';
  return { falhas: total, nivel, bloqueado, restantes };
}

export interface TentativaLogin {
  email: string;
  success: boolean | null;
  created_at: string | null;
  ip_address?: string | null;
}

export interface LinhaFalhasPorEmail extends AvaliacaoTentativas {
  email: string;
  ultimaFalha: string | null;
  ips: number;
}

/**
 * Agrupa as tentativas por e-mail e conta só as falhas dentro da janela. Um
 * login bem-sucedido dentro da janela zera a contagem anterior a ele (mesma
 * regra de `get_login_lockout_status`). Só devolve e-mails com ao menos uma
 * falha, do mais para o menos tentado.
 */
export function agruparFalhasPorEmail(
  tentativas: readonly TentativaLogin[],
  politica: PoliticaBloqueio = POLITICA_LOGIN_PADRAO,
  agora: Date = new Date()
): LinhaFalhasPorEmail[] {
  const corte = agora.getTime() - politica.janelaMinutos * 60_000;
  const porEmail = new Map<string, TentativaLogin[]>();

  for (const t of tentativas) {
    if (!t.created_at) continue;
    const quando = Date.parse(t.created_at);
    if (!Number.isFinite(quando) || quando < corte || quando > agora.getTime()) continue;
    const chave = t.email.trim().toLowerCase();
    if (!chave) continue;
    const lista = porEmail.get(chave) ?? [];
    lista.push(t);
    porEmail.set(chave, lista);
  }

  const linhas: LinhaFalhasPorEmail[] = [];
  for (const [email, lista] of porEmail) {
    const ordenada = [...lista].sort(
      (a, b) => Date.parse(a.created_at as string) - Date.parse(b.created_at as string)
    );
    let ultimoSucesso = -Infinity;
    for (const t of ordenada) {
      if (t.success === true) ultimoSucesso = Date.parse(t.created_at as string);
    }
    const falhas = ordenada.filter(
      t => t.success !== true && Date.parse(t.created_at as string) > ultimoSucesso
    );
    if (falhas.length === 0) continue;
    const ips = new Set(falhas.map(t => t.ip_address).filter(Boolean));
    linhas.push({
      email,
      ...avaliarTentativas(falhas.length, politica),
      ultimaFalha: falhas[falhas.length - 1]?.created_at ?? null,
      ips: ips.size,
    });
  }

  return linhas.sort((a, b) => b.falhas - a.falhas || a.email.localeCompare(b.email));
}
