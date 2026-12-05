import '@testing-library/jest-dom/vitest';
import { vi, afterEach, beforeEach } from 'vitest';
import { cleanup, configure } from '@testing-library/react';
import {
  installConsoleGuard,
  resetConsoleGuard,
  unexpectedConsoleOutput,
} from './consoleGuard';

// Teto de espera de findBy*/waitFor. O padrão do Testing Library é 1000ms e o
// teste passa a maior parte dele esperando o `lazy()` do React resolver um
// chunk com recharts — que no runner frio estoura esse teto de forma aleatória.
// Medido em 05/12: PricingIntelligenceHub.test.tsx levou 1549ms na tentativa que
// reprovou e 1513ms na que passou logo depois; o job `Unit Tests` do PR Checks
// registrou como Flaky, mas o deploy.yml roda sem retry e o release parou.
// 8000ms não deixa o teste mais lento no caminho feliz (a espera termina quando
// o elemento aparece) e fica abaixo do testTimeout de 15000ms do vitest.config.ts.
configure({ asyncUtilTimeout: 8000 });

// Mock Supabase
vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({
    auth: {
      getSession: vi.fn(() => Promise.resolve({ data: { session: null }, error: null })),
      onAuthStateChange: vi.fn(() => ({
        data: { subscription: { unsubscribe: vi.fn() } },
      })),
    },
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      insert: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      delete: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      single: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockReturnThis(),
    })),
  })),
}));

// Mocks abaixo dependem de `window` — só aplicam no environment jsdom.
// Testes com `// @vitest-environment node` pulam este bloco.
if (typeof window !== 'undefined') {
  global.ResizeObserver = class ResizeObserverMock {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
  };

  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation(query => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

installConsoleGuard();

beforeEach(() => {
  resetConsoleGuard();
});

afterEach(() => {
  cleanup();

  // Etapa 149: saída de console não declarada reprova o teste. Se o erro é o
  // objeto do teste, declare-o com allowConsoleError/allowConsoleWarn.
  const unexpected = unexpectedConsoleOutput();
  if (unexpected.length > 0) {
    resetConsoleGuard();
    throw new Error(
      `Saída inesperada no console durante o teste:\n${unexpected.join('\n')}\n` +
        'Declare a exceção com allowConsoleError()/allowConsoleWarn() se for intencional.'
    );
  }
});
