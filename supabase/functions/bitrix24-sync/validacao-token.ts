// T16 — Prova de que o refresh do Bitrix24 realmente renovou o token.
//
// `bitrix24-oauth?action=refresh` responder 2xx não basta: se a gravação do
// novo par falhar, o banco continua com o access_token expirado e o sync o
// reenviava, batendo 401 outra vez e atribuindo a culpa à API do Bitrix.
// Esta checagem é pura para poder ser testada sem rede nem banco.

export interface EstadoTokenRenovado {
  /** access_token lido do banco DEPOIS de chamar o refresh. */
  accessToken: string | null;
  /** `bitrix24_token_expires` lido junto (ISO) ou null. */
  expiresAt: string | null;
  /** Token que estava em uso antes do refresh, quando conhecido. */
  tokenAnterior?: string | null;
  agoraMs?: number;
}

export interface ResultadoValidacaoToken {
  usavel: boolean;
  /** Motivo da recusa, para o log estruturado. */
  motivo?: string;
}

export function validarTokenRenovado(
  estado: EstadoTokenRenovado,
): ResultadoValidacaoToken {
  const agoraMs = estado.agoraMs ?? Date.now();

  if (!estado.accessToken) {
    return { usavel: false, motivo: "sem_access_token_no_banco" };
  }

  const expiraEm = estado.expiresAt ? new Date(estado.expiresAt).getTime() : NaN;
  if (!Number.isFinite(expiraEm)) {
    return { usavel: false, motivo: "expiracao_ausente_ou_invalida" };
  }
  if (expiraEm - agoraMs <= 0) {
    return { usavel: false, motivo: "token_persistido_ja_expirado" };
  }
  if (
    estado.tokenAnterior != null &&
    estado.accessToken === estado.tokenAnterior
  ) {
    return { usavel: false, motivo: "token_inalterado_apos_refresh" };
  }

  return { usavel: true };
}
