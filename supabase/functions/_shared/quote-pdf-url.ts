/**
 * Validação de `quotes.pdf_url`.
 *
 * Por que existe: `receive-quote-sync` aceita `pdf_url` no payload externo
 * (QUOTE_COLUMNS) e gravava a string crua em `public.quotes`. O front abria
 * esse valor (`QuoteDetailDialog`), então um emissor externo conseguia
 * transformar o CRM em redirecionador para endereço de terceiro.
 *
 * O único valor legítimo é um objeto do bucket `quote-pdfs` do PRÓPRIO projeto
 * — bucket privado (`supabase/schema.sql`: `public` = false;
 * migration 20260402110607:38 `UPDATE storage.buckets SET public = false`).
 * O formato gravado historicamente é a URL pública
 * `<SUPABASE_URL>/storage/v1/object/public/quote-pdfs/<caminho>`; quem lê
 * extrai o caminho e assina na hora.
 */

const PREFIXO_STORAGE = "/storage/v1/object/";

/**
 * O bucket tem de ser o SEGMENTO de bucket, não um marcador em qualquer
 * posição. Com `indexOf("/quote-pdfs/")` a URL
 * `<origem>/storage/v1/object/public/avatars/x/quote-pdfs/evil.pdf` era
 * aprovada e o caminho extraído virava `evil.pdf` — o guard parecia fechado e
 * não estava. Ancorado no início, e com o prefixo de storage opcional porque
 * `receive-quote-webhook/index.ts:310` grava a URL pública completa enquanto
 * valores de legado podem vir como `/quote-pdfs/<caminho>`.
 */
const PADRAO_CAMINHO =
  /^(?:\/storage\/v1\/object\/(?:public|sign|authenticated))?\/quote-pdfs\/(.+)$/;

/** Tamanho máximo aceito, para não gravar texto arbitrário na coluna. */
export const MAX_PDF_URL_LENGTH = 1024;

/**
 * `true` somente quando `valor` é uma URL de objeto do bucket `quote-pdfs`
 * hospedada na mesma origem de `supabaseUrl`.
 *
 * Checa a origem com `URL`, não com `startsWith` em string, porque
 * `https://usyxfpqlsspldubptrdl.supabase.co.evil.com/...` passaria num
 * `startsWith` ingênuo do host.
 */
export function ehUrlPdfDoProjeto(valor: unknown, supabaseUrl: string | undefined): boolean {
  if (typeof valor !== "string" || valor.length === 0 || valor.length > MAX_PDF_URL_LENGTH) {
    return false;
  }
  if (!supabaseUrl) return false;

  let origemEsperada: string;
  try {
    origemEsperada = new URL(supabaseUrl).origin;
  } catch {
    return false;
  }

  let url: URL;
  try {
    url = new URL(valor);
  } catch {
    // Caminho relativo não é aceito: o chamador não tem como saber a origem.
    return false;
  }

  if (url.origin !== origemEsperada) return false;
  if (!url.pathname.startsWith(PREFIXO_STORAGE)) return false;

  return extrairCaminhoPdf(url.pathname) !== null;
}

/**
 * Extrai o caminho do objeto dentro do bucket `quote-pdfs`.
 *
 * @returns o caminho já decodificado, ou `null` quando não há bucket
 *          `quote-pdfs` no endereço ou o caminho dentro dele é vazio.
 *          `null` em vez de string vazia de propósito: string vazia viraria
 *          `createSignedUrl("")`, que falha com erro obscuro.
 */
export function extrairCaminhoPdf(caminhoOuUrl: string): string | null {
  if (typeof caminhoOuUrl !== "string" || caminhoOuUrl.length === 0) return null;

  // Query e fragmento não fazem parte do caminho do objeto. Sem normalizar,
  // `.../real.pdf?download=1` extraía `real.pdf?download=1`: `ehUrlPdfDoProjeto`
  // aprovava (ela já olhava `url.pathname`) e `createSignedUrl` nunca achava o
  // objeto — guard aprovado e assinatura que nunca sai.
  let caminho: string;
  try {
    caminho = new URL(caminhoOuUrl).pathname;
  } catch {
    // Não é URL absoluta: trata como caminho e corta query/fragmento à mão.
    caminho = caminhoOuUrl.split("#")[0].split("?")[0];
  }

  const casado = PADRAO_CAMINHO.exec(caminho);
  if (!casado) return null;

  const bruto = casado[1];
  if (bruto.length === 0) return null;

  let decodificado: string;
  try {
    decodificado = decodeURIComponent(bruto);
  } catch {
    // Percent-encoding inválido (ex.: "%zz") — não é caminho nosso.
    return null;
  }

  if (decodificado.trim().length === 0) return null;
  // `..` sairia do prefixo do dono do arquivo, que é o que as policies de
  // storage usam para autorizar (storage.foldername(name))[1].
  if (decodificado.split("/").some((parte) => parte === "..")) return null;

  return decodificado;
}
