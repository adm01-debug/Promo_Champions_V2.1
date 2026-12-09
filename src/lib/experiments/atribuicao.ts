/**
 * Atribuição determinística de variantes de experimento — módulo puro.
 *
 * O mesmo (experimento, usuário) cai sempre na mesma variante, sem estado:
 * hash de 32 bits (FNV-1a + fmix32) sobre "<experimentoId>:<usuarioId>" → posição de 0 a
 * (soma dos pesos − 1) → varre as variantes em ordem estável (por id) até achar
 * a faixa. Pesos são inteiros (experiment_variants.weight); peso 0 = variante fora do sorteio.
 */

export interface VarianteExperimento {
  id: string;
  nome: string;
  peso: number;
}

/**
 * FNV-1a 32 bits + finalizador (fmix32 do MurmurHash3), sem sinal. Estável entre
 * execuções e plataformas. O finalizador é necessário: sem ele o bit menos
 * significativo do FNV é só a paridade dos caracteres, o que correlaciona
 * experimentos diferentes (ids que diferem em 1 bit sorteiam sempre o oposto).
 */
export function hashEstavel(texto: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

const pesoValido = (v: VarianteExperimento): number =>
  Number.isFinite(v.peso) && v.peso > 0 ? Math.floor(v.peso) : 0;

/** Variantes que participam do sorteio, em ordem estável (por id) — independe da ordem de leitura. */
function variantesSorteaveis(
  variantes: readonly VarianteExperimento[]
): VarianteExperimento[] {
  return variantes
    .filter(v => pesoValido(v) > 0)
    .slice()
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/**
 * Variante do usuário no experimento, ou null se não há variante com peso positivo.
 * Respeita os pesos: com pesos 70/30, ~70% dos usuários caem na primeira faixa.
 */
export function escolherVariante(
  experimentoId: string,
  usuarioId: string,
  variantes: readonly VarianteExperimento[]
): VarianteExperimento | null {
  const faixas = variantesSorteaveis(variantes);
  if (faixas.length === 0) return null;
  const total = faixas.reduce((s, v) => s + pesoValido(v), 0);
  const posicao = hashEstavel(`${experimentoId}:${usuarioId}`) % total;
  let acumulado = 0;
  for (const v of faixas) {
    acumulado += pesoValido(v);
    if (posicao < acumulado) return v;
  }
  return faixas[faixas.length - 1] ?? null;
}

export interface LinhaDistribuicao {
  varianteId: string;
  nome: string;
  peso: number;
  /** Participação esperada (peso / soma dos pesos), em %. */
  esperadoPct: number;
  atribuidos: number;
  /** Participação real entre os atribuídos, em %. */
  realPct: number;
  /** realPct − esperadoPct, em pontos percentuais. */
  desvioPp: number;
}

export interface RelatorioDistribuicao {
  totalAtribuidos: number;
  linhas: LinhaDistribuicao[];
  /** Atribuições cuja variante não existe mais (ou tem peso 0) na lista informada. */
  orfas: number;
}

const arredondar1 = (v: number): number => Math.round(v * 10) / 10;

/**
 * Compara a distribuição real das atribuições (experiment_assignments) com a esperada pelos pesos.
 * Variantes com peso 0 aparecem, com esperado 0%, para não esconder atribuições antigas.
 */
export function resumirDistribuicao(
  variantes: readonly VarianteExperimento[],
  atribuicoes: readonly { variantId: string }[]
): RelatorioDistribuicao {
  const totalPeso = variantes.reduce((s, v) => s + pesoValido(v), 0);
  const contagem = new Map<string, number>();
  for (const a of atribuicoes)
    contagem.set(a.variantId, (contagem.get(a.variantId) ?? 0) + 1);

  const conhecidas = new Set(variantes.map(v => v.id));
  const orfas = atribuicoes.filter(a => !conhecidas.has(a.variantId)).length;
  const total = atribuicoes.length - orfas;

  const linhas = variantes.map(v => {
    const atribuidos = contagem.get(v.id) ?? 0;
    const esperadoPct =
      totalPeso > 0 ? arredondar1((pesoValido(v) / totalPeso) * 100) : 0;
    const realPct = total > 0 ? arredondar1((atribuidos / total) * 100) : 0;
    return {
      varianteId: v.id,
      nome: v.nome,
      peso: pesoValido(v),
      esperadoPct,
      atribuidos,
      realPct,
      desvioPp: arredondar1(realPct - esperadoPct),
    };
  });

  return { totalAtribuidos: total, linhas, orfas };
}
