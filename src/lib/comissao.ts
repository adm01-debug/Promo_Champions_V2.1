/**
 * Comissão de 4% para todos (decisão do dono, 25/12/2026). O percentual por
 * pessoa e por cargo é gerido no Departamento Pessoal; até ele chegar ao
 * Champions (docs/contratos/comissao-do-dp.md), banco e telas usam este padrão.
 * Nunca cair em `salespeople.commission_rate`, digitado à mão.
 */
export const COMISSAO_PADRAO_PCT = 4;

export const AVISO_COMISSAO_DP =
  'A comissão é definida no Departamento Pessoal. Enquanto a integração não estiver ligada, vale 4% para todos.';
