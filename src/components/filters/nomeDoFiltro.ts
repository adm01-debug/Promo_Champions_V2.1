export const NOME_DO_FILTRO_MAX = 60;

/**
 * Nome já aparado se a renomeação é válida; `null` quando está vazio,
 * passa do limite ou não mudou nada (nesses casos não há o que salvar).
 */
export function novoNomeDoFiltro(digitado: string, atual: string): string | null {
  const nome = digitado.trim();
  if (!nome || nome.length > NOME_DO_FILTRO_MAX || nome === atual) return null;
  return nome;
}
