import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';


const limite = vi.hoisted(() => ({ ligacoes: 0, idsPedidos: [] as string[] }));

vi.mock('@/hooks/sales/useLimiteDeLigacoes', () => ({
  useLimiteDeLigacoes: (ids: string[]) => {
    limite.idsPedidos = ids;
    return {
      limite: 2,
      ligacoesPorVenda: { 'sale-1': limite.ligacoes },
      isError: false,
    };
  },
}));

const estado = vi.hoisted(() => ({
  rpc: vi.fn(),
  regras: [] as unknown[],
}));

const estado = vi.hoisted(() => ({
  rpc: vi.fn(),
  regras: [] as unknown[],
  invoke: vi.fn(),
  toast: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => {
  const encadeado = () => {
    const q: Record<string, unknown> = {};
    Object.assign(q, {
      select: () => q,
      eq: () => q,
      update: () => q,
      insert: () => Promise.resolve({ data: null, error: null }),
      then: (ok: (v: unknown) => unknown) =>
        Promise.resolve({ data: estado.regras, error: null }).then(ok),
    });
    return q;
  };
  return {
    supabase: {
      from: () => encadeado(),
      functions: { invoke: estado.invoke },
      rpc: (...args: unknown[]) => {
        estado.rpc(...args);
        return Promise.resolve({ data: { acao: 'reagendada' }, error: null });
      },
      auth: { getUser: () => Promise.resolve({ data: { user: { id: 'u1' } } }) },
    },
  };
});

vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: estado.toast }) }));

vi.mock('@/hooks/useCadences', () => ({
  useTodaysCadenceTasks: () => ({
    data: [
      {
        id: 'task-1',
        task_type: 'manual',
        cadence_step: { action_type: 'call', title: 'Ligar para o cliente' },
        prospect_cadence: {
          id: 'pc-1',
          sale_id: 'sale-1',
          sale: { client_name: 'Cliente Teste' },
          cadence: { name: 'Cadência Teste' },
        },
      },
    ],
    isLoading: false,
  }),
  useCompleteCadenceTask: () => ({ mutate: vi.fn(), isPending: false }),
  useSkipCadenceTask: () => ({ mutate: vi.fn(), isPending: false }),
  useUpdateLeadStage: () => ({ mutateAsync: vi.fn() }),
}));

import { TodaysCadenceTasks } from './TodaysCadenceTasks';

function renderizar() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <TodaysCadenceTasks />
    </QueryClientProvider>
  );
}

describe('TodaysCadenceTasks — regra de desfecho "tentar novamente"', () => {
  beforeEach(() => {
    estado.rpc.mockClear();
    estado.regras = [];
  });

  it('executa a retentativa no banco em vez de só registrar log', async () => {
    // Regra configurada na tela: "Tentar em 4h (Max 3)".
    estado.regras = [
      {
        outcome: 'nao_atendeu',
        to_stage: '',
        next_action: 'retry',
        retry_delay_hours: 4,
        max_retries: 3,
        fallback_action: 'pause',
      },
    ];

    renderizar();

    await userEvent.click(screen.getByTitle('Concluir com nota'));
    await userEvent.click(
      await screen.findByRole('button', { name: /Concluir com Nota/i })
    );

    await waitFor(() =>
      expect(estado.rpc).toHaveBeenCalledWith('cadencia_reagendar_tentativa', {
        p_task_id: 'task-1',
        p_outcome: 'nao_atendeu',
      })
    );
  });

  it('não chama a retentativa quando a regra do desfecho é outra', async () => {
    estado.regras = [
      {
        outcome: 'nao_atendeu',
        to_stage: '',
        next_action: 'pause',
        retry_delay_hours: 4,
        max_retries: 3,
        fallback_action: null,
      },
    ];

    renderizar();

    await userEvent.click(screen.getByTitle('Concluir com nota'));
    await userEvent.click(
      await screen.findByRole('button', { name: /Concluir com Nota/i })
    );

    await waitFor(() => expect(estado.rpc).not.toHaveBeenCalled());
  });
});

describe('TodaysCadenceTasks — alerta push/e-mail da regra de desfecho', () => {
  const regra = { outcome: 'nao_atendeu', to_stage: '', next_action: 'next_step' };

  beforeEach(() => {
    estado.toast.mockClear();
    estado.invoke.mockReset();
    estado.invoke.mockResolvedValue({
      data: { ok: true, data: { enviado: false, motivo: 'fora_da_janela' } },
      error: null,
    });
  });

  async function concluirComNota() {
    renderizar();
    await userEvent.click(screen.getByTitle('Concluir com nota'));
    await userEvent.click(
      await screen.findByRole('button', { name: /Concluir com Nota/i })
    );
  }

  it('pede o envio só pela tarefa e avisa quando a janela barra', async () => {
    estado.regras = [{ ...regra, push_template_id: 'tp' }];

    await concluirComNota();

    await waitFor(() =>
      expect(estado.toast).toHaveBeenCalledWith({
        title: 'Alerta não enviado',
        description: 'Fora dos dias e horários da janela do template.',
      })
    );
    expect(estado.invoke).toHaveBeenCalledWith('send-cadence-alert', {
      body: { task_id: 'task-1' },
    });
  });

  it('não chama o envio quando a regra não tem template', async () => {
    estado.regras = [{ ...regra, push_template_id: null, email_template_id: null }];

    await concluirComNota();

    await waitFor(() =>
      expect(estado.toast).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Regra de Desfecho Aplicada' })
      )
    );
    expect(estado.invoke).not.toHaveBeenCalled();
  });
});
describe('TodaysCadenceTasks — limite de ligações por dia', () => {
  it('avisa na tarefa de ligação do lead que já atingiu o limite', () => {
    limite.ligacoes = 2;
    renderizar();
    expect(limite.idsPedidos).toEqual(['sale-1']);
    expect(screen.getByRole('alert')).toHaveTextContent('2 hoje, máximo de 2');
    expect(screen.getByRole('button', { name: /^Concluir$/ })).toBeEnabled();
  });
});
