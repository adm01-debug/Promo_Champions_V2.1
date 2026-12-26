import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-helmet-async', () => ({ Helmet: () => null }));

vi.mock('@/components/admin/seguranca/FalhasDeLoginPanel', () => ({
  FalhasDeLoginPanel: () => <div>painel-falhas</div>,
}));
vi.mock('@/components/admin/seguranca/ConsultaEmailCard', () => ({
  ConsultaEmailCard: () => <div>painel-consulta-email</div>,
}));
vi.mock('@/components/admin/seguranca/SimuladorRateLimitCard', () => ({
  SimuladorRateLimitCard: () => <div>painel-rate</div>,
}));
vi.mock('@/components/admin/seguranca/BloqueioPaisPanel', () => ({
  BloqueioPaisPanel: () => <div>painel-pais</div>,
}));
vi.mock('@/components/admin/seguranca/VisitantesPanel', () => ({
  VisitantesPanel: () => <div>painel-visitantes</div>,
}));
vi.mock('@/components/admin/seguranca/EventoSegurancaPanel', () => ({
  EventoSegurancaPanel: () => <div>painel-eventos</div>,
}));
vi.mock('@/components/admin/seguranca/MfaUsuariosPanel', () => ({
  MfaUsuariosPanel: () => <div>painel-mfa</div>,
}));

import AdminSegurancaPage from './AdminSegurancaPage';

describe('AdminSegurancaPage', () => {
  it('abre em login e redefinição com as três ferramentas', () => {
    render(<AdminSegurancaPage />);
    expect(screen.getByRole('heading', { name: 'Segurança' })).toBeInTheDocument();
    expect(screen.getByText('painel-falhas')).toBeInTheDocument();
    expect(screen.getByText('painel-consulta-email')).toBeInTheDocument();
    expect(screen.getByText('painel-rate')).toBeInTheDocument();
  });

  it('navega por todas as abas', async () => {
    const user = userEvent.setup();
    render(<AdminSegurancaPage />);
    const abas: Array<[string, string]> = [
      ['Cadastro de países', 'painel-pais'],
      ['Visitantes', 'painel-visitantes'],
      ['Eventos', 'painel-eventos'],
      ['Segundo fator', 'painel-mfa'],
    ];
    for (const [aba, conteudo] of abas) {
      await user.click(screen.getByRole('tab', { name: aba }));
      expect(screen.getByText(conteudo)).toBeInTheDocument();
    }
  });
});
