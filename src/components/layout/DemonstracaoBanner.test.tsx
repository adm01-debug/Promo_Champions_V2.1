import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DemonstracaoBanner } from './DemonstracaoBanner';
import { DemonstracaoCard } from '@/components/settings/DemonstracaoCard';

const estado = vi.hoisted(() => ({
  podeLigar: true,
  ligada: false,
<<<<<<< HEAD
  definir: vi.fn(),
=======
  definir: { mutate: vi.fn(), isPending: false },
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)
}));
vi.mock('@/hooks/admin/useDemonstracao', () => ({ useDemonstracao: () => estado }));

describe('chave e selo da demonstração', () => {
  beforeEach(() => {
    estado.podeLigar = true;
    estado.ligada = false;
<<<<<<< HEAD
    estado.definir.mockReset();
=======
    estado.definir.mutate.mockReset();
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)
  });

  it('o selo só aparece com a chave ligada e desliga por ele', () => {
    const { rerender } = render(<DemonstracaoBanner />);
    expect(screen.queryByTestId('demonstracao-ligada')).toBeNull();
    estado.ligada = true;
    rerender(<DemonstracaoBanner />);
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar só dados reais' }));
<<<<<<< HEAD
    expect(estado.definir).toHaveBeenCalledWith(false);
=======
    expect(estado.definir.mutate).toHaveBeenCalledWith(false);
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)
  });

  it('a chave liga, e não existe para quem não é administrador', () => {
    const { rerender } = render(<DemonstracaoCard />);
    fireEvent.click(screen.getByRole('switch', { name: 'Mostrar demonstração' }));
<<<<<<< HEAD
    expect(estado.definir).toHaveBeenCalledWith(true);
=======
    expect(estado.definir.mutate).toHaveBeenCalledWith(true);
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)
    estado.podeLigar = false;
    rerender(<DemonstracaoCard />);
    expect(screen.queryByRole('switch')).toBeNull();
  });
});
