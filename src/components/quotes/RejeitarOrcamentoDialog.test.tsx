import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MOTIVOS_DE_PERDA } from '@/components/pipeline/motivoDePerda';
import { RejeitarOrcamentoDialog } from './RejeitarOrcamentoDialog';
import { MOTIVO_OBRIGATORIO, rejeicaoValida } from './rejeicaoDeOrcamento';

// Radix Select depende de APIs de ponteiro que o jsdom nao implementa.
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.releasePointerCapture = () => {};
  Element.prototype.scrollIntoView = () => {};
}

describe('RejeitarOrcamentoDialog (E390)', () => {
  it('nao deixa confirmar sem escolher motivo', async () => {
    const aoRejeitar = vi.fn();
    const pessoa = userEvent.setup();
    render(<RejeitarOrcamentoDialog titulo="Canecas" onRejeitar={aoRejeitar} />);
    await pessoa.click(screen.getByRole('button', { name: /Rejeitar/ }));

    const confirmar = screen.getByRole('button', { name: 'Rejeitar orçamento' });
    expect(confirmar).toBeDisabled();
    await pessoa.click(confirmar);
    expect(aoRejeitar).not.toHaveBeenCalled();
  });

  it('oferece os 7 motivos da lista e so entao libera a confirmacao', async () => {
    const aoRejeitar = vi.fn();
    const pessoa = userEvent.setup();
    render(<RejeitarOrcamentoDialog titulo="Canecas" onRejeitar={aoRejeitar} />);
    await pessoa.click(screen.getByRole('button', { name: /Rejeitar/ }));

    const confirmar = screen.getByRole('button', { name: 'Rejeitar orçamento' });
    await pessoa.click(screen.getByRole('combobox', { name: /Motivo/ }));
    for (const motivo of MOTIVOS_DE_PERDA) {
      expect(await screen.findByRole('option', { name: motivo })).toBeInTheDocument();
    }
    expect(confirmar).toBeDisabled();

    await pessoa.click(await screen.findByRole('option', { name: 'Valor' }));
    expect(confirmar).toBeEnabled();
    await pessoa.click(confirmar);
    expect(aoRejeitar).toHaveBeenCalledWith('Valor');
  });

  it('a regra recusa rejeicao sem motivo ou com motivo fora da lista', () => {
    expect(rejeicaoValida('rejected', '')).toBe(false);
    expect(rejeicaoValida('rejected', null)).toBe(false);
    expect(rejeicaoValida('rejected', 'caro')).toBe(false);
    expect(rejeicaoValida('rejected', 'Valor')).toBe(true);
    expect(MOTIVO_OBRIGATORIO).toBe('MOTIVO_OBRIGATORIO');
  });
});
