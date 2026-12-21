import { describe, it, expect, vi } from 'vitest';
import { irParaSegundo } from './audioSeek';

function criarAudio(duracao?: number) {
  const el = document.createElement('audio');
  el.play = vi.fn().mockResolvedValue(undefined);
  if (duracao !== undefined) {
    Object.defineProperty(el, 'duration', { value: duracao, configurable: true });
  }
  return el;
}

describe('irParaSegundo', () => {
  it('move o tempo e dá play no trecho pedido', () => {
    const el = criarAudio();

    expect(irParaSegundo(el, 125)).toBe(true);
    expect(el.currentTime).toBe(125);
    expect(el.play).toHaveBeenCalledTimes(1);
  });

  it('não quebra quando ainda não há áudio montado', () => {
    expect(irParaSegundo(null, 10)).toBe(false);
    expect(irParaSegundo(undefined, 10)).toBe(false);
  });

  it('não deixa o tempo sair da faixa da gravação', () => {
    const curto = criarAudio(60);
    irParaSegundo(curto, 600);
    expect(curto.currentTime).toBe(60);

    const negativo = criarAudio(60);
    irParaSegundo(negativo, -5);
    expect(negativo.currentTime).toBe(0);
  });

  it('ignora segundo inválido em vez de zerar o player', () => {
    const el = criarAudio();
    el.currentTime = 30;

    expect(irParaSegundo(el, Number.NaN)).toBe(false);
    expect(el.currentTime).toBe(30);
    expect(el.play).not.toHaveBeenCalled();
  });

  it('engole a rejeição de play quando o navegador bloqueia autoplay', () => {
    const el = criarAudio();
    el.play = vi.fn().mockRejectedValue(new Error('NotAllowedError'));

    expect(() => irParaSegundo(el, 10)).not.toThrow();
    expect(el.currentTime).toBe(10);
  });
});
