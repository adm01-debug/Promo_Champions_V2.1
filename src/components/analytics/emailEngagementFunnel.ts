/**
 * Funil de engajamento de e-mail a partir das metricas reais.
 *
 * Antes a tela de Email Analytics mostrava 100% / 24.5% / 3.2% escritos no
 * JSX (e uma barra de 13.1% que nem batia com o 3.2% exibido). Nenhum desses
 * numeros lia dado. Aqui a derivacao fica em funcao pura e testada.
 */

export interface MetricasDoFunilDeEmail {
  totalSent: number;
  successRate: number;
  openRate: number;
  clickRate: number;
}

export interface EtapaDeEngajamento {
  etapa: string;
  pct: number;
}

/** Percentual valido para exibicao: ignora NaN/Infinity e limita a 0..100. */
export function percentualExibivel(valor: number): number {
  if (!Number.isFinite(valor)) return 0;
  if (valor < 0) return 0;
  if (valor > 100) return 100;
  return valor;
}

export function etapasDeEngajamento(
  metricas: MetricasDoFunilDeEmail
): EtapaDeEngajamento[] {
  return [
    { etapa: 'Entregues', pct: percentualExibivel(metricas.successRate) },
    { etapa: 'Abertos', pct: percentualExibivel(metricas.openRate) },
    { etapa: 'Clicados', pct: percentualExibivel(metricas.clickRate) },
  ];
}

export function mensagemDeErro(error: unknown): string {
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === 'string' && message.trim().length > 0) return message;
  }
  return 'Erro ao carregar o funil de engajamento de e-mail.';
}
