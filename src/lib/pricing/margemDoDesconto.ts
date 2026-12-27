export interface MargemDoDesconto {
  liquido: number;
  /** Nulo quando o orçamento veio sem custo: não dá para afirmar nada. */
  margemValor: number | null;
  margemPct: number | null;
  /** Aviso, nunca bloqueio (decisão do dono, 14/12/2026). Nulo = não conferido. */
  abaixoDe2xCusto: boolean | null;
}

const centavos = (v: number) => Math.round(v * 100) / 100;

/**
 * Margem que sobra com o percentual que o Coordenador Comercial está prestes a
 * conceder — a mesma conta de `comercial_desconto_avaliar` no banco, refeita aqui
 * porque ele pode conceder um percentual diferente do que o vendedor pediu.
 */
export function margemDoDesconto(
  valorOriginal: number | null,
  custoTotal: number | null,
  percentual: number
): MargemDoDesconto | null {
  if (valorOriginal === null || !(percentual >= 0 && percentual <= 100)) return null;
  const valor = Number(valorOriginal);
  const custo = Number(custoTotal ?? 0);
  const liquido = centavos(valor - centavos((valor * percentual) / 100));
  if (!(custo > 0)) {
    return { liquido, margemValor: null, margemPct: null, abaixoDe2xCusto: null };
  }
  const margemValor = centavos(liquido - custo);
  return {
    liquido,
    margemValor,
    margemPct: liquido > 0 ? centavos((margemValor / liquido) * 100) : null,
    abaixoDe2xCusto: liquido < 2 * custo,
  };
}
