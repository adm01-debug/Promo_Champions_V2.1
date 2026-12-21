import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { RecordingSummaryDrawer } from './RecordingSummaryDrawer';

// O drawer prometia "ir para o momento": o horário com ícone de play ao lado de
// um momento crítico e de uma menção a concorrente. Não havia player nenhum
// dentro dele, então o clique não movia áudio algum. Este teste cobre o caminho
// inteiro: player montado no drawer + clique no horário movendo a gravação.

const GRAVACAO = {
  id: 'rec-1',
  salesperson_id: 'vend-1',
  sale_id: null,
  client_id: null,
  title: 'Call com a Acme',
  audio_url: 'https://exemplo.test/call.mp3',
  duration_seconds: 600,
  recorded_at: '2026-12-01T10:00:00Z',
  status: 'ready' as const,
  participants: null,
  metadata: null,
  created_at: '2026-12-01T10:00:00Z',
  summary: 'resumo',
};

vi.mock('@/hooks/conversational/useCallRecordings', () => ({
  useCallRecordings: () => ({ data: [GRAVACAO], isLoading: false }),
}));

vi.mock('@/hooks/conversational/useCriticalMoments', () => ({
  useCriticalMoments: () => ({
    data: [
      {
        id: 'mom-1',
        recording_id: 'rec-1',
        moment_type: 'objection',
        severity: 'high',
        status: 'new',
        timestamp_sec: 125,
        quote: 'está caro',
        context: null,
        suggested_action: null,
      },
    ],
    isLoading: false,
  }),
  useDetectCriticalMoments: () => ({ mutate: vi.fn(), isPending: false }),
  useUpdateCriticalMoment: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock('@/hooks/conversational/useCompetitorMentions', () => ({
  useCompetitorMentions: () => ({
    data: [
      {
        id: 'men-1',
        recording_id: 'rec-1',
        competitor_name: 'Concorrente X',
        battle_card_id: null,
        timestamp_sec: 310,
        context_snippet: 'eles cobram menos',
      },
    ],
    isLoading: false,
  }),
  useDetectCompetitors: () => ({ mutate: vi.fn(), isPending: false }),
}));

// Irmãos com busca própria no Supabase ficam fora deste teste: o que está sob
// prova é o player do drawer e os dois controles de timestamp.
vi.mock('./MeetingSummaryCard', () => ({ MeetingSummaryCard: () => null }));
vi.mock('./ActionItemsList', () => ({ ActionItemsList: () => null }));
vi.mock('./DecisionsAndObjectionsPanel', () => ({
  DecisionsAndObjectionsPanel: () => null,
}));
vi.mock('./NextStepsTimeline', () => ({ NextStepsTimeline: () => null }));
vi.mock('./SummarizeButton', () => ({ SummarizeButton: () => null }));
vi.mock('./CoachingActionsList', () => ({ CoachingActionsList: () => null }));
vi.mock('./SentimentTimelineChart', () => ({ SentimentTimelineChart: () => null }));
vi.mock('./metrics/ConversationMetricsCard', () => ({
  ConversationMetricsCard: () => null,
}));
vi.mock('./questions/QuestionQualityCard', () => ({ QuestionQualityCard: () => null }));
vi.mock('./objections/ObjectionHandlingCard', () => ({
  ObjectionHandlingCard: () => null,
}));
vi.mock('./coaching/CoachingScorecardCard', () => ({
  CoachingScorecardCard: () => null,
}));
vi.mock('./CallFeedbackForm', () => ({ CallFeedbackForm: () => null }));
vi.mock('./CallBenchmarksCard', () => ({ CallBenchmarksCard: () => null }));
vi.mock('./CallTriggerSuggestions', () => ({ CallTriggerSuggestions: () => null }));
vi.mock('./IntentTracker', () => ({ IntentTracker: () => null }));

describe('RecordingSummaryDrawer — ir para o momento na gravação', () => {
  beforeEach(() => {
    HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined);
  });

  it('monta o player e o horário do momento crítico move o áudio', async () => {
    const user = userEvent.setup();
    render(<RecordingSummaryDrawer recordingId="rec-1" onClose={vi.fn()} />);

    const audio = await waitFor(() => {
      const el = document.querySelector('audio');
      expect(el).not.toBeNull();
      return el as HTMLAudioElement;
    });
    expect(audio.getAttribute('src')).toBe(GRAVACAO.audio_url);
    expect(audio.currentTime).toBe(0);

    await user.click(screen.getByRole('button', { name: /2:05/ }));

    expect(audio.currentTime).toBe(125);
    expect(audio.play).toHaveBeenCalled();
  });

  it('o horário da menção a concorrente move o áudio', async () => {
    const user = userEvent.setup();
    render(<RecordingSummaryDrawer recordingId="rec-1" onClose={vi.fn()} />);

    const audio = await waitFor(() => {
      const el = document.querySelector('audio');
      expect(el).not.toBeNull();
      return el as HTMLAudioElement;
    });

    await user.click(screen.getByRole('button', { name: /Concorrente X/ }));
    await user.click(screen.getByRole('button', { name: /5:10/ }));

    expect(audio.currentTime).toBe(310);
  });
});
