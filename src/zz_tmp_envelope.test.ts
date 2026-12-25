import { expect, it, vi } from 'vitest';

const enviados: string[] = [];
vi.mock('@sentry/react', async original => {
  const real = (await original()) as typeof import('@sentry/react');
  return {
    ...real,
    init: (o: Parameters<typeof real.init>[0]) =>
      real.init({
        ...o,
        transport: t =>
          real.createTransport(t, async r => {
            enviados.push(
              typeof r.body === 'string' ? r.body : new TextDecoder().decode(r.body)
            );
            return { statusCode: 200 };
          }),
      }),
  };
});
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: () => ({ insert: async () => ({ error: null }) }) },
}));

it('envelope real não leva dado de pessoa', async () => {
  vi.stubEnv('VITE_SENTRY_DSN', 'https://abc@o1.ingest.de.sentry.io/1');
  window.history.pushState({}, '', '/clientes?nome=PLANTADOquery');
  window.fetch = (async () => new Response('{}', { status: 500 })) as typeof fetch;
  const Sentry = await import('@sentry/react');
  const { initErrorTracking, captureError } = await import('@/lib/errorTracking');
  const { logger } = await import('@/lib/log/logger');
  initErrorTracking();
  await new Promise(r => setTimeout(r, 1000));
  console.log('PLANTADOconsole');
  console.warn('aviso PLANTADOaviso');
  console.error('Falha ao salvar:', { nome: 'PLANTADOobjeto', code: '23505' });
  logger.for('tela').error('evento_falhou', { cliente: 'PLANTADOextra' });
  captureError(new Error('Failing row contains (1, PLANTADOlinha).'), {
    metadata: { queryKey: '["busca","PLANTADObusca"]' },
  });
  document.body.innerHTML = '<button aria-label="Excluir PLANTADOrotulo">x</button>';
  document.querySelector('button')!.click();
  await fetch('https://p.supabase.co/rest/v1/clientes?nome=ilike.*PLANTADOfiltro*');
  window.dispatchEvent(
    Object.assign(new Event('unhandledrejection'), {
      reason: { nome: 'PLANTADOrejeicao' },
      promise: Promise.resolve(),
    })
  );
  Sentry.captureException({ message: 'objeto solto', nome: 'PLANTADOsolto' });
  await Sentry.flush(3000);
  const tudo = enviados.join('\n');
  process.stdout.write(
    `envelopes ${enviados.length} VAZOU: ${JSON.stringify(tudo.match(/.{0,60}PLANTADO\w*/g))}\n` +
      `valores ${JSON.stringify([...tudo.matchAll(/"type":"\w*Error","value":"([^"]{0,60})/g)].map(m => m[1]))}\n`
  );
  expect(tudo).not.toMatch(/PLANTADO/);
  expect(tudo).toContain('23505');
}, 30000);
