import { render } from '@testing-library/react';
import { screen, fireEvent } from '@testing-library/dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const estado = vi.hoisted(() => ({
  sync: vi.fn(),
  isConnected: true,
  isLoadingStatus: false,
  needsReauth: false,
  domain: 'promo.bitrix24.com.br',
  authorize: vi.fn(),
  isAuthorizing: false,
  isSyncing: false,
  refreshToken: vi.fn(),
  isRefreshing: false,
  syncLogs: [] as unknown[],
  isLoadingLogs: false,
}));

vi.mock('@/hooks/useBitrix24', () => ({
  useBitrix24: () => estado,
}));

import { Bitrix24Tab } from './Bitrix24Tab';

describe('Bitrix24Tab — ações que só existiam na página órfã', () => {
  beforeEach(() => {
    estado.sync.mockClear();
    estado.isConnected = true;
    estado.syncLogs = [];
    estado.isLoadingLogs = false;
  });

  // As 5 ações aceitas por supabase/functions/bitrix24-sync/index.ts:1141-1163.
  // Só `sync-all` tinha botão; as 4 direcionais viviam em src/pages/Bitrix24.tsx,
  // que nenhuma rota renderiza desde que /bitrix24 virou redirecionamento.
  const esperadas: [string, string][] = [
    ['Sincronizar tudo', 'sync-all'],
    ['Importar empresas', 'sync-companies-from-bitrix'],
    ['Exportar empresas', 'sync-companies-to-bitrix'],
    ['Importar negócios', 'sync-deals-from-bitrix'],
    ['Exportar negócios', 'sync-deals-to-bitrix'],
  ];

  it.each(esperadas)('o botão "%s" dispara a ação %s', (rotulo, acao) => {
    render(<Bitrix24Tab />);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(rotulo, 'i') }));
    expect(estado.sync).toHaveBeenCalledWith(acao);
  });

  it('não oferece sincronização sem conexão', () => {
    estado.isConnected = false;
    render(<Bitrix24Tab />);
    expect(screen.queryByRole('button', { name: /Importar empresas/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Sincronizar tudo/i })).toBeNull();
  });

  it('mostra o histórico de sincronizações, não só a contagem', () => {
    estado.syncLogs = [
      {
        id: 'log-1',
        sync_type: 'sync-companies-from-bitrix',
        status: 'success',
        triggered_by: 'manual',
        companies_from_bitrix: 7,
        companies_to_bitrix: 0,
        deals_from_bitrix: 0,
        deals_to_bitrix: 0,
        error_message: null,
        duration_ms: 1200,
        created_at: '2026-12-17T10:00:00Z',
      },
    ];
    render(<Bitrix24Tab />);
    // Título e duração vêm de BitrixSyncHistory: a tabela foi renderizada de
    // verdade, não a linha "N sincronizações recentes".
    expect(screen.getByText('Histórico de Sincronizações')).toBeTruthy();
    expect(screen.getByText('1.2s')).toBeTruthy();
    expect(screen.queryByText(/sincronizações recentes registradas/i)).toBeNull();
  });

  it('expõe o mapeamento de estágios do Bitrix para o pipeline', () => {
    render(<Bitrix24Tab />);
    expect(screen.getByText('PREPAYMENT_INVOICE')).toBeTruthy();
    expect(screen.getByText('→ Proposta')).toBeTruthy();
  });
});
