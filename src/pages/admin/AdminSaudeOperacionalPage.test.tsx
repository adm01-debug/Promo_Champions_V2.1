import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Linha = Record<string, unknown>;

const estado = vi.hoisted(() => ({
  tabelas: {} as Record<string, Linha[]>,
  erros: {} as Record<string, string>,
  rpcs: {} as Record<string, unknown>,
  rpcErros: {} as Record<string, string>,
  chamadasRpc: [] as Array<{ fn: string; args: unknown }>,
  escritas: [] as Array<{ tabela: string; op: string; payload?: unknown }>,
}));

const toast = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
}));

vi.mock('sonner', () => ({ toast }));
vi.mock('react-helmet-async', () => ({ Helmet: () => null }));
vi.mock('@/components/auth/ProtectedRoute', () => ({
  ProtectedRoute: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('@/integrations/supabase/client', () => {
  const make = (tabela: string) => {
    let op = 'select';
    let head = false;
    let payload: unknown;
    const q: Record<string, unknown> = {};
    const chain = () => q;
    const resultado = () => {
      const msg = estado.erros[tabela];
      if (msg) return { data: null, error: new Error(msg), count: null };
      const linhas = estado.tabelas[tabela] ?? [];
      return { data: head ? null : linhas, error: null, count: linhas.length };
    };
    Object.assign(q, {
      select: (_c?: string, opts?: { head?: boolean }) => {
        head = Boolean(opts?.head);
        return q;
      },
      insert: (p: unknown) => {
        op = 'insert';
        payload = p;
        return q;
      },
      update: (p: unknown) => {
        op = 'update';
        payload = p;
        return q;
      },
      delete: () => {
        op = 'delete';
        return q;
      },
      eq: chain,
      gte: chain,
      lt: chain,
      is: chain,
      order: chain,
      limit: chain,
      maybeSingle: () => {
        const r = resultado();
        return Promise.resolve({
          ...r,
          data: Array.isArray(r.data) ? (r.data[0] ?? null) : r.data,
        });
      },
      then: (resolve: (v: unknown) => unknown) => {
        if (op !== 'select') estado.escritas.push({ tabela, op, payload });
        return Promise.resolve(resultado()).then(resolve);
      },
    });
    return q;
  };
  return {
    supabase: {
      from: (tabela: string) => make(tabela),
      rpc: (fn: string, args: unknown) => {
        estado.chamadasRpc.push({ fn, args });
        const msg = estado.rpcErros[fn];
        if (msg) return Promise.resolve({ data: null, error: new Error(msg) });
        return Promise.resolve({ data: estado.rpcs[fn] ?? null, error: null });
      },
    },
  };
});

import AdminSaudeOperacionalPage from './AdminSaudeOperacionalPage';

const horasAtras = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AdminSaudeOperacionalPage />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

async function abrirAba(nome: string) {
  await userEvent.click(screen.getByRole('tab', { name: nome }));
}

describe('AdminSaudeOperacionalPage', () => {
  beforeEach(() => {
    estado.tabelas = {};
    estado.erros = {};
    estado.rpcs = {};
    estado.rpcErros = {};
    estado.chamadasRpc = [];
    estado.escritas = [];
    toast.success.mockReset();
    toast.error.mockReset();
    toast.warning.mockReset();
  });

  describe('Falhas de cron', () => {
    it('marca como crítico o job com 3 falhas em 24h e mostra a última execução com o nome do job', async () => {
      estado.tabelas.cron_failure_alerts = [1, 2, 3].map(i => ({
        id: `a${i}`,
        jobid: 7,
        jobname: 'sync-pedidos',
        start_time: horasAtras(i),
        status: 'failed',
        return_message: 'x',
        alerted_at: horasAtras(i),
        notified_admin_count: 2,
      }));
      estado.tabelas.cron_job_last_run = [
        { jobid: 7, last_start: horasAtras(1), updated_at: horasAtras(1) },
      ];
      estado.tabelas.cron_job_last_run_cursor = [
        { last_runid: 4242, updated_at: horasAtras(1) },
      ];
      estado.rpcs.fn_list_cron_jobs = [
        { jobid: 7, jobname: 'sync-pedidos', schedule: '*/5 * * * *', active: true },
      ];

      renderPage();

      expect(await screen.findByText('#4242')).toBeTruthy();
      expect(screen.getAllByText('sync-pedidos').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Crítico').length).toBeGreaterThan(0);
      expect(screen.getByText('*/5 * * * *')).toBeTruthy();
    });

    it('mostra o estado vazio sem falhas', async () => {
      renderPage();
      expect(
        await screen.findByText('Nenhuma falha de cron nos últimos 30 dias.')
      ).toBeTruthy();
    });

    it('mostra o erro quando a leitura dos alertas falha', async () => {
      estado.erros.cron_failure_alerts = 'permission denied';
      renderPage();
      expect(await screen.findByText(/Erro ao carregar: permission denied/)).toBeTruthy();
    });
  });

  describe('Transações do banco', () => {
    it('calcula a taxa de rollback entre snapshots', async () => {
      estado.tabelas.db_rollback_snapshots = [
        {
          captured_at: '2026-12-09T10:00:00.000Z',
          xact_commit: 1000,
          xact_rollback: 0,
          deadlocks: 0,
          temp_files: 0,
          temp_bytes: 0,
        },
        {
          captured_at: '2026-12-09T10:05:00.000Z',
          xact_commit: 1800,
          xact_rollback: 200,
          deadlocks: 1,
          temp_files: 2,
          temp_bytes: 2048,
        },
      ];
      renderPage();
      await abrirAba('Transações do banco');
      expect((await screen.findAllByText('20%')).length).toBeGreaterThan(0);
      expect(screen.getAllByText('Crítico').length).toBeGreaterThan(0);
    });

    it('mostra vazio sem snapshots', async () => {
      renderPage();
      await abrirAba('Transações do banco');
      expect(
        await screen.findByText('Nenhum snapshot de transações na janela escolhida.')
      ).toBeTruthy();
    });

    it('mostra erro de leitura', async () => {
      estado.erros.db_rollback_snapshots = 'falhou';
      renderPage();
      await abrirAba('Transações do banco');
      expect(await screen.findByText(/Erro ao carregar: falhou/)).toBeTruthy();
    });
  });

  describe('Webhooks', () => {
    it('lista entrada, saída e uso do rate limit', async () => {
      estado.tabelas.webhook_inbound_log = [
        {
          id: 'w1',
          received_at: horasAtras(1),
          source: 'promogifts',
          event: 'order.created',
          correlation_key: null,
          outcome: 'error',
          http_status: 500,
          request_id: null,
          error_message: 'timeout no destino',
          payload_size: 10,
        },
      ];
      estado.tabelas.webhook_deliveries = [
        {
          id: 'l1',
          webhook_id: 'abcdef12-0000',
          event_type: 'sale.won',
          success: false,
          response_status: 502,
          error_message: 'bad gateway',
          attempts: 2,
          created_at: horasAtras(1),
          webhooks: { name: 'Parceiro X', url: 'https://x.test' },
        },
      ];
      estado.tabelas.webhook_dispatch_rate = [
        { subscription_id: 's1', dispatched_at: new Date().toISOString() },
      ];
      estado.tabelas.winloss_webhook_subscriptions = [
        { id: 's1', url: 'https://sub.test/hook', rate_limit_per_minute: 1 },
      ];

      renderPage();
      await abrirAba('Webhooks');

      expect(await screen.findByText('timeout no destino')).toBeTruthy();
      expect(await screen.findByText('Parceiro X')).toBeTruthy();
      expect(await screen.findByText('https://sub.test/hook')).toBeTruthy();
      expect(screen.getByText('100%')).toBeTruthy();
    });

    it('mostra vazio e erro por seção', async () => {
      estado.erros.webhook_deliveries = 'sem permissão';
      renderPage();
      await abrirAba('Webhooks');
      expect(
        await screen.findByText(
          'Nenhum webhook de entrada na janela e filtro escolhidos.'
        )
      ).toBeTruthy();
      expect(await screen.findByText(/Erro ao carregar: sem permissão/)).toBeTruthy();
    });
  });

  describe('Replay, migrações e DDL de rollback', () => {
    it('mostra a auditoria de replay', async () => {
      estado.tabelas.dead_letter_replay_audit = [
        {
          id: 'r1',
          job_id: '11111111-aaaa',
          performed_by: '22222222-bbbb',
          performed_role: 'admin',
          outcome: 'replayed',
          created_at: horasAtras(2),
        },
      ];
      renderPage();
      await abrirAba('Replay de dead-letter');
      expect(await screen.findByText('11111111')).toBeTruthy();
      expect(screen.getAllByText('Reprocessado').length).toBeGreaterThan(0);
    });

    it('mostra vazio de replay', async () => {
      renderPage();
      await abrirAba('Replay de dead-letter');
      expect(
        await screen.findByText(
          'Nenhum replay de dead-letter registrado na janela escolhida.'
        )
      ).toBeTruthy();
    });

    it('lista migrações e DDL de rollback', async () => {
      estado.tabelas.migration_log = [
        {
          id: 1,
          migration_name: '20261209_exemplo',
          executed_at: horasAtras(3),
          status: 'failed',
          notes: 'quebrou',
        },
      ];
      estado.tabelas.plan_rollback_ddl = [
        {
          id: 1,
          etapa: 2,
          object_type: 'function',
          object_name: 'public.foo',
          ddl: 'DROP FUNCTION public.foo();',
          captured_at: horasAtras(5),
        },
      ];
      renderPage();
      await abrirAba('Migrações');
      expect(await screen.findByText('20261209_exemplo')).toBeTruthy();
      expect(screen.getByText('failed')).toBeTruthy();
      expect(await screen.findByText('public.foo')).toBeTruthy();
      expect(screen.getByText('DROP FUNCTION public.foo();')).toBeTruthy();
    });

    it('mostra vazio de migrações e DDL', async () => {
      renderPage();
      await abrirAba('Migrações');
      expect(
        await screen.findByText('Nenhuma migração registrada em migration_log.')
      ).toBeTruthy();
      expect(await screen.findByText(/Nenhum DDL de rollback capturado/)).toBeTruthy();
    });
  });

  describe('Jobs internos permitidos', () => {
    it('lista a allowlist e inclui um job novo normalizado', async () => {
      estado.tabelas.internal_edge_job_allowlist = [
        { function_name: 'check-lead-sla', note: 'SLA', created_at: horasAtras(48) },
      ];
      renderPage();
      await abrirAba('Jobs internos permitidos');
      expect(await screen.findByText('check-lead-sla')).toBeTruthy();

      await userEvent.type(screen.getByLabelText('Nome da edge function'), '  Novo-Job ');
      await userEvent.click(screen.getByRole('button', { name: /Incluir/ }));
      await waitFor(() =>
        expect(estado.escritas).toContainEqual({
          tabela: 'internal_edge_job_allowlist',
          op: 'insert',
          payload: { function_name: 'novo-job', note: null },
        })
      );
    });

    it('recusa nome inválido sem chamar o banco', async () => {
      renderPage();
      await abrirAba('Jobs internos permitidos');
      await userEvent.type(
        await screen.findByLabelText('Nome da edge function'),
        'nome inválido'
      );
      await userEvent.click(screen.getByRole('button', { name: /Incluir/ }));
      expect(toast.error).toHaveBeenCalled();
      expect(estado.escritas).toHaveLength(0);
    });

    it('pede confirmação antes de remover', async () => {
      estado.tabelas.internal_edge_job_allowlist = [
        { function_name: 'check-lead-sla', note: null, created_at: horasAtras(48) },
      ];
      renderPage();
      await abrirAba('Jobs internos permitidos');
      await userEvent.click(
        await screen.findByRole('button', { name: 'Remover check-lead-sla' })
      );
      const dialogo = await screen.findByRole('alertdialog');
      expect(estado.escritas).toHaveLength(0);
      await userEvent.click(within(dialogo).getByRole('button', { name: 'Remover' }));
      await waitFor(() =>
        expect(estado.escritas).toContainEqual({
          tabela: 'internal_edge_job_allowlist',
          op: 'delete',
          payload: undefined,
        })
      );
    });

    it('mostra vazio', async () => {
      renderPage();
      await abrirAba('Jobs internos permitidos');
      expect(await screen.findByText('Nenhum job interno na allowlist.')).toBeTruthy();
    });
  });

  describe('Versões de entidade', () => {
    const ID = '11111111-1111-4111-8111-111111111111';

    async function consultar(tipo: string, id: string) {
      await abrirAba('Versões de entidade');
      await userEvent.type(screen.getByLabelText('Tipo da entidade'), tipo);
      await userEvent.type(screen.getByLabelText('ID da entidade (UUID)'), id);
      await userEvent.click(screen.getByRole('button', { name: /Consultar/ }));
    }

    it('lista versões, mostra o diff e restaura registro apagado após confirmar', async () => {
      estado.tabelas.entity_versions = [
        {
          id: 'v2',
          entity_type: 'clients',
          entity_id: ID,
          version_number: 2,
          data: { name: 'Beta', city: 'SP' },
          changed_by: null,
          changed_at: horasAtras(1),
          change_summary: 'editado',
        },
        {
          id: 'v1',
          entity_type: 'clients',
          entity_id: ID,
          version_number: 1,
          data: { name: 'Alfa', city: 'SP' },
          changed_by: null,
          changed_at: horasAtras(5),
          change_summary: null,
        },
      ];
      estado.tabelas.clients = [{ id: ID, deleted_at: horasAtras(1) }];

      renderPage();
      await consultar('clients', ID);

      expect((await screen.findAllByText('v2')).length).toBeGreaterThan(0);
      expect(screen.getByText('name')).toBeTruthy();
      expect(screen.getByText('Alfa')).toBeTruthy();
      expect(screen.getByText('Beta')).toBeTruthy();

      const botao = await screen.findByRole('button', { name: /Restaurar/ });
      await waitFor(() => expect((botao as HTMLButtonElement).disabled).toBe(false));
      await userEvent.click(botao);
      const dialogo = await screen.findByRole('alertdialog');
      expect(estado.chamadasRpc.find(c => c.fn === 'restore_record')).toBeUndefined();
      await userEvent.click(within(dialogo).getByRole('button', { name: 'Restaurar' }));
      await waitFor(() =>
        expect(estado.chamadasRpc).toContainEqual({
          fn: 'restore_record',
          args: { table_name: 'clients', record_id: ID },
        })
      );
    });

    it('bloqueia a restauração de registro ativo', async () => {
      estado.tabelas.entity_versions = [
        {
          id: 'v1',
          entity_type: 'clients',
          entity_id: ID,
          version_number: 1,
          data: {},
          changed_by: null,
          changed_at: horasAtras(5),
          change_summary: null,
        },
      ];
      estado.tabelas.clients = [{ id: ID, deleted_at: null }];
      renderPage();
      await consultar('clients', ID);
      const botao = await screen.findByRole('button', { name: /Restaurar/ });
      await waitFor(() => expect((botao as HTMLButtonElement).disabled).toBe(true));
    });

    it('não oferece restauração para tipo fora do guard da função', async () => {
      estado.tabelas.entity_versions = [
        {
          id: 'v1',
          entity_type: 'sales',
          entity_id: ID,
          version_number: 1,
          data: {},
          changed_by: null,
          changed_at: horasAtras(5),
          change_summary: null,
        },
      ];
      renderPage();
      await consultar('sales', ID);
      expect(
        await screen.findByText(/Restauração indisponível para “sales”/)
      ).toBeTruthy();
    });

    it('recusa UUID inválido', async () => {
      renderPage();
      await consultar('clients', 'abc');
      expect(toast.error).toHaveBeenCalledWith(
        'O ID da entidade precisa ser um UUID válido.'
      );
    });

    it('mostra vazio e erro da consulta', async () => {
      renderPage();
      await consultar('clients', ID);
      expect(
        await screen.findByText('Nenhuma versão encontrada para esse tipo e ID.')
      ).toBeTruthy();
    });

    it('mostra erro de leitura', async () => {
      estado.erros.entity_versions = 'sem acesso';
      renderPage();
      await consultar('clients', ID);
      expect(await screen.findByText(/Erro ao carregar: sem acesso/)).toBeTruthy();
    });
  });

  describe('Manutenção', () => {
    it('exige prévia, confirma e executa a limpeza de logs mostrando a contagem', async () => {
      estado.tabelas.error_logs = [{ id: 'e1' }, { id: 'e2' }];
      estado.rpcs.fn_admin_cleanup_stale_logs = [
        { table_name: 'error_logs', deleted_rows: 2 },
      ];

      renderPage();
      await abrirAba('Manutenção');

      const executar = screen.getAllByRole('button', {
        name: 'Executar limpeza',
      })[0] as HTMLButtonElement;
      expect(executar.disabled).toBe(true);

      await userEvent.click(
        screen.getAllByRole('button', { name: /Calcular prévia/ })[0]!
      );
      expect(await screen.findByText(/Prévia para 90 dias/)).toBeTruthy();
      await waitFor(() => expect(executar.disabled).toBe(false));

      await userEvent.click(executar);
      const dialogo = await screen.findByRole('alertdialog');
      await userEvent.click(within(dialogo).getByRole('button', { name: 'Apagar' }));

      await waitFor(() =>
        expect(estado.chamadasRpc).toContainEqual({
          fn: 'fn_admin_cleanup_stale_logs',
          args: { _days: 90 },
        })
      );
      expect(await screen.findByText('Resultado da última execução')).toBeTruthy();
      expect(toast.success).toHaveBeenCalledWith(
        expect.stringContaining('2 registro(s)')
      );
    });

    it('recusa dias abaixo do mínimo', async () => {
      renderPage();
      await abrirAba('Manutenção');
      const campo = document.getElementById('dias-logs') as HTMLInputElement;
      await userEvent.clear(campo);
      await userEvent.type(campo, '5');
      await userEvent.click(
        screen.getAllByRole('button', { name: /Calcular prévia/ })[0]!
      );
      expect(toast.error).toHaveBeenCalledWith('O mínimo permitido é 30 dias.');
    });

    it('avisa quando cleanup_old_records devolve 0 apesar da prévia', async () => {
      estado.tabelas.audit_log = [{ id: 'x' }];
      estado.tabelas.user_2fa_log = [];
      estado.tabelas.security_events = [];
      estado.rpcs.cleanup_old_records = 0;

      renderPage();
      await abrirAba('Manutenção');
      await userEvent.click(
        screen.getAllByRole('button', { name: /Calcular prévia/ })[1]!
      );
      expect(await screen.findByText(/Prévia: /)).toBeTruthy();
      const executar = screen.getAllByRole('button', { name: 'Executar limpeza' })[1]!;
      await waitFor(() => expect((executar as HTMLButtonElement).disabled).toBe(false));
      await userEvent.click(executar);
      await userEvent.click(
        within(await screen.findByRole('alertdialog')).getByRole('button', {
          name: 'Apagar',
        })
      );
      await waitFor(() => expect(toast.warning).toHaveBeenCalled());
    });

    it('arquiva atividades antigas depois da prévia', async () => {
      estado.tabelas.activities = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
      estado.rpcs.archive_old_activities = 3;

      renderPage();
      await abrirAba('Manutenção');
      await userEvent.click(
        screen.getAllByRole('button', { name: /Calcular prévia/ })[2]!
      );
      expect(await screen.findByText(/3/, { selector: 'strong' })).toBeTruthy();
      const arquivar = screen.getByRole('button', { name: 'Arquivar' });
      await waitFor(() => expect((arquivar as HTMLButtonElement).disabled).toBe(false));
      await userEvent.click(arquivar);
      await userEvent.click(
        within(await screen.findByRole('alertdialog')).getByRole('button', {
          name: 'Arquivar',
        })
      );
      await waitFor(() =>
        expect(estado.chamadasRpc).toContainEqual({
          fn: 'archive_old_activities',
          args: { p_days_old: 365 },
        })
      );
    });

    it('mostra o erro da função como toast', async () => {
      estado.tabelas.activities = [{ id: 'a' }];
      estado.rpcErros.archive_old_activities = 'sem permissão';
      renderPage();
      await abrirAba('Manutenção');
      await userEvent.click(
        screen.getAllByRole('button', { name: /Calcular prévia/ })[2]!
      );
      const arquivar = screen.getByRole('button', { name: 'Arquivar' });
      await waitFor(() => expect((arquivar as HTMLButtonElement).disabled).toBe(false));
      await userEvent.click(arquivar);
      await userEvent.click(
        within(await screen.findByRole('alertdialog')).getByRole('button', {
          name: 'Arquivar',
        })
      );
      await waitFor(() => expect(toast.error).toHaveBeenCalledWith('sem permissão'));
    });
  });
});
