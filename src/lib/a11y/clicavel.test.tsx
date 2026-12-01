import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { propsClicavel } from './clicavel';

describe('propsClicavel', () => {
  it('expõe o elemento como botão alcançável por teclado', () => {
    render(<div {...propsClicavel(vi.fn())}>Selecionar lead</div>);
    const el = screen.getByRole('button', { name: 'Selecionar lead' });
    expect(el.getAttribute('tabindex')).toBe('0');
  });

  it('Enter ativa', () => {
    const aoAtivar = vi.fn();
    render(<div {...propsClicavel(aoAtivar)}>Abrir</div>);
    fireEvent.keyDown(screen.getByRole('button'), { key: 'Enter' });
    expect(aoAtivar).toHaveBeenCalledTimes(1);
  });

  it('Espaço ativa e não rola a página', () => {
    const aoAtivar = vi.fn();
    render(<div {...propsClicavel(aoAtivar)}>Abrir</div>);
    const evento = new KeyboardEvent('keydown', {
      key: ' ',
      bubbles: true,
      cancelable: true,
    });
    screen.getByRole('button').dispatchEvent(evento);
    expect(aoAtivar).toHaveBeenCalledTimes(1);
    expect(evento.defaultPrevented).toBe(true);
  });

  it('outras teclas não ativam', () => {
    const aoAtivar = vi.fn();
    render(<div {...propsClicavel(aoAtivar)}>Abrir</div>);
    for (const key of ['a', 'Tab', 'Escape', 'ArrowDown']) {
      fireEvent.keyDown(screen.getByRole('button'), { key });
    }
    expect(aoAtivar).not.toHaveBeenCalled();
  });

  it('clique de mouse continua funcionando', () => {
    const aoAtivar = vi.fn();
    render(<div {...propsClicavel(aoAtivar)}>Abrir</div>);
    fireEvent.click(screen.getByRole('button'));
    expect(aoAtivar).toHaveBeenCalledTimes(1);
  });
});
