import { isUuid } from '@/lib/validators/uuid';

export type AcessoPainelVendedor = 'ok' | 'id-invalido' | 'sem-acesso';

/**
 * Decisão de acesso ao painel `/vendedor/:id` (etapa 115 / A-82).
 *
 * A rota nasceu apenas "autenticada", então qualquer usuário logado abria o
 * painel financeiro de qualquer vendedor — e o feed de vitórias dava o link a
 * todos os papéis. Regra: admin/gestor abrem qualquer painel; os demais abrem
 * somente o próprio. O id precisa ser UUID antes de virar filtro de API.
 */
export function decidirAcessoPainelVendedor(params: {
  id: string | null | undefined;
  meuSalespersonId: string | null | undefined;
  isAdminOrManager: boolean;
}): AcessoPainelVendedor {
  if (!isUuid(params.id)) return 'id-invalido';
  if (params.isAdminOrManager) return 'ok';
  if (params.meuSalespersonId && params.meuSalespersonId === params.id) return 'ok';
  return 'sem-acesso';
}
