import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const sync = vi.fn();

vi.mock('@/hooks/useBitrix24', () => ({
  useBitrix24: () => ({
    isConnected: true,
    isAuthorizing: false,
    isSyncing: false,
    isDisconnecting: false,
    status: { connected: true, companies_synced: 0, deals_synced: 0 },
    syncLogs: [],
    isLoadingLogs: false,
    authorize: vi.fn(),
    sync,
    disconnect: vi.fn(),
  }),
}));

/**
 * Acoes que supabase/functions/bitrix24-sync/index.ts reconhece no switch
 * (index.ts:1141-1163). Qualquer outra cai no `default`, roda sync-all mesmo
 * assim, mas grava `sync_type: action` em bitrix24_sync_logs (index.ts:1172) —
 * e o historico (BitrixSyncHistory, SYNC_TYPE_LABELS) nao sabe nomear.
 */
const ACOES_CONHECIDAS = [
  'sync-all',
  'sync-companies-from-bitrix',
  'sync-companies-to-bitrix',
  'sync-deals-from-bitrix',
  'sync-deals-to-bitrix',
];

describe('Bitrix24Tab', () => {
  it('o botao de sincronizar manda uma acao que a edge function conhece', async () => {
    const { Bitrix24Tab } = await import('./Bitrix24Tab');
    render(<Bitrix24Tab />);

    fireEvent.click(
      screen.getByRole('button', { name: 'Sincronizar dados com o Bitrix24' })
    );

    expect(sync).toHaveBeenCalledTimes(1);
    const acao = sync.mock.calls[0]?.[0];
    // 'incremental' passava aqui ate 18/12/2026: nao existe no switch e deixava
    // o historico com uma linha sem nome.
    expect(ACOES_CONHECIDAS).toContain(acao);
  });
});
