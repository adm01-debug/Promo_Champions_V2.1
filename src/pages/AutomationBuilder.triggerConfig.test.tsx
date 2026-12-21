import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HelmetProvider } from 'react-helmet-async';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { allowConsoleError, allowConsoleWarn } from '@/test/consoleGuard';
import type { AutomationWorkflow } from '@/hooks/automation/useAutomationWorkflows';

/**
 * O que este teste protege
 *
 * O diálogo de /workflow-builder gravava gatilho de tempo sem o parâmetro que o
 * define: "Agendado (cron)" entrava no banco sem horário e "Sem atividade por X
 * dias" sem o X, porque a tela nunca preenchia `trigger_config` — a coluna
 * existe com default '{}' (supabase/schema.sql:542) e o hook já a enviava nas
 * duas mutations (useAutomationWorkflows.ts:95 e :133). Regra assim é
 * inexecutável por falta de dado, não por falta de motor.
 *
 * Regressão que estes testes pegam: o campo sumir da tela, o valor parar de
 * chegar em `trigger_config`, editar uma regra apagar o parâmetro já gravado, ou
 * valor inválido (dias zero/negativo, cron malformado) voltar a salvar.
 */

// Radix (Select e Dialog) usa estas APIs de ponteiro, ausentes no jsdom.
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.releasePointerCapture = () => {};
  Element.prototype.scrollIntoView = () => {};
}

const criarMutate = vi.fn();
const atualizarMutate = vi.fn();
let workflows: AutomationWorkflow[] = [];

const regra = (over: Partial<AutomationWorkflow> = {}): AutomationWorkflow => ({
  id: 'wf-1',
  name: 'Cutucar venda parada',
  description: null,
  trigger_type: 'no_activity_days',
  trigger_config: { days: 21 },
  conditions: [],
  actions: [{ type: 'create_task', params: { title: 'Ligar' } }],
  is_active: true,
  run_count: 0,
  last_run_at: null,
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
  ...over,
});

vi.mock('@/hooks/automation/useAutomationWorkflows', () => ({
  useAutomationWorkflows: () => ({ data: workflows, isLoading: false }),
  useWorkflowRuns: () => ({ data: [] }),
  useCreateWorkflow: () => ({ mutate: criarMutate, isPending: false }),
  useUpdateWorkflow: () => ({ mutate: atualizarMutate, isPending: false }),
  useDeleteWorkflow: () => ({ mutate: vi.fn(), isPending: false }),
  useToggleWorkflow: () => ({ mutate: vi.fn(), isPending: false }),
  useExecuteWorkflow: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock('@/hooks/sales/useSalespeopleList', () => ({
  useSalespeopleList: () => ({ data: [], isLoading: false, error: null }),
}));

vi.mock('@/hooks/sales/useSalesData', () => ({
  useSalesData: () => ({ data: [], isLoading: false, error: null }),
}));

const { default: AutomationBuilder } = await import('./AutomationBuilder');

const montar = () =>
  render(
    <HelmetProvider>
      <AutomationBuilder />
    </HelmetProvider>
  );

/**
 * Ruído de console herdado do `main`, fora do escopo desta correção: o diálogo da
 * página não tem DialogDescription e o cartão da lista aninha o Switch dentro de
 * um <button>. Declarado para que a guarda de console reprove só o que for novo.
 */
const liberarRuidoHerdado = () => {
  allowConsoleWarn(/Missing `Description`|aria-describedby/);
  allowConsoleError(/Missing `Description`|aria-describedby|nested|descendant of/);
};

/** Escolhe um gatilho no Select do diálogo. */
const escolherGatilho = async (rotulo: string) => {
  await userEvent.click(screen.getByRole('combobox', { name: 'Gatilho' }));
  await userEvent.click(await screen.findByRole('option', { name: rotulo }));
};

/** Preenche nome e adiciona uma ação, o mínimo que o botão de salvar exige. */
const preencherOMinimo = async (nome: string) => {
  // Label "Nome *" não tem htmlFor no main; o campo de nome é o primeiro textbox do diálogo.
  const [campoNome] = screen.getAllByRole('textbox');
  if (!campoNome) throw new Error('Campo de nome não encontrado no diálogo.');
  await userEvent.type(campoNome, nome);
  await userEvent.type(screen.getByPlaceholderText('Título / parâmetro'), 'Ligar');
  await userEvent.click(screen.getByRole('button', { name: 'Add' }));
};

beforeEach(() => {
  criarMutate.mockClear();
  atualizarMutate.mockClear();
  workflows = [];
});

describe('AutomationBuilder: parâmetro do gatilho de tempo', () => {
  it('(a) só mostra o campo nos gatilhos de tempo', async () => {
    liberarRuidoHerdado();
    montar();
    await userEvent.click(screen.getByRole('button', { name: /Novo Workflow/ }));

    // "Disparo manual" é o padrão do formulário e não tem parâmetro de tempo.
    expect(screen.queryByLabelText(/Horário \(expressão cron\)/)).toBeNull();
    expect(screen.queryByLabelText(/Dias sem atividade/)).toBeNull();

    await escolherGatilho('Agendado (cron)');
    expect(screen.getByLabelText(/Horário \(expressão cron\)/)).toHaveValue('0 9 * * *');

    await escolherGatilho('Sem atividade por X dias');
    expect(screen.queryByLabelText(/Horário \(expressão cron\)/)).toBeNull();
    expect(screen.getByLabelText(/Dias sem atividade/)).toHaveValue('7');
  });

  it('(b) o valor digitado chega em trigger_config na criação', async () => {
    liberarRuidoHerdado();
    montar();
    await userEvent.click(screen.getByRole('button', { name: /Novo Workflow/ }));
    await preencherOMinimo('Cutucar venda parada');

    await escolherGatilho('Sem atividade por X dias');
    const campo = screen.getByLabelText(/Dias sem atividade/);
    await userEvent.clear(campo);
    await userEvent.type(campo, '10');

    await userEvent.click(screen.getByRole('button', { name: 'Criar Workflow' }));

    expect(criarMutate).toHaveBeenCalledTimes(1);
    expect(criarMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        trigger_type: 'no_activity_days',
        trigger_config: { days: 10 },
      }),
      expect.anything()
    );
  });

  it('(b) gatilho agendado grava a expressão cron', async () => {
    liberarRuidoHerdado();
    montar();
    await userEvent.click(screen.getByRole('button', { name: /Novo Workflow/ }));
    await preencherOMinimo('Resumo diário');

    await escolherGatilho('Agendado (cron)');
    const campo = screen.getByLabelText(/Horário \(expressão cron\)/);
    await userEvent.clear(campo);
    await userEvent.type(campo, '30 7 * * 1-5');

    await userEvent.click(screen.getByRole('button', { name: 'Criar Workflow' }));

    expect(criarMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        trigger_type: 'scheduled',
        trigger_config: { cron: '30 7 * * 1-5' },
      }),
      expect.anything()
    );
  });

  it('(c) editar uma regra existente preserva o parâmetro gravado', async () => {
    liberarRuidoHerdado();
    workflows = [regra()];
    montar();

    await userEvent.click(screen.getByRole('button', { name: /Cutucar venda parada/ }));
    await userEvent.click(screen.getByRole('button', { name: /Editar/ }));

    expect(screen.getByLabelText(/Dias sem atividade/)).toHaveValue('21');

    await userEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    expect(atualizarMutate).toHaveBeenCalledTimes(1);
    expect(atualizarMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'wf-1',
        trigger_type: 'no_activity_days',
        trigger_config: { days: 21 },
      }),
      expect.anything()
    );
  });

  it('(c) regra gravada sem parâmetro abre no padrão visível, sem quebrar', async () => {
    liberarRuidoHerdado();
    // As 'scheduled' que já existem no banco têm trigger_config '{}' porque a
    // tela nunca gravou o horário.
    workflows = [regra({ trigger_type: 'scheduled', trigger_config: {} })];
    montar();

    await userEvent.click(screen.getByRole('button', { name: /Cutucar venda parada/ }));
    await userEvent.click(screen.getByRole('button', { name: /Editar/ }));

    expect(screen.getByLabelText(/Horário \(expressão cron\)/)).toHaveValue('0 9 * * *');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(atualizarMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        trigger_config: { cron: '0 9 * * *' },
      }),
      expect.anything()
    );
  });

  it('(d) valor inválido mostra o erro na tela e não salva', async () => {
    liberarRuidoHerdado();
    montar();
    await userEvent.click(screen.getByRole('button', { name: /Novo Workflow/ }));
    await preencherOMinimo('Cutucar venda parada');

    await escolherGatilho('Sem atividade por X dias');
    const campo = screen.getByLabelText(/Dias sem atividade/);
    await userEvent.clear(campo);
    await userEvent.type(campo, '0');

    expect(
      screen.getByText('Dias sem atividade: informe um número inteiro maior que zero.')
    ).toBeInTheDocument();

    const salvar = screen.getByRole('button', { name: 'Criar Workflow' });
    expect(salvar).toBeDisabled();
    await userEvent.click(salvar);
    expect(criarMutate).not.toHaveBeenCalled();
  });

  it('(d) cron malformado também não salva', async () => {
    liberarRuidoHerdado();
    montar();
    await userEvent.click(screen.getByRole('button', { name: /Novo Workflow/ }));
    await preencherOMinimo('Resumo diário');

    await escolherGatilho('Agendado (cron)');
    const campo = screen.getByLabelText(/Horário \(expressão cron\)/);
    await userEvent.clear(campo);
    await userEvent.type(campo, 'todo dia de manhã');

    expect(
      screen.getByText('Expressão cron inválida: use cinco campos, como "0 9 * * 1-5".')
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Criar Workflow' })).toBeDisabled();
    expect(criarMutate).not.toHaveBeenCalled();
  });
});
