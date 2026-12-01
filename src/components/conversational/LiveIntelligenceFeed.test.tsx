import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import type { LiveInsight } from '@/hooks/conversational/useLiveIntelligenceFeed';

const useLiveIntelligenceFeed = vi.fn();
vi.mock('@/hooks/conversational/useLiveIntelligenceFeed', () => ({
  useLiveIntelligenceFeed: (id?: string) => useLiveIntelligenceFeed(id),
}));

import { LiveIntelligenceFeed } from './LiveIntelligenceFeed';

const insight: LiveInsight = {
  id: 'competitor:m1',
  type: 'competitor',
  title: 'Concorrente citado: Concorrente X',
  description: 'disse que usa o Concorrente X hoje',
  timestamp: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
  priority: 'high',
};

describe('LiveIntelligenceFeed', () => {
  beforeEach(() => useLiveIntelligenceFeed.mockReset());

  it('nao mostra mais os insights inventados que vinham no proprio componente', () => {
    useLiveIntelligenceFeed.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
    });
    render(<LiveIntelligenceFeed />);
    expect(screen.queryByText(/SalesForce/i)).toBeNull();
    expect(screen.queryByText(/Pico de Engajamento/i)).toBeNull();
    expect(screen.queryByText(/Aguardando sinal de áudio/i)).toBeNull();
  });

  it('mostra estado de carregando', () => {
    useLiveIntelligenceFeed.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
    });
    const { container } = render(<LiveIntelligenceFeed />);
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
  });

  it('mostra erro sem derrubar a tela', () => {
    useLiveIntelligenceFeed.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
    });
    render(<LiveIntelligenceFeed />);
    expect(screen.getByRole('alert')).toHaveTextContent(/não foi possível carregar/i);
  });

  it('estado vazio explica o que fazer, em vez de "aguardando sinal"', () => {
    useLiveIntelligenceFeed.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
    });
    render(<LiveIntelligenceFeed />);
    expect(screen.getByText(/Nenhum insight registrado ainda/i)).toBeInTheDocument();
  });

  it('renderiza o insight real com o tempo relativo de verdade', () => {
    useLiveIntelligenceFeed.mockReturnValue({
      data: [insight],
      isLoading: false,
      isError: false,
    });
    render(<LiveIntelligenceFeed />);
    expect(screen.getByText('Concorrente citado: Concorrente X')).toBeInTheDocument();
    expect(screen.getByText(/há (cerca de )?2 minutos/i)).toBeInTheDocument();
  });

  it('passa o recordingId para o hook e troca o rotulo do escopo', () => {
    useLiveIntelligenceFeed.mockReturnValue({
      data: [insight],
      isLoading: false,
      isError: false,
    });
    render(<LiveIntelligenceFeed recordingId="rec-1" />);
    expect(useLiveIntelligenceFeed).toHaveBeenCalledWith('rec-1');
    expect(screen.getByText('DESTA LIGAÇÃO')).toBeInTheDocument();
  });
});
