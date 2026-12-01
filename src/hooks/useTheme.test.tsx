import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useTheme } from './useTheme';

/**
 * Este hook não tem contexto: cada componente que o chama tem o próprio
 * `useState`. Antes, a fonte da verdade era esse estado local, então trocar o
 * tema pelo botão do topo NÃO atualizava nenhum outro consumidor — e o app
 * tem quatro (ThemeToggle, DesktopTopBar, CommandPalette e
 * KeyboardShortcutsProvider). Agora a fonte da verdade é a classe no `<html>`.
 */
beforeEach(() => {
  document.documentElement.classList.remove('light', 'dark');
  document.documentElement.classList.add('dark');
  localStorage.setItem('theme', 'dark');
});

afterEach(() => {
  localStorage.removeItem('theme');
});

describe('useTheme', () => {
  it('lê o tema que já está aplicado no documento', () => {
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe('dark');
  });

  it('setTheme aplica a classe no <html> e persiste', async () => {
    const { result } = renderHook(() => useTheme());

    await act(async () => {
      result.current.setTheme('light');
      await Promise.resolve();
    });

    expect(document.documentElement.classList.contains('light')).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(localStorage.getItem('theme')).toBe('light');
    expect(result.current.theme).toBe('light');
  });

  it('duas instâncias ficam em sincronia — era o bug', async () => {
    const a = renderHook(() => useTheme());
    const b = renderHook(() => useTheme());

    expect(b.result.current.theme).toBe('dark');

    await act(async () => {
      a.result.current.setTheme('light');
      // o MutationObserver entrega na microtask seguinte
      await Promise.resolve();
    });

    expect(a.result.current.theme).toBe('light');
    expect(b.result.current.theme).toBe('light');
  });

  it('toggleTheme decide pelo documento, não por estado velho', async () => {
    const { result } = renderHook(() => useTheme());

    await act(async () => {
      result.current.toggleTheme();
      await Promise.resolve();
    });
    expect(document.documentElement.classList.contains('light')).toBe(true);

    await act(async () => {
      result.current.toggleTheme();
      await Promise.resolve();
    });
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });
});

/**
 * `next-themes` estava importado em CommandPalette e KeyboardShortcutsProvider
 * SEM nenhum `ThemeProvider` no app — então `setTheme` era no-op e o comando
 * "alternar tema" do Ctrl+K e o atalho de teclado não faziam nada. O import
 * compila e o lint passa, por isso ninguém notou; só um teste pega.
 */
describe('fonte única de tema', () => {
  it('nada em src/ importa next-themes (não tem provider, é no-op)', async () => {
    const { readFileSync, readdirSync, statSync } = await import('node:fs');
    const { join } = await import('node:path');

    const infratores: string[] = [];
    const varrer = (dir: string) => {
      for (const nome of readdirSync(dir)) {
        if (nome.startsWith('.') || nome === 'node_modules') continue;
        const p = join(dir, nome);
        if (statSync(p).isDirectory()) {
          varrer(p);
          continue;
        }
        if (!/\.tsx?$/.test(p) || /\.(test|spec)\.tsx?$/.test(p)) continue;
        if (/from ['"]next-themes['"]/.test(readFileSync(p, 'utf8'))) infratores.push(p);
      }
    };
    varrer('src');

    expect(infratores).toEqual([]);
  });
});
