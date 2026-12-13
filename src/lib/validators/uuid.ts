/**
 * Formato canônico de UUID (8-4-4-4-12).
 *
 * Etapa 115 (A-82): o id de rota era interpolado cru em filtro PostgREST
 * (`.or('salesperson_id.eq.' + id)`). Validar o formato antes de montar o
 * filtro fecha a injeção de operador — um valor como `x,salesperson_id.neq.x`
 * deixava de ser dado e passava a ser sintaxe.
 *
 * Aceita qualquer versão/variante (não só v4): o objetivo aqui é formato, não
 * versão — um UUID nil ou v7 também é id legítimo.
 */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_RE.test(value.trim());
}
