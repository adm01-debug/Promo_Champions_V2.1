import { useState } from 'react';

export interface MotivoDePerdaPendente {
  id: string;
  nome: string;
  notes?: string | null;
  /** Versão do deal na tela, enviada como p_expected_version na transição. */
  expectedVersion?: number;
}

/**
 * Negócio que acabou de ir para "Perdido" e ainda não tem motivo.
 *
 * Até aqui, arrastar o cartão para "Perdido" chamava transition_sale_status e
 * mais nada: nenhuma tela do sistema perguntava o motivo. Medido em produção em
 * 02/12/2026 — 275 vendas perdidas, ZERO com loss_reason, competitor_name ou
 * notes — e por isso as 500 linhas de win_loss_analyses são todas o literal de
 * fallback ("Não informado"/"Não classificado"), deixando o módulo de win/loss
 * inteiro sem o que mostrar.
 */
export const useMotivoDePerda = () => useState<MotivoDePerdaPendente | null>(null);
