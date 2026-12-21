import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { WorkflowRule } from '@/hooks/useWorkflowRules';

// A tela de /automacoes exibia contador de execucoes vindo de workflow_rules.
// Nenhuma linha do repositorio escreve executions_count/last_executed_at dessa
// tabela, entao o numero na tela nao tem lastro. Estes testes fixam que o
// contador saiu e que o aviso honesto entrou no lugar.
const regra: WorkflowRule = {
  id: 'regra-1',
  name: 'Cobrar deal parado',
  description: 'Cria tarefa quando o deal esfria',
  trigger_type: 'deal_stagnant',
  trigger_config: { days: 7 },
  action_type: 'create_task',
  action_config: {},
  is_active: true,
  salesperson_id: 'vendedor-1',
  // Valores propositalmente nao-zerados: se a tela ainda lesse essas colunas,
  // os numeros apareceriam e os testes falhariam.
  executions_count: 415,
  last_executed_at: '2026-08-15T12:00:00.000Z',
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
};

vi.mock('@/hooks/useWorkflowRules', async importOriginal => ({
  ...(await importOriginal<typeof import('@/hooks/useWorkflowRules')>()),
  useWorkflowRules: () => ({ data: [regra], isLoading: false }),
  useCreateWorkflowRule: () => ({ mutate: vi.fn(), isPending: false }),
  useToggleWorkflowRule: () => ({ mutate: vi.fn() }),
  useDeleteWorkflowRule: () => ({ mutate: vi.fn() }),
}));

import { WorkflowBuilder } from './WorkflowBuilder';

describe('WorkflowBuilder (/automacoes)', () => {
  it('nao exibe mais contador de execucoes nem data da ultima execucao', () => {
    render(<WorkflowBuilder />);

    // KPI do topo e rodape do card da regra.
    expect(screen.queryByText(/execuções/i)).not.toBeInTheDocument();
    expect(screen.queryByText('415')).not.toBeInTheDocument();
    expect(screen.queryByText(/415 execuções/i)).not.toBeInTheDocument();
  });

  it('avisa que a regra fica salva mas ainda nao e executada automaticamente', () => {
    render(<WorkflowBuilder />);

    expect(
      screen.getByText(/ainda não são executadas automaticamente/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/nenhum\s+gatilho desta tela dispara sozinho/i)
    ).toBeInTheDocument();
  });

  it('mantem a listagem e os indicadores que tem lastro', () => {
    render(<WorkflowBuilder />);

    expect(screen.getByText('Cobrar deal parado')).toBeInTheDocument();
    expect(screen.getByText('Total de Regras')).toBeInTheDocument();
    expect(screen.getByText('Ativas')).toBeInTheDocument();
  });
});
