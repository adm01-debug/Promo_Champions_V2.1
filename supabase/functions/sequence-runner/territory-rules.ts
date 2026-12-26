// Regras de follow-up por vendedor e por território (Configurações → Regras de
// Follow-up, src/components/settings/FollowUpTerritoryRules.tsx). Estas funções
// isolam a decisão de precedência para que ela possa ser testada sem banco.
//
// O território do contato é o do negócio (sales.territory_id → territories.name);
// o da regra é o nome gravado em follow_up_territory_rules.territory.

export interface FollowUpTerritoryRule {
  /** Nome do território; vazio/null = qualquer território. */
  territory: string | null;
  /** auth.users(id) do dono da sequência; null = "Todos". */
  salesperson_id: string | null;
  /** follow_up_templates(id) — precisa virar nome antes de ir ao provedor. */
  whatsapp_template_id: string | null;
  priority: number | null;
  created_at?: string | null;
}

function normalizar(valor: string | null | undefined): string {
  return (valor ?? "").trim().toLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/**
 * Template da regra que vale para este envio, ou null. Vence a maior prioridade;
 * depois a mais específica (vendedor+território, vendedor, território); depois a
 * mais recente, para não depender da ordem que o banco devolveu.
 *
 * Regra sem vendedor e sem território é ignorada: a tela não a cria, e ela só
 * surge quando o usuário de uma regra por vendedor é apagado (FK SET NULL) —
 * não pode virar regra para a empresa inteira.
 */
export function pickRuleTemplateId(
  rules: readonly FollowUpTerritoryRule[],
  envio: { ownerId: string; territory: string | null | undefined },
): string | null {
  const territorioDoContato = normalizar(envio.territory);
  let best:
    | {
      templateId: string;
      priority: number;
      especificidade: number;
      createdAt: string;
    }
    | null = null;

  for (const rule of rules) {
    const templateId = rule.whatsapp_template_id;
    const territorio = normalizar(rule.territory);
    if (!templateId || (!rule.salesperson_id && !territorio)) continue;
    if (rule.salesperson_id && rule.salesperson_id !== envio.ownerId) continue;
    if (territorio && territorio !== territorioDoContato) continue;

    const candidate = {
      templateId,
      priority: rule.priority ?? 0,
      especificidade: (rule.salesperson_id ? 2 : 0) + (territorio ? 1 : 0),
      createdAt: rule.created_at ?? "",
    };
    const diferenca = best
      ? candidate.priority - best.priority ||
        candidate.especificidade - best.especificidade ||
        candidate.createdAt.localeCompare(best.createdAt)
      : 1;
    if (diferenca > 0) best = candidate;
  }

  return best?.templateId ?? null;
}

/**
 * Precedência do template de WhatsApp: a regra de follow-up vence o template do
 * passo da sequência; sem regra, o passo continua valendo.
 */
export function resolveWhatsappTemplate(
  ruleTemplateName: string | null | undefined,
  stepTemplateName: string | null | undefined,
): string | undefined {
  return ruleTemplateName ?? stepTemplateName ?? undefined;
}
