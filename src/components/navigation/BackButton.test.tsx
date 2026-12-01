import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const navegar = vi.fn();

vi.mock('react-router-dom', async importOriginal => {
  const real = await importOriginal<typeof import('react-router-dom')>();
  return { ...real, useNavigate: () => navegar };
});

const { BackButton } = await import('./BackButton');

function emRota(rota: string, children: ReactNode) {
  return render(<MemoryRouter initialEntries={[rota]}>{children}</MemoryRouter>);
}

/** Dispara Esc em window, opcionalmente já tratado por uma camada acima. */
function apertarEsc({ tratadoAcima = false } = {}) {
  const evento = new KeyboardEvent('keydown', {
    key: 'Escape',
    bubbles: true,
    cancelable: true,
  });
  let capture: ((e: Event) => void) | undefined;
  if (tratadoAcima) {
    // Reproduz o DismissableLayer do Radix: ele escuta em CAPTURE e chama
    // preventDefault() ao fechar a camada do topo (Select = role=listbox,
    // DropdownMenu = role=menu — nenhum dos dois é dialog/alertdialog).
    capture = e => e.preventDefault();
    window.addEventListener('keydown', capture, { capture: true });
  }
  window.dispatchEvent(evento);
  if (capture) window.removeEventListener('keydown', capture, { capture: true });
}

describe('BackButton', () => {
  beforeEach(() => {
    navegar.mockClear();
    document.body.innerHTML = '';
  });

  it('Esc volta de página numa rota interna', () => {
    emRota('/vendas', <BackButton />);
    apertarEsc();
    expect(navegar).toHaveBeenCalled();
  });

  /**
   * Regressão: 229 `<SelectTrigger` + 14 `<DropdownMenuTrigger` = 243 gatilhos
   * no app. Fechar qualquer um deles com Esc também disparava o voltar no
   * MESMO aperto, e o usuário perdia o formulário que estava preenchendo.
   * `DIALOG_SELECTOR` não pega esses dois (só dialog/alertdialog), então o
   * guard de modal não ajudava — a guarda certa é respeitar quem já tratou
   * o evento.
   */
  it('Esc já tratado por camada acima (Select/DropdownMenu) NÃO volta de página', () => {
    emRota('/vendas', <BackButton />);
    apertarEsc({ tratadoAcima: true });
    expect(navegar).not.toHaveBeenCalled();
  });

  it('Esc não volta quando há modal aberto', () => {
    emRota('/vendas', <BackButton />);
    const modal = document.createElement('div');
    modal.setAttribute('role', 'dialog');
    document.body.appendChild(modal);
    apertarEsc();
    expect(navegar).not.toHaveBeenCalled();
  });

  /**
   * Regressão: a home do app é `/dashboard/<seção>`, não `/` nem
   * `/dashboard`. Com o predicado antigo o botão aparecia na home e o Esc
   * levava o usuário para fora do app.
   */
  it('não renderiza nada na home real do app', () => {
    const { container } = emRota('/dashboard/visao-geral', <BackButton />);
    expect(container.innerHTML).toBe('');
    apertarEsc();
    expect(navegar).not.toHaveBeenCalled();
  });

  it('renderiza o botão numa rota interna', () => {
    emRota('/vendas', <BackButton />);
    expect(screen.getByRole('button', { name: /voltar/i })).toBeTruthy();
  });
});
