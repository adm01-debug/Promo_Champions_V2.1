/**
 * Texto legível de um erro qualquer. O PostgrestError do supabase-js é um
 * objeto `{ message, code, details }` que NÃO é `instanceof Error`; testar só
 * `instanceof Error` esconderia a mensagem real do banco.
 */
export function mensagemDeErro(erro: unknown): string {
  if (erro instanceof Error && erro.message) return erro.message;
  if (erro && typeof erro === 'object' && 'message' in erro) {
    const m = (erro as { message?: unknown }).message;
    if (typeof m === 'string' && m !== '') return m;
  }
  if (typeof erro === 'string' && erro !== '') return erro;
  return 'erro desconhecido';
}
