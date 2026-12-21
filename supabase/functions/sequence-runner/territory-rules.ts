// Regras de follow-up por vendedor (Configurações → Regras de Follow-up,
// src/components/settings/FollowUpTerritoryRules.tsx). O gestor cadastra um
// template de WhatsApp por vendedor e a tela confirma a gravação, mas até aqui
// nenhum envio consultava a tabela: o runner usava sempre o template do passo
// da sequência. Estas funções isolam a decisão de precedência para que ela
// possa ser testada sem banco.

export interface FollowUpTerritoryRule {
  /** auth.users(id) do dono da sequência; null = regra só de território. */
  salesperson_id: string | null;
  /** follow_up_templates(id) — precisa virar nome antes de ir ao provedor. */
  whatsapp_template_id: string | null;
  priority: number | null;
  created_at?: string | null;
}

/**
 * Para cada vendedor, o template da regra de maior prioridade (empate: a mais
 * recente vence, para a decisão não depender da ordem que o banco devolveu).
 *
 * Regras sem `salesperson_id` ficam de fora de propósito: nenhuma tabela do
 * schema carrega o território do contato (`territory` só existe em
 * follow_up_territory_rules), então não há com o que casá-las sem inventar o
 * dado.
 */
export function pickRuleTemplateIdByOwner(
  rules: readonly FollowUpTerritoryRule[],
): Map<string, string> {
  const best = new Map<
    string,
    { templateId: string; priority: number; createdAt: string }
  >();

  for (const rule of rules) {
    const owner = rule.salesperson_id;
    const templateId = rule.whatsapp_template_id;
    if (!owner || !templateId) continue;

    const candidate = {
      templateId,
      priority: rule.priority ?? 0,
      createdAt: rule.created_at ?? "",
    };
    const current = best.get(owner);
    if (
      !current ||
      candidate.priority > current.priority ||
      (candidate.priority === current.priority &&
        candidate.createdAt > current.createdAt)
    ) {
      best.set(owner, candidate);
    }
  }

  const resolved = new Map<string, string>();
  for (const [owner, rule] of best) resolved.set(owner, rule.templateId);
  return resolved;
}

/**
 * Precedência do template de WhatsApp: a regra do vendedor vence o template do
 * passo da sequência; sem regra, o passo continua valendo.
 */
export function resolveWhatsappTemplate(
  ruleTemplateName: string | null | undefined,
  stepTemplateName: string | null | undefined,
): string | undefined {
  return ruleTemplateName ?? stepTemplateName ?? undefined;
}
