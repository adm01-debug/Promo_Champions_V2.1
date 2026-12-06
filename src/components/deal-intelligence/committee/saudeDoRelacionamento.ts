/**
 * Indicadores do mapa de influencia do comite de compra, calculados dos
 * stakeholders gravados em `deal_stakeholders`.
 *
 * Antes o painel trazia dois blocos de maquete: o "Blind Spot Analysis"
 * afirmava sempre "Nenhuma interacao direta via email nos ultimos 12 dias"
 * (numero fixo, sem olhar `last_interaction_at`, e sem haver dado por canal
 * no schema), e o resumo do rodape dizia "Champion Ativo / Influencia
 * Critica" e "Risco de Perda / Detrator na DMU" mesmo em comite sem nenhum
 * champion e sem nenhum detrator.
 */

export interface StakeholderParaSaude {
  dmu_role: string;
  sentiment: string;
  influence_level: string;
  last_interaction_at: string | null;
}

/** Dias cheios desde a ultima interacao registrada; null sem registro valido. */
export function diasDesdeInteracao(
  stakeholder: Pick<StakeholderParaSaude, 'last_interaction_at'>,
  agora: Date
): number | null {
  if (!stakeholder.last_interaction_at) return null;
  const quando = new Date(stakeholder.last_interaction_at).getTime();
  if (!Number.isFinite(quando)) return null;
  const diferenca = agora.getTime() - quando;
  if (diferenca < 0) return null;
  return Math.floor(diferenca / 86_400_000);
}

/** Frase da ultima interacao, com o primeiro nome do stakeholder. */
export function textoDaUltimaInteracao(
  stakeholder: Pick<StakeholderParaSaude, 'last_interaction_at'> & { name: string },
  agora: Date
): string {
  const primeiroNome = stakeholder.name.split(' ')[0] || stakeholder.name;
  const dias = diasDesdeInteracao(stakeholder, agora);

  if (dias === null) {
    return `Nenhuma interação registrada com ${primeiroNome}.`;
  }
  if (dias === 0) {
    return `Última interação com ${primeiroNome} registrada hoje.`;
  }
  if (dias === 1) {
    return `Última interação com ${primeiroNome} há 1 dia.`;
  }
  return `Última interação com ${primeiroNome} há ${dias} dias.`;
}

export interface ResumoDoComite {
  total: number;
  champions: number;
  detratores: number;
  influenciaAlta: number;
}

/** Contagem do comite por papel, sentimento e influencia. */
export function resumoDoComite(stakeholders: StakeholderParaSaude[]): ResumoDoComite {
  return {
    total: stakeholders.length,
    champions: stakeholders.filter(s => s.dmu_role === 'champion').length,
    detratores: stakeholders.filter(
      s => s.sentiment === 'negative' || s.dmu_role === 'blocker'
    ).length,
    influenciaAlta: stakeholders.filter(s => s.influence_level === 'high').length,
  };
}
