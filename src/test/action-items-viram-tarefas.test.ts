/**
 * Contrato do botão "Criar tarefas" do resumo de IA da gravação.
 *
 * A definição anterior de public.create_activities_from_action_items
 * (20261112190200_funcoes_activities_ignoram_soft_delete.sql:227-228) inseria
 * 'follow_up'::activity_type e 'pending'::activity_outcome — dois literais que
 * não existem nesses enums (supabase/schema.sql:142,152), então a RPC abortava
 * com 22P02 em runtime no primeiro action item. O conserto
 * (20261202180000_action_items_viram_tarefas.sql) move o INSERT para
 * public.tasks, onde 'follow_up' e 'pending' são valores válidos
 * (supabase/schema.sql:372,382).
 *
 * Parte 1: replay estático das migrations (mesmo padrão de
 * activities-soft-delete-functions.test.ts) — a ÚLTIMA migration que recria a
 * função vale como definição viva.
 * Parte 2: o hook precisa invalidar ['tasks'], senão a lista de tarefas não
 * mostra o que acabou de ser criado.
 */
import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = path.resolve(__dirname, '../../supabase/migrations');
const FN = 'create_activities_from_action_items';

/** Corpo ($$ … $$) da última definição de `fn` nas migrations, com o arquivo. */
function lastDefinition(fn: string): { file: string; body: string } {
  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter(f => f.endsWith('.sql'))
    .sort();
  const re = new RegExp(
    `CREATE\\s+OR\\s+REPLACE\\s+FUNCTION\\s+public\\.${fn}\\s*\\([\\s\\S]*?AS\\s+\\$\\$([\\s\\S]*?)\\$\\$`,
    'gi'
  );
  let found: { file: string; body: string } | null = null;
  for (const file of files) {
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
    for (const m of sql.matchAll(re)) found = { file, body: m[1]! };
  }
  if (!found) throw new Error(`nenhuma migration define public.${fn}`);
  return found;
}

describe(`${FN}: action item vira tarefa, não atividade`, () => {
  it('não usa mais os literais que estouravam 22P02', () => {
    const { file, body } = lastDefinition(FN);
    expect(body, `${file} ainda usa 'follow_up'::activity_type`).not.toMatch(
      /'follow_up'\s*::\s*activity_type/i
    );
    expect(body, `${file} ainda usa 'pending'::activity_outcome`).not.toMatch(
      /'pending'\s*::\s*activity_outcome/i
    );
  });

  it('insere em public.tasks com task_type/task_status válidos', () => {
    const { file, body } = lastDefinition(FN);
    expect(body, `${file} deveria inserir em public.tasks`).toMatch(
      /INSERT\s+INTO\s+public\.tasks\b/i
    );
    expect(body).toMatch(/'follow_up'\s*::\s*task_type/i);
    expect(body).toMatch(/'pending'\s*::\s*task_status/i);
    expect(body, `${file} não deveria mais inserir em public.activities`).not.toMatch(
      /INSERT\s+INTO\s+public\.activities\b/i
    );
  });

  it('mapeia a prioridade PT-BR da IA para task_priority', () => {
    const { body } = lastDefinition(FN);
    for (const [pt, en] of [
      ['alta', 'high'],
      ['média', 'medium'],
      ['baixa', 'low'],
    ] as const) {
      expect(body, `prioridade '${pt}' sem mapeamento`).toMatch(
        new RegExp(`'${pt}'\\s+THEN\\s+'${en}'\\s*::\\s*task_priority`, 'i')
      );
    }
  });

  it('mantém o contrato de soft delete nas leituras de activities', () => {
    const { file, body } = lastDefinition(FN);
    for (const read of [...body.matchAll(/FROM\s+public\.activities\b[^;)]*/gi)].map(
      m => m[0]
    )) {
      expect(read, `${FN} em ${file}`).toMatch(/deleted_at\s+IS\s+NULL/i);
    }
  });

  it('preserva nome, assinatura e grant mínimo da RPC usada pelo front', () => {
    const { file } = lastDefinition(FN);
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
    expect(sql).toMatch(
      new RegExp(
        `CREATE\\s+OR\\s+REPLACE\\s+FUNCTION\\s+public\\.${FN}\\s*\\(\\s*_recording_id\\s+uuid\\s*\\)\\s*RETURNS\\s+integer`,
        'i'
      )
    );
    expect(sql).toMatch(
      new RegExp(
        `GRANT\\s+EXECUTE\\s+ON\\s+FUNCTION\\s+public\\.${FN}\\(uuid\\)\\s+TO\\s+authenticated`,
        'i'
      )
    );
  });
});

const mocks = vi.hoisted(() => ({ rpc: vi.fn() }));
const toast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));

vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: mocks.rpc } }));
vi.mock('sonner', () => ({ toast }));

const { useCreateActivitiesFromSummary } =
  await import('@/hooks/conversational/useCreateActivitiesFromSummary');

describe('useCreateActivitiesFromSummary', () => {
  beforeEach(() => {
    mocks.rpc.mockReset();
    toast.success.mockReset();
    toast.error.mockReset();
  });

  function montar() {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidate = vi.spyOn(qc, 'invalidateQueries');
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client: qc }, children);
    const { result } = renderHook(() => useCreateActivitiesFromSummary(), { wrapper });
    return { result, invalidate };
  }

  it('invalida a lista de tarefas e avisa em tarefas, não em atividades', async () => {
    mocks.rpc.mockResolvedValue({ data: 2, error: null });
    const { result, invalidate } = montar();

    result.current.mutate('rec-1');

    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect(mocks.rpc).toHaveBeenCalledWith('create_activities_from_action_items', {
      _recording_id: 'rec-1',
    });
    const chaves = invalidate.mock.calls.map(c => JSON.stringify(c[0]?.queryKey));
    expect(chaves, 'onSuccess precisa invalidar ["tasks"]').toContain('["tasks"]');
    expect(toast.success.mock.calls[0]![0]).toMatch(/2 tarefa\(s\) de follow-up/);
  });

  it('com zero inseridos, fala de tarefas já existentes', async () => {
    mocks.rpc.mockResolvedValue({ data: 0, error: null });
    const { result } = montar();

    result.current.mutate('rec-1');

    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect(toast.success.mock.calls[0]![0]).toMatch(/Nenhuma nova tarefa/);
  });

  it('erro da RPC cai no toast de erro', async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: new Error('boom') });
    const { result } = montar();

    result.current.mutate('rec-1');

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Erro: boom'));
    expect(toast.success).not.toHaveBeenCalled();
  });
});
