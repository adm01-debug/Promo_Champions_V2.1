// SEC-08 - canario do USE_USER_CLIENT_${FN_NAME}.
//
// O playbook do SEC-08 manda migrar ~50 funcoes de service_role para
// getUserClient "em canario", com rollback trivial. Sem esta peca o canario nao
// existia: a migracao era all-or-nothing e o proprio documento pedia algo que
// nao estava implementado.
//
// Como funciona: a funcao continua com o client de service_role, mas ganha um
// interuptor por flag. Desligada (default) nada muda. Ligada, os dados passam a
// ser lidos/escritos com o client do usuario e a RLS vale - exatamente o que a
// migracao final vai fazer, mas reversivel em segundos sem deploy de codigo.
//
// Modulo puro de proposito: sem Deno.env, sem rede. Testado em
// auth-client-canary_test.ts.

/** Nome da flag de uma funcao. Ex.: `auto-enroll-cadence` -> `USE_USER_CLIENT_AUTO_ENROLL_CADENCE`. */
export function nomeDaFlag(funcao: string): string {
  if (!funcao || !funcao.trim()) {
    throw new Error("nomeDaFlag: nome de funcao vazio");
  }
  // A flag e uma variavel de ambiente: so [A-Z0-9_]. Hifen, ponto e espaco viram "_".
  const normalizado = funcao.trim().toUpperCase().replace(/[^A-Z0-9]+/g, "_");
  return `USE_USER_CLIENT_${normalizado}`;
}

/**
 * Le um valor de flag e decide se o canario esta ligado.
 *
 * Aceita as formas que aparecem na pratica em secret/var de projeto,
 * `supabase secrets set` e arquivo `.env`, sem espaco no fim (quebra comum).
 * Qualquer outro valor - inclusive vazio e `0` - mantem o desligado: o default
 * seguro e nao mudar o comportamento de producao.
 *
 * @param valor - o que veio do ambiente, ou `undefined` se a flag nao existe.
 */
export function canarioLigado(valor: string | undefined | null): boolean {
  if (valor == null) return false;
  const v = valor.trim().toLowerCase();
  return v === "1" || v === "true" || v === "on" || v === "yes";
}

/**
 * Decide qual client a funcao usa. `true` = client do usuario (RLS ligada),
 * `false` = client de service_role (atual).
 *
 * Ler a flag por parametro em vez de `Deno.env.get` aqui permite testar a
 * decisao sem subir runtime Deno.
 */
export function usaClientDoUsuario(funcao: string, ambiente: Record<string, string | undefined>): boolean {
  return canarioLigado(ambiente[nomeDaFlag(funcao)]);
}