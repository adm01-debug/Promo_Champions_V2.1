/**
 * Agregacao do widget "Funil de Pipeline".
 *
 * Antes deste modulo o widget consultava `.not('status','in','(completed,lost)')`:
 * won, closed e cancelled escapavam do filtro e apareciam como etapa do funil
 * aberto (STAGE_CONFIG rotulava won como 'Ganho' dentro do funil). E ordenava
 * as etapas por quantidade de negocios, entao a ordem das barras mudava
 * conforme o volume em vez de seguir o funil.
 */

/** Ordem canonica das etapas abertas, do topo do funil para o fim. */
export const ORDEM_DO_FUNIL = [
  'lead',
  'pending',
  'prospecting',
  'qualified',
  'proposal',
  'negotiation',
] as const;

export interface VendaDoFunil {
  status: string | null;
  amount: number | null;
}

export interface EtapaDoFunil {
  etapa: string;
  count: number;
  value: number;
}

function posicaoNoFunil(etapa: string): number {
  const i = (ORDEM_DO_FUNIL as readonly string[]).indexOf(etapa);
  return i === -1 ? ORDEM_DO_FUNIL.length : i;
}

/**
 * Agrupa as vendas por etapa e devolve na ordem do funil. Etapa desconhecida
 * (status fora do CHECK) vai para o fim, em ordem alfabetica, em vez de
 * desaparecer.
 */
export function etapasDoFunil(vendas: VendaDoFunil[]): EtapaDoFunil[] {
  const porEtapa = new Map<string, { count: number; value: number }>();
  for (const venda of vendas) {
    const etapa = venda.status || 'pending';
    const atual = porEtapa.get(etapa) ?? { count: 0, value: 0 };
    const valor = Number(venda.amount);
    porEtapa.set(etapa, {
      count: atual.count + 1,
      value: atual.value + (Number.isFinite(valor) ? valor : 0),
    });
  }
  return [...porEtapa.entries()]
    .map(([etapa, info]) => ({ etapa, count: info.count, value: info.value }))
    .sort(
      (a, b) =>
        posicaoNoFunil(a.etapa) - posicaoNoFunil(b.etapa) ||
        a.etapa.localeCompare(b.etapa)
    );
}

/** Mensagem curta para a falha da consulta, em vez de 'Pipeline limpo'. */
export function mensagemDeErro(error: unknown): string {
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === 'string' && message.trim() !== '') return message;
  }
  return 'Erro ao carregar o funil de pipeline.';
}
