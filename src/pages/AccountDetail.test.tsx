import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  account: { data: undefined as unknown, isLoading: false },
  track: vi.fn().mockResolvedValue(true),
}));

vi.mock('react-helmet-async', () => ({ Helmet: () => null }));
vi.mock('@/hooks/engagement/useAccountEngagement', () => ({
  useAccount: () => estado.account,
  useAccountSummary: () => ({ data: undefined }),
}));
vi.mock('@/hooks/customer-success/useProductUsage', () => ({
  useTrackProductUsage: () => ({ trackProductUsage: estado.track }),
}));
vi.mock('@/components/engagement/Account/AccountScoreBadge', () => ({
  AccountScoreBadge: () => null,
}));
vi.mock('@/components/engagement/Account/AccountCoverageBar', () => ({
  AccountCoverageBar: () => null,
}));
vi.mock('@/components/engagement/Account/BuyingCommitteeCard', () => ({
  BuyingCommitteeCard: () => null,
}));

import AccountDetail from './AccountDetail';

const renderizar = () =>
  render(
    <MemoryRouter initialEntries={['/engagement/abm/acc-1']}>
      <Routes>
        <Route path="/engagement/abm/:accountId" element={<AccountDetail />} />
      </Routes>
    </MemoryRouter>
  );

describe('AccountDetail — registro de uso', () => {
  beforeEach(() => {
    estado.track.mockClear();
    estado.account = { data: undefined, isLoading: true };
  });

  it('não registra enquanto a conta carrega', () => {
    renderizar();
    expect(estado.track).not.toHaveBeenCalled();
  });

  it('registra a abertura da conta em product_usage_events', () => {
    estado.account = {
      data: { id: 'acc-1', name: 'Acme', industry: null, website: null, tier: 'A' },
      isLoading: false,
    };
    renderizar();
    expect(estado.track).toHaveBeenCalledWith({
      accountId: 'acc-1',
      featureKey: 'abm_account_detail',
      eventType: 'crm_view',
      metadata: { origem: 'crm_interno' },
    });
  });
});
