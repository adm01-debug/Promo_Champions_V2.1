import { describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { render } from '@testing-library/react';
import { MotivoDePerdaDialog } from './MotivoDePerdaDialog';

// Radix Select usa estas APIs de ponteiro, ausentes no jsdom.
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.releasePointerCapture = () => {};
  Element.prototype.scrollIntoView = () => {};
}

describe('MotivoDePerdaDialog', () => {
  it('devolve o motivo escolhido e fecha, sem gravar nada (D026)', async () => {
    const onRegistrado = vi.fn();
    const onFechar = vi.fn();
    render(
      <MotivoDePerdaDialog
        negocio={{ id: 'venda-1', nome: '3 negócios selecionados' }}
        onFechar={onFechar}
        onRegistrado={onRegistrado}
      />
    );

    expect(screen.getByRole('button', { name: 'Registrar motivo' })).toBeDisabled();

    await userEvent.click(screen.getByRole('combobox'));
    await userEvent.click(await screen.findByRole('option', { name: 'Valor' }));
    await userEvent.click(screen.getByRole('button', { name: 'Registrar motivo' }));

    expect(onRegistrado).toHaveBeenCalledWith(
      expect.objectContaining({ motivo: 'Valor' })
    );
    expect(onFechar).toHaveBeenCalled();
  });
});
