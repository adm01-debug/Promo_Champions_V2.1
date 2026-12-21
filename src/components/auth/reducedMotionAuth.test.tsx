import { render } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';

/**
 * A tela de login tinha 3 orbes, 28 partículas e o glow da coroa em
 * `repeat: Infinity` sem nenhuma guarda de `prefers-reduced-motion` — só
 * AuthFormCard tinha recebido o tratamento. Como o efeito é prop de
 * framer-motion (não classe no DOM), o teste troca `motion` por um
 * passthrough que grava as props e confere o que cada componente pediu.
 */
const propsVistas: Array<Record<string, unknown>> = [];

vi.mock('framer-motion', () => {
  const fazerTag = (tag: string) =>
    function MotionMock(props: Record<string, unknown>) {
      propsVistas.push(props);
      const { children, ...resto } = props;
      // Props de animação não existem em elemento HTML; só o que o React aceita.
      void resto;
      return React.createElement(
        tag,
        { 'data-motion': tag },
        children as React.ReactNode
      );
    };
  return {
    motion: new Proxy({} as Record<string, unknown>, {
      get: (_alvo, tag: string) => fazerTag(tag),
    }),
  };
});

const { AuthBackground } = await import('./AuthBackground');
const { AuthBrandPanel } = await import('./AuthBrandPanel');

function definirPreferencia(reduzido: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: (query: string) => ({
      matches: reduzido && query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

/** Toda animação infinita pedida nesta renderização. */
const animacoesInfinitas = () =>
  propsVistas.filter(p => {
    const t = p.transition as { repeat?: number } | undefined;
    return !!t && t.repeat === Infinity;
  });

/** Toda animação de entrada (initial com deslocamento/opacidade). */
const entradasAnimadas = () =>
  propsVistas.filter(p => p.initial && typeof p.initial === 'object');

describe('prefers-reduced-motion na tela de login', () => {
  beforeEach(() => {
    propsVistas.length = 0;
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('AuthBackground não pede animação infinita quando o usuário pediu menos movimento', () => {
    definirPreferencia(true);
    render(<AuthBackground />);
    expect(animacoesInfinitas()).toHaveLength(0);
    // As formas continuam na tela: 3 orbes + 28 partículas, só paradas.
    expect(propsVistas.length).toBe(31);
  });

  it('AuthBackground mantém as 31 animações infinitas no modo normal', () => {
    definirPreferencia(false);
    render(<AuthBackground />);
    expect(animacoesInfinitas()).toHaveLength(31);
  });

  it('AuthBrandPanel não pede glow infinito nem entrada deslizante com movimento reduzido', () => {
    definirPreferencia(true);
    render(<AuthBrandPanel />);
    expect(animacoesInfinitas()).toHaveLength(0);
    expect(entradasAnimadas()).toHaveLength(0);
  });

  it('AuthBrandPanel mantém glow e entradas no modo normal', () => {
    definirPreferencia(false);
    render(<AuthBrandPanel />);
    expect(animacoesInfinitas()).toHaveLength(1);
    expect(entradasAnimadas().length).toBeGreaterThan(0);
  });
});
