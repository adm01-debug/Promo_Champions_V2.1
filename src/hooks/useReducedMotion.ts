import { useEffect, useState } from 'react';

/**
 * Lê a media query `prefers-reduced-motion` e retorna true se o usuário pediu menos animação.
 * Componentes podem trocar springs por tweens curtos para acessibilidade.
 */
export function useReducedMotion(): boolean {
  // Leitura já no estado inicial: com `useState(false)` o primeiro render
  // acontecia com animação ligada e só o effect desligava — quem pediu menos
  // movimento via o quadro animar uma vez antes de parar.
  const [reduced, setReduced] = useState(
    () =>
      typeof window !== 'undefined' &&
      !!window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);
  return reduced;
}
