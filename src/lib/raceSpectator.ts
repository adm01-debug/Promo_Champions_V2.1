/**
 * Estado da pagina publica da corrida (etapa 114 / achado A-81).
 *
 * A view `race_spectator_view` e `security_invoker = true`; depois do pacote de
 * hardening ela devolve 0 linhas para o papel anonimo — nao devolve erro. A
 * pagina antiga descartava o erro e caira em "Nenhum piloto na pista.", o que
 * fazia uma corrida lotada parecer pista vazia.
 *
 * Esta funcao separa tres situacoes que a tela antes misturava: falha real de
 * consulta, ausencia de acesso (anonimo) e ausencia legitima de dados.
 */

export type EstadoEspectador = 'carregando' | 'pronto' | 'erro' | 'sem-acesso';

export interface EntradaEstadoEspectador {
  /** `true` enquanto a primeira consulta nao terminou. */
  carregando: boolean;
  /** Mensagem de erro da consulta, quando houve. */
  erro: string | null;
  /** Quantidade de pilotos devolvida pela view. */
  totalLinhas: number;
  /** `true` quando existe sessao autenticada. */
  autenticado: boolean;
}

export function decidirEstadoEspectador({
  carregando,
  erro,
  totalLinhas,
  autenticado,
}: EntradaEstadoEspectador): EstadoEspectador {
  if (erro) return 'erro';
  if (carregando) return 'carregando';
  if (totalLinhas === 0 && !autenticado) return 'sem-acesso';
  return 'pronto';
}
