import { encodeBase64 } from "https://deno.land/std@0.224.0/encoding/base64.ts";

export interface AnexoPdf {
  filename: string;
  /** base64, como o provedor de e-mail recebe. */
  content: string;
}

/** Teto do anexo: caixas corporativas costumam recusar acima disso. */
export const PDF_MAXIMO = 10 * 1024 * 1024;

/** Monta o anexo da proposta. Lança com o motivo quando o arquivo não serve. */
export function montarAnexoPdf(bytes: Uint8Array, numero: string | null | undefined): AnexoPdf {
  if (bytes.length === 0) throw new Error("PDF vazio");
  if (bytes.length > PDF_MAXIMO) throw new Error("PDF maior que 10 MB");
  if (new TextDecoder("latin1").decode(bytes.subarray(0, 5)) !== "%PDF-") {
    throw new Error("o arquivo guardado não é um PDF");
  }
  const nome = (numero ?? "").replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "");
  return { filename: `proposta${nome ? `-${nome}` : ""}.pdf`, content: encodeBase64(bytes) };
}
