import { createElement } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { allowConsoleWarn } from '@/test/consoleGuard';
import { ChurnPredictionPanel } from './ChurnPredictionPanel';
import { CompetencyRadar } from './CompetencyRadar';
import { paraOPainel } from './ChurnPredictionPanelConectado';
import type { ChurnPredictionItem } from './useChurnPrediction';

/**
 * O que estes testes protegem
 *
 * As duas telas abaixo mostravam massa fixa de exemplo como se fosse dado do
 * cliente: o painel de churn trazia 'Tech Solutions LTDA' com score 87 e o
 * radar trazia seis competências com notas literais. Em produção, na rota
 * /analytics, isso aparecia como risco de cliente real e como avaliação do
 * vendedor, porque `src/pages/Analytics.tsx` monta toda aba sem prop.
 *
 * Regressão que estes testes pegam: alguém reintroduzir um default inventado,
 * ou o estado vazio voltar a renderizar o gráfico com zero dado.
 */

const item = (over: Partial<ChurnPredictionItem> = {}): ChurnPredictionItem => ({
  clientId: 'c1',
  clientName: 'Cliente Um',
  riskScore: 70,
  riskLevel: 'high',
  factors: ['Sem atividade há mais de 90 dias'],
  suggestedActions: ['Ligar para reativar: mais de 90 dias sem interação'],
  lastActivity: '2026-01-01T00:00:00Z',
  daysSinceLastPurchase: 120,
  ...over,
});

describe('painel de churn sem massa inventada', () => {
  it('estado vazio em vez de cliente de exemplo', () => {
    render(createElement(ChurnPredictionPanel, { predictions: [] }));
    expect(screen.getByText(/nenhum cliente em risco de churn/i)).toBeInTheDocument();
    expect(screen.queryByText(/Tech Solutions/i)).not.toBeInTheDocument();
  });

  it('sem prop nenhuma também não inventa cliente', () => {
    render(createElement(ChurnPredictionPanel, {}));
    expect(screen.getByText(/nenhum cliente em risco de churn/i)).toBeInTheDocument();
    expect(screen.queryByText(/Tech Solutions/i)).not.toBeInTheDocument();
  });

  it('mostra o cliente medido quando existe risco', () => {
    render(createElement(ChurnPredictionPanel, { predictions: paraOPainel([item()]) }));
    expect(screen.getByText('Cliente Um')).toBeInTheDocument();
    expect(screen.getByText(/1 alto risco/)).toBeInTheDocument();
  });

  it('paraOPainel deixa fora risco baixo e cliente sem fator medido', () => {
    const saida = paraOPainel([
      item({ clientId: 'alto' }),
      item({ clientId: 'baixo', riskLevel: 'low' }),
      item({ clientId: 'sem-fator', factors: [] }),
    ]);
    expect(saida.map(p => p.clientId)).toEqual(['alto']);
  });

  it('paraOPainel carrega as ações sugeridas medidas, não texto genérico', () => {
    const saida = paraOPainel([item()]);
    expect(saida).toHaveLength(1);
    expect(saida[0]).toEqual({
      clientId: 'c1',
      displayName: 'Cliente Um',
      riskScore: 70,
      riskLevel: 'high',
      daysSinceLastPurchase: 120,
      factors: ['Sem atividade há mais de 90 dias'],
      suggestedActions: ['Ligar para reativar: mais de 90 dias sem interação'],
    });
  });
});

describe('radar de competências sem notas inventadas', () => {
  it('estado vazio em vez das seis competências literais', () => {
    render(createElement(CompetencyRadar, { data: [] }));
    expect(screen.getByText(/nenhuma competência medida/i)).toBeInTheDocument();
    expect(screen.queryByText(/72%/)).not.toBeInTheDocument();
  });

  it('sem prop nenhuma também não inventa competência', () => {
    render(createElement(CompetencyRadar, {}));
    expect(screen.getByText(/nenhuma competência medida/i)).toBeInTheDocument();
  });

  it('mostra a competência medida quando existe', () => {
    // O ResponsiveContainer do recharts avisa sobre largura/altura 0 no jsdom;
    // é do ambiente de teste, não do componente.
    allowConsoleWarn(/width\(0\) and height\(0\)/);
    render(
      createElement(CompetencyRadar, {
        data: [{ area: 'Prospecção', value: 40, maxValue: 100 }],
      })
    );
    expect(screen.getByText(/40% média/)).toBeInTheDocument();
    expect(screen.queryByText(/nenhuma competência medida/i)).not.toBeInTheDocument();
  });
});
