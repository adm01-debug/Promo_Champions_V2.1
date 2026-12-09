/** Regras do registro de decisões de testes (public.ab_tests). Espelham os CHECKs da migration. */
export const DECISOES = ['adotar', 'descartar', 'repetir'] as const;
export type Decisao = (typeof DECISOES)[number];

export const ROTULO_DA_DECISAO: Record<Decisao, string> = {
  adotar: 'Adotar a variante vencedora',
  descartar: 'Descartar a mudança',
  repetir: 'Repetir o teste',
};

export const MIN_APRENDIZADO = 10;

export function validarNovoTeste(t: {
  title: string;
  hypothesis: string;
}): string | null {
  if (t.title.trim().length < 3) return 'Informe um título com pelo menos 3 caracteres.';
  if (t.hypothesis.trim().length < 10) return 'Descreva a hipótese (mín. 10 caracteres).';
  return null;
}

export function validarDecisao(d: {
  decision: string;
  learnings: string;
}): string | null {
  if (!(DECISOES as readonly string[]).includes(d.decision)) return 'Escolha a decisão.';
  if (d.learnings.trim().length < MIN_APRENDIZADO)
    return `Registre o aprendizado (mín. ${MIN_APRENDIZADO} caracteres).`;
  return null;
}

export function situacaoDoTeste(t: { decision: string | null }): 'aberto' | Decisao {
  return t.decision && (DECISOES as readonly string[]).includes(t.decision)
    ? (t.decision as Decisao)
    : 'aberto';
}
