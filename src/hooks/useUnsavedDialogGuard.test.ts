import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setConfirmHandler } from '@/lib/navigationGuard';
import { useDirtyFields, useUnsavedDialogGuard } from './useUnsavedDialogGuard';

/**
 * O Radix fecha um Dialog por três caminhos — clique fora, Esc e o X/Cancelar.
 * Sem guarda, qualquer um descarta o formulário em silêncio. Estes testes
 * travam os três, com e sem dado digitado.
 */
afterEach(() => {
  setConfirmHandler(null);
});

function montar(sujo: boolean, onOpenChange = vi.fn()) {
  const { result } = renderHook(() => useUnsavedDialogGuard(sujo, onOpenChange));
  return { result, onOpenChange };
}

describe('useUnsavedDialogGuard', () => {
  it('sem nada digitado, fecha direto e não pergunta', () => {
    const confirmar = vi.fn();
    setConfirmHandler(confirmar);
    const { result, onOpenChange } = montar(false);

    act(() => result.current.onOpenChange(false));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(confirmar).not.toHaveBeenCalled();
  });

  it('com dado digitado, clique fora NÃO fecha o diálogo', () => {
    const { result, onOpenChange } = montar(true);
    const evento = new Event('pointerdown', { cancelable: true });

    act(() => result.current.contentProps.onInteractOutside(evento));

    expect(evento.defaultPrevented).toBe(true);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('sem dado digitado, clique fora fecha normalmente (comportamento do Radix)', () => {
    const { result } = montar(false);
    const evento = new Event('pointerdown', { cancelable: true });

    act(() => result.current.contentProps.onInteractOutside(evento));

    expect(evento.defaultPrevented).toBe(false);
  });

  it('com dado digitado, Esc pede confirmação e só fecha se o usuário aceitar', async () => {
    setConfirmHandler(() => Promise.resolve(true));
    const { result, onOpenChange } = montar(true);
    const evento = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });

    await act(async () => {
      result.current.contentProps.onEscapeKeyDown(evento);
    });

    // preventDefault também impede o Esc de virar "voltar de página".
    expect(evento.defaultPrevented).toBe(true);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('com dado digitado, recusar a confirmação mantém o diálogo aberto', async () => {
    setConfirmHandler(() => Promise.resolve(false));
    const { result, onOpenChange } = montar(true);

    await act(async () => {
      result.current.pedirFechamento();
    });

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('abrir o diálogo nunca pede confirmação', () => {
    const confirmar = vi.fn();
    setConfirmHandler(confirmar);
    const { result, onOpenChange } = montar(true);

    act(() => result.current.onOpenChange(true));

    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(confirmar).not.toHaveBeenCalled();
  });
});

describe('useDirtyFields', () => {
  it('não marca como sujo só por abrir com campos preenchidos (edição)', () => {
    const { result } = renderHook(({ v, aberto }) => useDirtyFields(v, aberto), {
      initialProps: { v: { nome: 'Meta existente' }, aberto: true },
    });
    expect(result.current).toBe(false);
  });

  it('marca como sujo quando o usuário muda um campo', () => {
    const { result, rerender } = renderHook(
      ({ v, aberto }) => useDirtyFields(v, aberto),
      { initialProps: { v: { nome: '' }, aberto: true } }
    );
    expect(result.current).toBe(false);
    rerender({ v: { nome: 'Novo desafio' }, aberto: true });
    expect(result.current).toBe(true);
  });

  it('volta a limpo quando o diálogo fecha e reabre', () => {
    const { result, rerender } = renderHook(
      ({ v, aberto }) => useDirtyFields(v, aberto),
      { initialProps: { v: { nome: '' }, aberto: true } }
    );
    rerender({ v: { nome: 'digitei' }, aberto: true });
    expect(result.current).toBe(true);
    rerender({ v: { nome: '' }, aberto: false });
    rerender({ v: { nome: '' }, aberto: true });
    expect(result.current).toBe(false);
  });

  it('diálogo fechado nunca é sujo', () => {
    const { result } = renderHook(({ v, aberto }) => useDirtyFields(v, aberto), {
      initialProps: { v: { nome: 'x' }, aberto: false },
    });
    expect(result.current).toBe(false);
  });
});
