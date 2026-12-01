import { useCallback, useEffect, useState } from 'react';

type Theme = 'light' | 'dark';

function temaDoDocumento(): Theme {
  if (typeof document === 'undefined') return 'dark';
  return document.documentElement.classList.contains('light') ? 'light' : 'dark';
}

function temaInicial(): Theme {
  if (typeof window === 'undefined') return 'dark';
  const salvo = localStorage.getItem('theme');
  if (salvo === 'light' || salvo === 'dark') return salvo;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/**
 * Claro/escuro do app. A fonte da verdade é a classe no `<html>`, observada por
 * MutationObserver.
 *
 * Por quê: este hook não tem contexto, então cada componente que o chama tem o
 * próprio `useState`. Antes, trocar o tema pelo botão do topo não atualizava
 * nenhum outro consumidor — eles continuavam exibindo o tema antigo e
 * decidindo errado com base nele. Lendo do `<html>`, todos concordam sem
 * precisar de provider.
 */
export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(temaInicial);

  // Aplica o tema escolhido no documento e persiste.
  useEffect(() => {
    const root = document.documentElement;
    if (root.classList.contains(theme)) return;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Segue a classe do `<html>`: é assim que as instâncias ficam em sincronia.
  useEffect(() => {
    const root = document.documentElement;
    const sincronizar = () => setThemeState(temaDoDocumento());
    sincronizar();
    const observador = new MutationObserver(sincronizar);
    observador.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observador.disconnect();
  }, []);

  const setTheme = useCallback((novo: Theme) => {
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(novo);
    localStorage.setItem('theme', novo);
    setThemeState(novo);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(temaDoDocumento() === 'dark' ? 'light' : 'dark');
  }, [setTheme]);

  return { theme, setTheme, toggleTheme };
}
