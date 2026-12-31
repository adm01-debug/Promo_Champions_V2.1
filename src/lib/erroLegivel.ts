/**
 * O Supabase devolve o erro como objeto puro (`message`, `code`, `details`,
 * `hint`), n?o como `Error`. `String(erro)` nele vira o texto in?til
 * "[object Object]": o `error_logs` registrava o evento e jogava fora tudo o
 * que permite descobrir a causa. Aqui o objeto vira `Error` com a mensagem e
 * esses campos.
 */
export function erroLegivel(error: unknown): Error {
  if (error instanceof Error) return error;
  if (error && typeof error === 'object') {
    const e = error as {
      message?: unknown;
      code?: unknown;
      details?: unknown;
      hint?: unknown;
    };
    const detalhe = [e.code, e.details, e.hint].filter(Boolean).join(' | ');
    const mensagem =
      typeof e.message === 'string' && e.message ? e.message : 'erro sem mensagem';
    return Object.assign(new Error(detalhe ? `${mensagem} (${detalhe})` : mensagem), {
      causa: error,
    });
  }
  return new Error(String(error));
}
