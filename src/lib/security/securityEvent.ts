/**
 * Validação do registro manual de evento de segurança
 * (`log_security_event`). Espelha as regras da função no banco para que o
 * formulário recuse antes de ir à rede.
 */

export const SEVERIDADES_EVENTO = ['low', 'medium', 'high', 'critical'] as const;
export type SeveridadeEvento = (typeof SEVERIDADES_EVENTO)[number];

export const ROTULO_SEVERIDADE: Record<SeveridadeEvento, string> = {
  low: 'Baixa',
  medium: 'Média',
  high: 'Alta',
  critical: 'Crítica',
};

export const LIMITE_TIPO_EVENTO = 100;
export const LIMITE_DESCRICAO_EVENTO = 4000;

export interface EventoManual {
  tipo: string;
  severidade: string;
  descricao: string;
}

export interface EventoManualNormalizado {
  tipo: string;
  severidade: SeveridadeEvento;
  descricao: string;
}

export type ResultadoValidacaoEvento =
  | { ok: true; evento: EventoManualNormalizado }
  | { ok: false; erros: Partial<Record<keyof EventoManual, string>> };

export function validarEventoManual(entrada: EventoManual): ResultadoValidacaoEvento {
  const tipo = entrada.tipo.trim();
  const descricao = entrada.descricao.trim();
  const erros: Partial<Record<keyof EventoManual, string>> = {};

  if (tipo.length < 1) erros.tipo = 'Informe o tipo do evento.';
  else if (tipo.length > LIMITE_TIPO_EVENTO)
    erros.tipo = `O tipo aceita até ${LIMITE_TIPO_EVENTO} caracteres.`;

  if (!(SEVERIDADES_EVENTO as readonly string[]).includes(entrada.severidade))
    erros.severidade = 'Escolha a severidade.';

  if (descricao.length < 1) erros.descricao = 'Descreva o evento.';
  else if (descricao.length > LIMITE_DESCRICAO_EVENTO)
    erros.descricao = `A descrição aceita até ${LIMITE_DESCRICAO_EVENTO} caracteres.`;

  if (Object.keys(erros).length > 0) return { ok: false, erros };
  return {
    ok: true,
    evento: { tipo, severidade: entrada.severidade as SeveridadeEvento, descricao },
  };
}

/** Código ISO 3166-1 alfa-2 em maiúsculas, ou `null` se não for válido. */
export function normalizarCodigoPais(entrada: string): string | null {
  const codigo = entrada.trim().toUpperCase();
  return /^[A-Z]{2}$/.test(codigo) ? codigo : null;
}

/** E-mail minúsculo e sem espaços, ou `null` se o formato for inválido. */
export function normalizarEmail(entrada: string): string | null {
  const email = entrada.trim().toLowerCase();
  if (email.length < 3 || email.length > 320) return null;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}
