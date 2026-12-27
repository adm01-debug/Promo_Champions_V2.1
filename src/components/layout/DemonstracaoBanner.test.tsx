import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DemonstracaoBanner } from './DemonstracaoBanner';
import { DemonstracaoCard } from '@/components/settings/DemonstracaoCard';

const estado = vi.hoisted(() => ({
  podeLigar: true,
  ligada: false,
  definir: { mutate: vi.fn(), isPending: false },
}));
vi.mock('@/hooks/admin/useDemonstracao', () => ({ useDemonstracao: () => estado }));

describe('chave e selo da demonstração', () => {
  beforeEach(() => {
    estado.podeLigar = true;
    estado.ligada = false;
    estado.definir.mutate.mockReset();
  });

  it('o selo só aparece com a chave ligada e desliga por ele', () => {
    const { rerender } = render(<DemonstracaoBanner />);
    expect(screen.queryByTestId('demonstracao-ligada')).toBeNull();
    estado.ligada = true;
    rerender(<DemonstracaoBanner />);
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar só dados reais' }));
    expect(estado.definir.mutate).toHaveBeenCalledWith(false);
  });

  it('a chave liga, e não existe para quem não é administrador', () => {
    const { rerender } = render(<DemonstracaoCard />);
    fireEvent.click(screen.getByRole('switch', { name: 'Mostrar demonstração' }));
    expect(estado.definir.mutate).toHaveBeenCalledWith(true);
    estado.podeLigar = false;
    rerender(<DemonstracaoCard />);
    expect(screen.queryByRole('switch')).toBeNull();
  });
});
