/**
 * Quais padrões passaram a ser críticos nesta mineração.
 *
 * `confidence` é gravada de 0 a 100. A mineração apaga e regrava a tabela todo
 * dia, então alertar "linha nova" repetiria o mesmo e-mail diariamente: só vale
 * o par tipo+rótulo que ainda não era crítico antes.
 */
export const LIMIAR_CRITICO = 85;

type Padrao = Record<string, unknown>;

const critico = (p: Padrao) => Number(p.confidence) > LIMIAR_CRITICO;
const chave = (p: Padrao) => JSON.stringify([p.pattern_type, p.label]);

export function criticosNovos(
  anteriores: readonly Padrao[],
  atuais: readonly Padrao[],
): Padrao[] {
  const jaCriticos = new Set(anteriores.filter(critico).map(chave));
  return atuais.filter((p) => critico(p) && !jaCriticos.has(chave(p)));
}
