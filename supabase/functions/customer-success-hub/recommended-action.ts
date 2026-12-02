/**
 * Ação recomendada da conta no Customer Success.
 *
 * Módulo próprio, e não dentro do index.ts, porque o index chama `Deno.serve`
 * no carregamento: importar o index num teste subiria um servidor. Mesmo
 * padrão de winloss-webhook-drain/contract.ts e recompute-stage-baselines/
 * janela.ts.
 */

/**
 * Ação recomendada da conta, a partir do que foi medido.
 *
 * Cada frase cita os números desta conta: dias desde a última atividade
 * (`account_activities`, ou `accounts.updated_at` quando não há atividade) e o
 * `account_score`. Não há IA aqui, e o rótulo na tela também não promete uma.
 */
export function recommendedAction(input: {
  churnRisk: 'low' | 'medium' | 'high' | 'critical';
  daysSince: number;
  score: number;
  expansionPotential: number;
}): string {
  const { churnRisk, daysSince, score, expansionPotential } = input;
  const dias = daysSince === 1 ? '1 dia' : `${daysSince} dias`;

  if (churnRisk === 'critical') {
    return `Contato imediato do gestor: ${dias} sem atividade e score ${score}/100.`;
  }
  if (churnRisk === 'high') {
    return `Ligar esta semana: ${dias} sem atividade, score ${score}/100.`;
  }
  if (churnRisk === 'medium') {
    return `Agendar contato: ${dias} sem atividade.`;
  }
  if (expansionPotential > 70) {
    return `Conta saudável (${dias} sem atividade): avaliar expansão.`;
  }
  return `Manter cadência regular: ${dias} sem atividade.`;
}
