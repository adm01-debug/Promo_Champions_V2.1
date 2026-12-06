/**
 * Regras de leitura das filas de saída (outbox) do sistema.
 *
 * POR QUE ISSO EXISTE
 *
 * `supply_outbox` (pedido que vai para o fornecedor) e `winloss_webhook_outbox`
 * (aviso de ganho/perda que vai para o parceiro) têm RLS de leitura para
 * admin/gestor desde que nasceram, e nenhuma tela nunca as leu. Resultado:
 * quando uma entrega trava — `status = 'dead'` depois das tentativas, ou
 * `pending` com `next_attempt_at` no passado porque o cron parou — ninguém
 * vê. O pedido não chega ao fornecedor e o dono descobre pelo cliente.
 *
 * Lógica pura (sem Supabase, sem React) para a classificação ter teste próprio.
 */

/** Uma linha de outbox, no formato comum às duas tabelas. */
export interface LinhaDeFila {
  id: string;
  status: string;
  attempts: number;
  last_error: string | null;
  next_attempt_at: string;
  created_at: string;
  event: string;
  /** Pedido (supply) ou venda (win/loss) a que a linha se refere. */
  referencia: string;
}

export type Severidade = 'morta' | 'atrasada' | 'processando' | 'na_fila';

/**
 * Severidade de uma linha, do pior para o normal.
 *
 * `dead` = o sistema desistiu: só volta a andar com ação humana.
 * `pending` com horário de nova tentativa já vencido = o cron não está
 * passando; a linha está parada, não esperando.
 * `processing` velho = travou no meio de uma entrega.
 */
export function severidadeDaLinha(linha: LinhaDeFila, agoraMs: number): Severidade {
  if (linha.status === 'dead') return 'morta';
  if (linha.status === 'processing') return 'processando';
  if (linha.status === 'pending' && Date.parse(linha.next_attempt_at) < agoraMs) {
    return 'atrasada';
  }
  return 'na_fila';
}

/** Só o que exige ação: fila normal (`na_fila`) não polui o painel. */
export function linhasTravadas(linhas: LinhaDeFila[], agoraMs: number): LinhaDeFila[] {
  return linhas.filter(l => severidadeDaLinha(l, agoraMs) !== 'na_fila');
}

export function rotuloDaSeveridade(s: Severidade): string {
  switch (s) {
    case 'morta':
      return 'Parada — desistiu';
    case 'atrasada':
      return 'Atrasada';
    case 'processando':
      return 'Em entrega';
    default:
      return 'Na fila';
  }
}

/**
 * Ordena pelo que o dono precisa olhar primeiro: morta, atrasada, processando;
 * dentro da mesma severidade, a mais antiga na frente.
 */
export function ordenarPorUrgencia(
  linhas: LinhaDeFila[],
  agoraMs: number
): LinhaDeFila[] {
  const peso: Record<Severidade, number> = {
    morta: 0,
    atrasada: 1,
    processando: 2,
    na_fila: 3,
  };
  return [...linhas].sort((a, b) => {
    const d = peso[severidadeDaLinha(a, agoraMs)] - peso[severidadeDaLinha(b, agoraMs)];
    if (d !== 0) return d;
    return Date.parse(a.created_at) - Date.parse(b.created_at);
  });
}

/** Mensagem de erro curta: o log inteiro não cabe e esconde o resto da linha. */
export function erroCurto(erro: string | null, limite = 160): string | null {
  if (!erro) return null;
  const limpo = erro.replace(/\s+/g, ' ').trim();
  if (limpo.length === 0) return null;
  return limpo.length > limite ? `${limpo.slice(0, limite - 1)}…` : limpo;
}
