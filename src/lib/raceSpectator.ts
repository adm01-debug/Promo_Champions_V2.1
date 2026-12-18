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
 *
 * Correcao de 2026-12-18: a premissa de "0 linhas sem erro" deixou de valer. A
 * view perdeu o GRANT de `anon` em producao (medido pela chave publicavel:
 * `GET /rest/v1/race_spectator_view` responde 401 com
 * `{"code":"42501","message":"permission denied for view race_spectator_view"}`),
 * entao sem sessao a consulta FALHA em vez de voltar vazia. A tela caia em
 * "Nao foi possivel carregar a pista agora" e o estado `sem-acesso` -- com o
 * link de login -- virou codigo morto. Agora um erro de permissao sem sessao
 * tambem resolve para `sem-acesso`; erro de permissao COM sessao continua
 * sendo `erro`, porque ai e falha de verdade.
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
  /**
   * `true` quando o erro foi recusa de privilegio (SQLSTATE 42501 / HTTP 401),
   * e nao falha de rede ou da consulta.
   */
  erroDePermissao?: boolean;
}

export function decidirEstadoEspectador({
  carregando,
  erro,
  totalLinhas,
  autenticado,
  erroDePermissao = false,
}: EntradaEstadoEspectador): EstadoEspectador {
  // Recusa de privilegio sem sessao nao e falha: e exatamente "sem acesso".
  if (erro && erroDePermissao && !autenticado) return 'sem-acesso';
  if (erro) return 'erro';
  if (carregando) return 'carregando';
  if (totalLinhas === 0 && !autenticado) return 'sem-acesso';
  return 'pronto';
}
