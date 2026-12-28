/** As recusas do banco chegam como "[CODIGO] frase para a pessoa". Outro erro qualquer vira `padrao`. */
export function fraseDoErro(erro: unknown, padrao: string): string {
  const texto = (erro as { message?: string } | null)?.message ?? '';
  return /^\[[A-Z_]+\] /.test(texto) ? texto.replace(/^\[[A-Z_]+\] /, '') : padrao;
}
