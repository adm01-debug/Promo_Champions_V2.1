/**
 * F3098 — o formulário não pode oferecer provedor que a edge não entrega.
 *
 * O switch de `send-multichannel-message` devolve `provider_not_supported`
 * para qualquer case ausente. Se a UI listar um provedor sem case, o usuário
 * configura credenciais e o envio falha sempre.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PROVIDER_LABEL, SELECTABLE_PROVIDERS } from './multichannelHelpers';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EDGE = path.resolve(
  __dirname,
  '../../../supabase/functions/send-multichannel-message/index.ts'
);

function casesDeProvedor(): string[] {
  const source = fs.readFileSync(EDGE, 'utf8');
  return [...source.matchAll(/case "([a-z_]+)":/g)].map(m => m[1] ?? '');
}

describe('provedores do multichannel', () => {
  it('todo provedor selecionável tem case no envio da edge', () => {
    const cases = casesDeProvedor();
    const semCase = SELECTABLE_PROVIDERS.filter(p => !cases.includes(p));
    expect(semCase).toEqual([]);
  });

  it('messagebird continua com rótulo, mas não é selecionável', () => {
    expect(PROVIDER_LABEL.messagebird).toBe('MessageBird');
    expect(SELECTABLE_PROVIDERS).not.toContain('messagebird');
  });
});
