import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderComQuery } from '@/test/g3Render';
import { chamadasDe, limparFake, operacao, responder } from '@/test/g3SupabaseFake';

vi.mock('@/integrations/supabase/client', async () => {
  const { fakeSupabase } = await import('@/test/g3SupabaseFake');
  return { supabase: fakeSupabase };
});
const papel = { isAdminOrManager: true };
vi.mock('@/hooks/useUserRoles', () => ({ useUserRoles: () => papel }));
vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

import { ReindexEntityButton } from './ReindexEntityButton';

describe('ReindexEntityButton', () => {
  beforeEach(() => {
    limparFake();
    papel.isAdminOrManager = true;
  });

  it('marca a entidade e reindexa só ela', async () => {
    responder('rpc:mark_entity_for_reindex', { data: true });
    responder('fn:semantic-index-entity', { data: { ok: true } });
    renderComQuery(<ReindexEntityButton tipo="deal" entityId="s1" />);

    await userEvent.click(screen.getByRole('button', { name: /reindexar busca/i }));

    await waitFor(() => {
      expect(
        operacao(chamadasDe('rpc:mark_entity_for_reindex')[0], 'rpc')?.args[0]
      ).toEqual({
        _entity_type: 'deal',
        _entity_id: 's1',
      });
      expect(
        operacao(chamadasDe('fn:semantic-index-entity')[0], 'invoke')?.args[0]
      ).toEqual({
        body: { entity_type: 'deal', entity_id: 's1' },
      });
    });
    const { toast } = await import('sonner');
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
  });

  it('avisa (sem falhar) quando a indexação imediata não responde', async () => {
    responder('rpc:mark_entity_for_reindex', { data: true });
    responder('fn:semantic-index-entity', { error: { message: 'timeout' } });
    renderComQuery(<ReindexEntityButton tipo="client" entityId="c1" />);

    await userEvent.click(screen.getByRole('button', { name: /reindexar busca/i }));

    const { toast } = await import('sonner');
    await waitFor(() => expect(toast.warning).toHaveBeenCalled());
  });

  it('traduz o forbidden do banco', async () => {
    responder('rpc:mark_entity_for_reindex', { error: { message: 'forbidden' } });
    renderComQuery(<ReindexEntityButton tipo="deal" entityId="s1" />);

    await userEvent.click(screen.getByRole('button', { name: /reindexar busca/i }));

    const { toast } = await import('sonner');
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(expect.stringContaining('admin ou gestor'))
    );
  });

  it('não aparece para quem não é admin/gestor', () => {
    papel.isAdminOrManager = false;
    const { container } = renderComQuery(
      <ReindexEntityButton tipo="deal" entityId="s1" />
    );
    expect(container).toBeEmptyDOMElement();
  });
});
