import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  consulta: { data: [], isLoading: false, error: null } as {
    data: unknown;
    isLoading: boolean;
    error: unknown;
  },
}));

vi.mock('@/hooks/security/useAdminSeguranca', () => ({
  LIMITE_VISITANTES: 100,
  useVisitantesIdentificados: () => estado.consulta,
}));

import { VisitantesPanel } from './VisitantesPanel';

const base = {
  id: 'v1',
  empresa: 'Acme',
  dominio: 'acme.com',
  pagina: '/precos',
  origem: 'google',
  duracaoSegundos: 30,
  identificadoEm: '2026-12-01T10:00:00.000Z',
  baseLegal: 'legitimate_interest',
  temConsentimento: false,
  retencaoExpiraEm: '2030-01-01T00:00:00.000Z',
  ipMascarado: '203.0.x.x',
};

beforeEach(() => {
  estado.consulta = { data: [], isLoading: false, error: null };
});

describe('VisitantesPanel', () => {
  it('mostra IP mascarado, base legal e retenção, e avisa sobre LGPD', () => {
    estado.consulta = { data: [base], isLoading: false, error: null };
    render(<VisitantesPanel />);
    expect(screen.getByText('Acme')).toBeInTheDocument();
    expect(screen.getByText('203.0.x.x')).toBeInTheDocument();
    expect(screen.getByText('Legítimo interesse')).toBeInTheDocument();
    expect(screen.getByText(/Expira em \d+ d/)).toBeInTheDocument();
    expect(screen.getByText('Dado pessoal (LGPD)')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /exportar/i })).not.toBeInTheDocument();
  });

  it('destaca registro expirado e registro com consentimento', () => {
    estado.consulta = {
      data: [
        { ...base, id: 'v2', retencaoExpiraEm: '2020-01-01T00:00:00.000Z' },
        {
          ...base,
          id: 'v3',
          empresa: 'Beta',
          baseLegal: 'consent',
          temConsentimento: true,
          retencaoExpiraEm: null,
        },
      ],
      isLoading: false,
      error: null,
    };
    render(<VisitantesPanel />);
    expect(screen.getByText(/Expirou há \d+ d/)).toBeInTheDocument();
    expect(screen.getByText('Enquanto durar o consentimento')).toBeInTheDocument();
    expect(screen.getByText('com registro de consentimento')).toBeInTheDocument();
  });

  it('avisa quando não há visitantes', () => {
    render(<VisitantesPanel />);
    expect(
      screen.getByText('Nenhum visitante identificado até agora.')
    ).toBeInTheDocument();
  });

  it('mostra erro de leitura', () => {
    estado.consulta = { data: undefined, isLoading: false, error: new Error('rls') };
    render(<VisitantesPanel />);
    expect(screen.getByText(/Falha ao ler os visitantes/)).toBeInTheDocument();
  });
});
