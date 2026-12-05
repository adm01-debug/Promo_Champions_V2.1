// T16 — Persistência do par de tokens do Bitrix24.
//
// Separado do index.ts para ser testável sem subir o `Deno.serve`.
//
// Por que validar antes de gravar: `portfolio_settings.setting_value` é
// NOT NULL (supabase/schema.sql:3575). Se o Bitrix24 responder 200 sem
// `refresh_token` ou sem `expires_in`, o lote de três linhas falha inteiro e o
// access_token ANTIGO continua no banco. Quem chamou precisa saber disso: o
// callback não pode anunciar "autorizado" e o `?action=refresh` não pode
// responder `success: true`, senão o bitrix24-sync reusa o token expirado.

export interface TokensBitrix24 {
  access_token?: unknown;
  refresh_token?: unknown;
  expires_in?: unknown;
}

/** Cliente mínimo exigido para gravar: facilita o teste sem service_role. */
export interface GravadorPortfolioSettings {
  from(tabela: string): {
    upsert(
      linhas: Array<Record<string, string>>,
      opcoes: { onConflict: string },
    ): {
      select(colunas: string): PromiseLike<{
        data: unknown[] | null;
        error: { message: string } | null;
      }>;
    };
  };
}

export const CHAVES_TOKEN_BITRIX24 = [
  "bitrix24_access_token",
  "bitrix24_refresh_token",
  "bitrix24_token_expires",
] as const;

/**
 * Grava access_token, refresh_token e a expiração calculada.
 * Devolve `null` quando as três linhas foram gravadas, ou o motivo da falha.
 */
export async function persistirTokensBitrix24(
  gravador: GravadorPortfolioSettings,
  tokens: TokensBitrix24,
  agoraMs: number = Date.now(),
): Promise<string | null> {
  const accessToken = tokens.access_token;
  const refreshToken = tokens.refresh_token;
  const expiresIn = Number(tokens.expires_in);

  if (typeof accessToken !== "string" || accessToken.length === 0) {
    return "bitrix24_token_sem_access_token";
  }
  if (typeof refreshToken !== "string" || refreshToken.length === 0) {
    return "bitrix24_token_sem_refresh_token";
  }
  if (!Number.isFinite(expiresIn) || expiresIn <= 0) {
    return "bitrix24_token_sem_expires_in";
  }

  const { data, error } = await gravador.from("portfolio_settings").upsert(
    [
      {
        setting_key: "bitrix24_access_token",
        setting_value: accessToken,
        description: "Bitrix24 OAuth2 access token",
      },
      {
        setting_key: "bitrix24_refresh_token",
        setting_value: refreshToken,
        description: "Bitrix24 OAuth2 refresh token",
      },
      {
        setting_key: "bitrix24_token_expires",
        setting_value: new Date(agoraMs + expiresIn * 1000).toISOString(),
        description: "Bitrix24 token expiration time",
      },
    ],
    { onConflict: "setting_key" },
  ).select("setting_key");

  if (error) return `bitrix24_token_persist_failed:${error.message}`;
  // Zero/parcial sem erro = linha filtrada (RLS) ou gravação incompleta.
  if ((data?.length ?? 0) !== CHAVES_TOKEN_BITRIX24.length) {
    return "SEM_PERMISSAO:bitrix24_token_persist_incompleto";
  }
  return null;
}
