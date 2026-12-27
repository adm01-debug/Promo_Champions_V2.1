// Segredo de assinatura de um destino do barramento (evento_destinos.segredo_env).
//
// Variável da function primeiro; sem ela, o cofre do banco (kit promo-tarefas 0.20+). Só nomes
// com o prefixo PROMO_EVENTOS_ são lidos do ambiente, como o CHECK da tabela já obriga.
interface ClienteDeRpc {
  rpc(nome: string, args: Record<string, unknown>): PromiseLike<{ data: unknown; error: unknown }>;
}

export async function segredoDoDestino(
  cliente: ClienteDeRpc,
  nomeEnv: string,
): Promise<string | undefined> {
  const env = nomeEnv.startsWith('PROMO_EVENTOS_') ? Deno.env.get(nomeEnv) : undefined;
  if (env) return env;
  const { data, error } = await cliente.rpc('eventos_segredo_destino', { p_nome: nomeEnv });
  return !error && typeof data === 'string' && data !== '' ? data : undefined;
}
