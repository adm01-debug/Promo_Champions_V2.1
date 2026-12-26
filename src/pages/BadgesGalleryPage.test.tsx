import { render } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

const idsRecebidos: Array<string | undefined> = [];

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'auth-1' }, salesperson: { id: 'sp-1' } }),
}));

vi.mock('@/components/competitive/BadgesGallery', () => ({
  BadgesGallery: ({ salespersonId }: { salespersonId?: string }) => {
    idsRecebidos.push(salespersonId);
    return <div />;
  },
}));

import BadgesGalleryPage from './BadgesGalleryPage';

describe('BadgesGalleryPage', () => {
  it('busca as conquistas pelo id de vendedor, nunca pelo id de login', () => {
    render(
      <HelmetProvider>
        <MemoryRouter>
          <BadgesGalleryPage />
        </MemoryRouter>
      </HelmetProvider>
    );

    expect(idsRecebidos).toContain('sp-1');
    expect(idsRecebidos).not.toContain('auth-1');
  });
});
