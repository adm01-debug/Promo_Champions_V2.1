import { describe, it, expect, afterEach } from 'vitest';
import { derivarImpressaoDigital, coletarSinaisDoDispositivo } from './deviceFingerprint';

/** Troca uma propriedade do ambiente do jsdom e devolve como desfazer. */
function trocar(alvo: object, prop: string, valor: unknown): () => void {
  const antes = Object.getOwnPropertyDescriptor(alvo, prop);
  Object.defineProperty(alvo, prop, { value: valor, configurable: true, writable: true });
  return () => {
    if (antes) Object.defineProperty(alvo, prop, antes);
    else delete (alvo as Record<string, unknown>)[prop];
  };
}

describe('derivarImpressaoDigital', () => {
  const desfazer: Array<() => void> = [];
  afterEach(() => {
    while (desfazer.length) desfazer.pop()?.();
  });

  it('é estável: o mesmo aparelho dá a mesma impressão em chamadas diferentes', () => {
    // Estabilidade é o requisito que decide se isso presta: impressão instável
    // transforma todo login em "aparelho novo" e manda e-mail toda vez.
    expect(derivarImpressaoDigital()).toBe(derivarImpressaoDigital());
  });

  it('tem formato fixo de 16 hexadecimais', () => {
    expect(derivarImpressaoDigital()).toMatch(/^[0-9a-f]{16}$/);
  });

  it('muda quando o aparelho muda (user agent diferente)', () => {
    const antes = derivarImpressaoDigital();
    desfazer.push(
      trocar(navigator, 'userAgent', 'Mozilla/5.0 (Outro Aparelho) Chrome/999')
    );
    expect(derivarImpressaoDigital()).not.toBe(antes);
  });

  it('muda quando a resolução de tela muda', () => {
    const antes = derivarImpressaoDigital();
    desfazer.push(trocar(screen, 'width', 4321));
    expect(derivarImpressaoDigital()).not.toBe(antes);
  });

  it('não coleta geolocalização nem canvas: só sinais já expostos pelo navegador', () => {
    // Guarda de LGPD: a lista de sinais é o contrato do que se coleta.
    const sinais = coletarSinaisDoDispositivo();
    expect(sinais).toHaveLength(8);
    expect(JSON.stringify(sinais)).not.toMatch(/latitude|longitude|geoloc|canvas/i);
  });
});
