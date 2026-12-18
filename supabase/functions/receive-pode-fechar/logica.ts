/**
 * Leitura do sinal "venda.pode_fechar.v1" que o Zapp Web V2 envia quando o
 * cliente responde que o orçamento pode ser fechado.
 *
 * Contrato combinado no mural dos agentes (2026-12-15): o Zapp manda
 * `{ evento, telefone, nome, texto, externalId, connectionId, recebidoEm }`
 * com o header `x-zapp-secret`. Aqui só mora a parte pura: validar, normalizar
 * telefone e escolher o orçamento em aberto. Nada de rede.
 *
 * RN-24: WhatsApp não formaliza orçamento. Este sinal nunca muda status de
 * orçamento — ele abre uma tarefa para o vendedor enviar o e-mail de
 * formalização.
 */

export const EVENTO_PODE_FECHAR = "venda.pode_fechar.v1";

/** Janela de deduplicação: o Zapp pode reenviar o mesmo sinal em retry. */
export const JANELA_DEDUPE_MS = 30 * 60 * 1000;

/** Tamanho máximo do texto guardado na tarefa/atividade. */
export const MAX_TEXTO = 2000;

export interface SinalPodeFechar {
  evento: string;
  telefone: string;
  telefoneDigitos: string;
  nome: string | null;
  texto: string;
  externalId: string | null;
  connectionId: string | null;
  recebidoEm: string | null;
}

export type LeituraSinal =
  | { ok: true; sinal: SinalPodeFechar }
  | { ok: false; motivo: string };

export function somenteDigitos(valor: unknown): string {
  if (typeof valor !== "string") return "";
  return valor.replace(/\D/g, "");
}

/**
 * Normaliza para DDD + número (10 ou 11 dígitos), descartando o DDI 55.
 * Devolve null quando não há telefone plausível.
 */
export function telefoneDigitos(valor: unknown): string | null {
  let digitos = somenteDigitos(valor);
  if (digitos.length === 0) return null;
  if (digitos.length > 11 && digitos.startsWith("55")) digitos = digitos.slice(2);
  if (digitos.length < 10 || digitos.length > 11) return null;
  return digitos;
}

/** Últimos 8 dígitos: usado no LIKE do banco para achar o cliente formatado. */
export function sufixoBusca(digitos: string): string {
  return digitos.slice(-8);
}

export function chaveDeDedupe(sinal: SinalPodeFechar): string {
  const externo = sinal.externalId?.trim();
  if (externo) return `ext:${externo}`;
  return `tel:${sinal.telefoneDigitos}`;
}

function textoOpcional(valor: unknown, max: number): string | null {
  if (typeof valor !== "string") return null;
  const limpo = valor.trim();
  if (limpo.length === 0) return null;
  return limpo.slice(0, max);
}

export function lerSinal(body: unknown): LeituraSinal {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { ok: false, motivo: "corpo deve ser um objeto JSON" };
  }
  const bruto = body as Record<string, unknown>;

  const evento = textoOpcional(bruto.evento, 80);
  if (!evento) return { ok: false, motivo: "evento é obrigatório" };
  if (evento !== EVENTO_PODE_FECHAR && !evento.startsWith("venda.pode_fechar")) {
    return { ok: false, motivo: `evento inesperado: ${evento}` };
  }

  const digitos = telefoneDigitos(bruto.telefone);
  if (!digitos) return { ok: false, motivo: "telefone inválido ou ausente" };

  const texto = textoOpcional(bruto.texto, MAX_TEXTO) ?? "pode fechar";

  return {
    ok: true,
    sinal: {
      evento,
      telefone: String(bruto.telefone).trim().slice(0, 40),
      telefoneDigitos: digitos,
      nome: textoOpcional(bruto.nome, 200),
      texto,
      externalId: textoOpcional(bruto.externalId, 200),
      connectionId: textoOpcional(bruto.connectionId, 120),
      recebidoEm: textoOpcional(bruto.recebidoEm, 40),
    },
  };
}

/** Orçamento ainda em jogo: rascunho ou já enviado ao cliente. */
export function ehStatusAberto(status: string | null | undefined): boolean {
  return status === "draft" || status === "sent";
}

/**
 * Destino do aviso no app. Só existem estas rotas (src/routes/AppRoutes.tsx:332
 * `/tarefas` e :464 `/orcamentos`); o app é todo em PT-BR e qualquer outro
 * caminho cai no NotFound (:1303). Orçamentos não tem rota de detalhe por id —
 * o detalhe abre em diálogo —, então o id vai como parâmetro de busca e a
 * página o usa para abrir o QuoteDetailDialog direto naquele orçamento.
 */
export function rotaDoAviso(orcamentoId: string | null | undefined): string {
  return orcamentoId ? `/orcamentos?orcamento=${encodeURIComponent(orcamentoId)}` : "/tarefas";
}

export interface OrcamentoCandidato {
  id: string;
  status: string | null;
  created_at?: string | null;
}

/**
 * Escolhe o orçamento em aberto mais recente. Orçamento já aprovado/ganho não
 * entra: esse caso vira conferência manual pelo vendedor, não uma nova tarefa.
 */
export function escolherOrcamento<T extends OrcamentoCandidato>(linhas: T[]): T | null {
  const abertos = linhas.filter((l) => ehStatusAberto(l.status));
  if (abertos.length === 0) return null;
  return [...abertos].sort((a, b) => {
    const dataA = a.created_at ?? "";
    const dataB = b.created_at ?? "";
    if (dataA === dataB) return 0;
    return dataB.localeCompare(dataA);
  })[0];
}
