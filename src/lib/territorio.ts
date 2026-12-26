/** Compara nomes de território sem depender de caixa, acento ou espaços. */
export function normalizarTerritorio(valor: string): string {
  return valor
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}
