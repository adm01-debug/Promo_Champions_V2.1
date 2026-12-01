import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Todo arquivo estático que o `index.html` e o `manifest.json` referenciam por
 * caminho absoluto precisa existir em `public/`.
 *
 * Nada em CI pegava isto: o `apple-touch-icon` apontava para
 * `/icons/icon-192x192.png` e a pasta `public/icons/` nem existe — ou seja, o
 * ícone que o iPhone usa ao salvar o app na tela inicial era um 404, e o
 * sistema caía no print da tela. Build passa, lint passa, typecheck passa.
 */
const RE_HREF_SRC =
  /(?:href|src|content)="(\/[^"]+\.(?:png|ico|svg|webp|jpg|jpeg|json|webmanifest))"/g;

function referenciasDe(arquivo: string): string[] {
  const texto = readFileSync(arquivo, 'utf8');
  return [...texto.matchAll(RE_HREF_SRC)].map(m => m[1]!);
}

describe('assets referenciados existem em public/', () => {
  it('index.html não aponta para arquivo inexistente', () => {
    const faltando = referenciasDe('index.html').filter(
      ref => !existsSync(join('public', ref))
    );
    expect(faltando).toEqual([]);
  });

  it('manifest.json não aponta para arquivo inexistente', () => {
    const faltando = referenciasDe('public/manifest.json').filter(
      ref => !existsSync(join('public', ref))
    );
    expect(faltando).toEqual([]);
  });
});
