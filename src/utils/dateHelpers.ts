import { toBusinessDate } from '@/lib/date';

/**
 * YYYY-MM-DD no fuso do negocio (America/Sao_Paulo), nao no fuso do navegador.
 *
 * Etapa 064 (A-131): antes esta funcao usava `format` do date-fns, que resolve
 * no fuso do aparelho. O mesmo `due_date` saia com um dia a mais para quem
 * abrisse a tela em Brasilia depois das 21h, e as edge functions -- que usam
 * `_shared/business-date.ts` -- discordavam do front na virada do dia. Agora
 * as duas camadas sao a mesma implementacao.
 *
 * Preferida sobre `new Date().toISOString().split('T')[0]` em qualquer filtro,
 * agregacao, `due_date` ou nome de arquivo exportado.
 */
export function getLocalISODate(date: Date = new Date()): string {
  return toBusinessDate(date);
}
