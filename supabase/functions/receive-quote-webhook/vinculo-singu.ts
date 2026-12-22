/**
 * Vínculo do orçamento com o cadastro do Singu (dono de clientes e contatos).
 * Devolve só as colunas que vieram preenchidas, para um reenvio sem os campos
 * não apagar o vínculo já gravado. `null` quando não há nada a gravar.
 */
export interface VinculoSingu {
  singu_empresa_id?: string;
  singu_contato_id?: string;
}

function limpo(valor: unknown): string | null {
  if (typeof valor !== "string") return null;
  const t = valor.trim();
  return t.length > 0 ? t : null;
}

export function vinculoSinguDoOrcamento(
  quote: { singu_empresa_id?: unknown; singu_contato_id?: unknown },
): VinculoSingu | null {
  const empresa = limpo(quote.singu_empresa_id);
  const contato = limpo(quote.singu_contato_id);
  if (!empresa && !contato) return null;
  const out: VinculoSingu = {};
  if (empresa) out.singu_empresa_id = empresa;
  if (contato) out.singu_contato_id = contato;
  return out;
}
