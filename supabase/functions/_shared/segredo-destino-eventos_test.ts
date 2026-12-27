import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { segredoDoDestino } from './segredo-destino-eventos.ts';

const cofre = (data: unknown, error: unknown = null) => {
  const pedidos: string[] = [];
  return {
    pedidos,
    rpc: (_nome: string, args: Record<string, unknown>) => {
      pedidos.push(String(args.p_nome));
      return Promise.resolve({ data, error });
    },
  };
};

Deno.test('segredo do destino: variável vence, cofre é a reserva, erro não vira segredo', async () => {
  Deno.env.set('PROMO_EVENTOS_PROVA', 'da-variavel');
  const c = cofre('do-cofre');
  assertEquals(await segredoDoDestino(c, 'PROMO_EVENTOS_PROVA'), 'da-variavel');
  assertEquals(c.pedidos, []);
  Deno.env.delete('PROMO_EVENTOS_PROVA');
  assertEquals(await segredoDoDestino(c, 'PROMO_EVENTOS_PROVA'), 'do-cofre');
  assertEquals(await segredoDoDestino(cofre(''), 'PROMO_EVENTOS_PROVA'), undefined);
  assertEquals(await segredoDoDestino(cofre('x', { message: 'fora' }), 'PROMO_EVENTOS_PROVA'), undefined);
});

Deno.test('segredo do destino: nome fora do prefixo não lê variável da function', async () => {
  Deno.env.set('OUTRA_VARIAVEL_PROVA', 'nao-pode');
  assertEquals(await segredoDoDestino(cofre(null), 'OUTRA_VARIAVEL_PROVA'), undefined);
  Deno.env.delete('OUTRA_VARIAVEL_PROVA');
});
