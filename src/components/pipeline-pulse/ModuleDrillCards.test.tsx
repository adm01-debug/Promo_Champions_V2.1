import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ModuleDrillCards } from './ModuleDrillCards';

describe('ModuleDrillCards', () => {
  it('abre o hub ao clicar no botao do modulo (etapa 101: nenhum botao sem acao)', async () => {
    const onNavigate = vi.fn();
    render(<ModuleDrillCards onNavigate={onNavigate} />);

    await userEvent.click(
      screen.getAllByRole('button', { name: /Abrir hub completo/i })[0]
    );

    expect(onNavigate).toHaveBeenCalledTimes(1);
    expect(onNavigate).toHaveBeenCalledWith('deal-health');
  });

  it('clique no cartao tambem abre o hub, sem contar duas vezes o clique no botao', async () => {
    const onNavigate = vi.fn();
    render(<ModuleDrillCards onNavigate={onNavigate} />);

    await userEvent.click(screen.getByText('Win/Loss IA'));

    expect(onNavigate).toHaveBeenCalledTimes(1);
    expect(onNavigate).toHaveBeenCalledWith('win-loss');
  });
});
