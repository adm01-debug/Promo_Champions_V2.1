import { render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  respostas: {} as Record<string, { data: unknown; error: { message: string } | null }>,
}));

vi.mock('@/integrations/supabase/client', async () => {
  const { criarClienteMock } = await import('@/test/supabaseTabelasMock');
  return {
    supabase: { from: (t: string) => criarClienteMock(estado.respostas).from(t) },
  };
});

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

vi.mock('./RuleAuditLogs', () => ({ RuleAuditLogs: () => null }));

import { toast } from 'sonner';
import { CadenceOutcomeConfig } from './CadenceOutcomeConfig';

describe('CadenceOutcomeConfig', () => {
  beforeEach(() => {
    estado.respostas = {};
    vi.clearAllMocks();
  });

  it('avisa quando a leitura de templates de alerta falha, em vez de deixar os seletores vazios em silêncio', async () => {
    estado.respostas.cadence_alert_templates = { data: null, error: { message: 'boom' } };
    estado.respostas.cadence_outcome_rules = { data: [], error: null };

    render(<CadenceOutcomeConfig />);

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('Erro ao carregar templates de alerta')
    );
  });

  it('não avisa quando a leitura responde normalmente', async () => {
    estado.respostas.cadence_alert_templates = {
      data: [{ id: 't1', name: 'Push padrão', type: 'push' }],
      error: null,
    };
    estado.respostas.cadence_outcome_rules = { data: [], error: null };

    render(<CadenceOutcomeConfig />);

    await waitFor(() => expect(toast.error).not.toHaveBeenCalled());
  });
});
