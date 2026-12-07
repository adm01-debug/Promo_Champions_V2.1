import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ResumoSentimentoLigacao } from './ResumoSentimentoLigacao';

const state: { data: unknown; isLoading: boolean; isError: boolean } = {
  data: null,
  isLoading: false,
  isError: false,
};

vi.mock('@/hooks/conversational/useSentimentTimeline', () => ({
  useCallSentimentSummary: () => state,
}));

describe('ResumoSentimentoLigacao', () => {
  it('não renderiza nada sem janelas analisadas', () => {
    state.data = null;
    state.isError = false;
    const { container } = render(<ResumoSentimentoLigacao recordingId="r1" />);
    expect(container).toBeEmptyDOMElement();
  });

  it('mostra médias geral/cliente/vendedor e o percentual de janelas', () => {
    state.data = {
      segments_count: 10,
      avg_score: 0.32,
      avg_score_client: -0.4,
      avg_score_salesperson: 0.05,
      positive_count: 6,
      negative_count: 3,
    };
    render(<ResumoSentimentoLigacao recordingId="r1" />);

    expect(screen.getByText('+0.32')).toBeInTheDocument();
    expect(screen.getByText('-0.40')).toBeInTheDocument();
    expect(screen.getByText('+0.05')).toBeInTheDocument();
    expect(screen.getByText('Negativo')).toBeInTheDocument();
    expect(screen.getByText(/10 janelas analisadas/)).toBeInTheDocument();
    expect(screen.getByText('60% positivas')).toBeInTheDocument();
    expect(screen.getByText('30% negativas')).toBeInTheDocument();
  });

  it('mostra traço quando um lado da conversa não tem score', () => {
    state.data = {
      segments_count: 2,
      avg_score: 0.2,
      avg_score_client: null,
      avg_score_salesperson: 0.2,
      positive_count: 2,
      negative_count: 0,
    };
    render(<ResumoSentimentoLigacao recordingId="r1" />);
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('avisa quando a consulta falha', () => {
    state.data = null;
    state.isError = true;
    render(<ResumoSentimentoLigacao recordingId="r1" />);
    expect(screen.getByText(/não foi possível carregar o resumo/i)).toBeInTheDocument();
  });
});
