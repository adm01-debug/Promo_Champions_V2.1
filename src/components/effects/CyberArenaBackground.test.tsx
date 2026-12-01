import { render } from '@testing-library/react';
import { ReactNode } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { DashboardThemeProvider } from '@/contexts/DashboardThemeContext';
import { CyberArenaBackground } from './CyberArenaBackground';

/**
 * Regressão: este fundo pinta `bg-[#05060f]` em tela cheia num `z-[-1]`, e a
 * casca do app por cima é translúcida (`bg-background/50` e `bg-background/40`
 * em MainLayout). Como 'cyber' é o DEFAULT do eixo cyber/standard, o usuário
 * clicava no botão de tema, a classe `.light` entrava, os tokens claros
 * valiam — e a tela continuava escura. O modo claro não funcionava para
 * ninguém no estado padrão.
 *
 * Os dois eixos são independentes: cyber/standard é decoração, light/dark é o
 * tema. Decoração escura não pode se desenhar sobre tema claro.
 */
function envolver(children: ReactNode) {
  return render(<DashboardThemeProvider>{children}</DashboardThemeProvider>);
}

function definirModo(modo: 'light' | 'dark') {
  document.documentElement.classList.remove('light', 'dark');
  document.documentElement.classList.add(modo);
  localStorage.setItem('theme', modo);
}

describe('CyberArenaBackground', () => {
  beforeEach(() => {
    // 'cyber' é o default do contexto; deixa explícito para o teste não
    // depender de ordem de execução.
    localStorage.setItem('dashboard-style-theme', 'cyber');
  });

  it('não desenha nada no modo claro, mesmo com o eixo cyber ativo', () => {
    definirModo('light');
    const { container } = envolver(<CyberArenaBackground />);
    expect(container.innerHTML).toBe('');
  });

  it('desenha no modo escuro', () => {
    definirModo('dark');
    const { container } = envolver(<CyberArenaBackground />);
    expect(container.querySelector('.fixed')).toBeTruthy();
    expect(container.querySelector('canvas')).toBeTruthy();
  });

  it('não desenha quando o eixo é standard', () => {
    definirModo('dark');
    localStorage.setItem('dashboard-style-theme', 'standard');
    const { container } = envolver(<CyberArenaBackground />);
    expect(container.innerHTML).toBe('');
  });
});
