import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { SequenceStepCard } from './SequenceStepCard';

function envolver(children: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{children}</QueryClientProvider>);
}

/**
 * Prova que o `aria-label` realmente vira NOME ACESSÍVEL no DOM — não basta o
 * atributo estar no código. Antes, estes dois botões eram anunciados pelo
 * leitor de tela apenas como "botão", e um deles exclui a etapa.
 */
describe('SequenceStepCard — nome acessível dos botões de ícone', () => {
  it('editar e excluir são encontráveis pelo nome, como um leitor de tela faria', () => {
    envolver(
      <SequenceStepCard
        step={
          {
            id: 's1',
            channel: 'email',
            subject: 'Assunto',
            body: 'Corpo da mensagem',
            delay_days: 2,
            delay_hours: 0,
          } as never
        }
        index={0}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(screen.getByRole('button', { name: 'Editar etapa' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Excluir etapa' })).toBeTruthy();
    // E nenhum botão anônimo sobrou neste card.
    for (const b of screen.getAllByRole('button')) {
      expect((b.getAttribute('aria-label') ?? b.textContent ?? '').trim()).not.toBe('');
    }
  });
});
