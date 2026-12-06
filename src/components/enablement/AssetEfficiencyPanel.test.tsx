import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  retorno: {
    isLoading: false,
    error: null as unknown,
    resumo: {
      materiais: [] as Record<string, unknown>[],
      negociosInfluenciados: 0,
      receitaInfluenciada: 0,
      materiaisComUso: 0,
    },
    totalDeMateriais: 0,
    materiaisConsultados: 0,
  },
}));

vi.mock('@/hooks/sales/useAssetsEfficiency', () => ({
  LIMITE_DE_MATERIAIS: 20,
  mensagemDeErro: () => 'Você não tem permissão para ver a eficiência dos materiais.',
  useAssetsEfficiency: () => estado.retorno,
}));

const { AssetEfficiencyPanel } = await import('./AssetEfficiencyPanel');

describe('AssetEfficiencyPanel', () => {
  it('mostra estado vazio em vez de número inventado quando não há uso', () => {
    estado.retorno = {
      isLoading: false,
      error: null,
      resumo: {
        materiais: [],
        negociosInfluenciados: 0,
        receitaInfluenciada: 0,
        materiaisComUso: 0,
      },
      totalDeMateriais: 3,
      materiaisConsultados: 3,
    };
    render(<AssetEfficiencyPanel assets={[]} />);

    expect(screen.getByText('Nenhum uso de material registrado ainda.')).toBeTruthy();
    expect(screen.queryByText('88%')).toBeNull();
    expect(screen.queryByText('R$ 4.2M')).toBeNull();
    expect(screen.getByText('Negócios influenciados')).toBeTruthy();
  });

  it('mostra os números reais do material', () => {
    estado.retorno = {
      isLoading: false,
      error: null,
      resumo: {
        materiais: [
          {
            assetId: 'a1',
            titulo: 'Case Acme',
            categoria: 'case',
            visualizacoes: 4,
            negociosInfluenciados: 2,
            taxaDeGanhoPct: 50,
            receitaInfluenciada: 12000,
          },
        ],
        negociosInfluenciados: 2,
        receitaInfluenciada: 12000,
        materiaisComUso: 1,
      },
      totalDeMateriais: 1,
      materiaisConsultados: 1,
    };
    render(<AssetEfficiencyPanel assets={[]} />);

    expect(screen.getByText('Case Acme')).toBeTruthy();
    expect(screen.getByText('50.0%')).toBeTruthy();
    expect(screen.getByText('4 uso(s) registrado(s)')).toBeTruthy();
    expect(screen.queryByText(/Calculando ROI em tempo real/)).toBeNull();
    expect(screen.queryByText(/Ciclo acelerado em 4 dias/)).toBeNull();
  });

  it('mostra a mensagem de erro em vez de zeros', () => {
    estado.retorno = {
      isLoading: false,
      error: { message: 'permission denied' },
      resumo: {
        materiais: [],
        negociosInfluenciados: 0,
        receitaInfluenciada: 0,
        materiaisComUso: 0,
      },
      totalDeMateriais: 1,
      materiaisConsultados: 1,
    };
    render(<AssetEfficiencyPanel assets={[]} />);

    expect(screen.getByText(/não tem permissão/i)).toBeTruthy();
    expect(screen.queryByText('Negócios influenciados')).toBeNull();
  });
});
