import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

const exportToCSV = vi.fn();
vi.mock('@/utils/csvExport', () => ({
  exportToCSV: (...args: unknown[]) => exportToCSV(...args),
}));

import { ImprovementPlan } from './ImprovementPlan';

describe('ImprovementPlan — rodape do roadmap', () => {
  it('exporta as 10 etapas do plano em vez de um botao sem acao', async () => {
    render(<ImprovementPlan />);

    // O CTA antigo ("Iniciar Transformação Digital") nao tinha handler nenhum.
    expect(
      screen.queryByRole('button', { name: /iniciar transformação digital/i })
    ).toBeNull();

    await userEvent.click(
      screen.getByRole('button', { name: /exportar plano de ação/i })
    );

    expect(exportToCSV).toHaveBeenCalledTimes(1);
    const linhas = exportToCSV.mock.calls[0]?.[0] as Record<string, unknown>[];
    const arquivo = exportToCSV.mock.calls[0]?.[1] as string;
    expect(linhas).toHaveLength(10);
    expect(linhas[0]).toMatchObject({ Etapa: '01', Foco: 'Lead Discovery' });
    expect(Object.keys(linhas[0] ?? {})).toEqual([
      'Etapa',
      'Iniciativa',
      'Descricao',
      'Foco',
      'Impacto',
      'Esforco',
    ]);
    expect(arquivo).toMatch(/^plano-de-melhoria-\d{4}-\d{2}-\d{2}\.csv$/);
  });
});
