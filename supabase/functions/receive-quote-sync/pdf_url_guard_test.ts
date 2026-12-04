// Guard-rail estático: `pdf_url` está em QUOTE_COLUMNS, então o payload externo
// do fluxo V4 grava direto em `public.quotes`, e o front abre esse valor
// (src/components/quotes/QuoteDetailDialog.tsx). Sem validação de origem, um
// emissor externo transformava o CRM em redirecionador para endereço de
// terceiro. A lógica do validador tem teste próprio em
// `_shared/quote-pdf-url_test.ts`; aqui travamos a ligação dele ao handler.
import { assert, assertStringIncludes } from "https://deno.land/std@0.224.0/assert/mod.ts";

const sourceUrl = new URL("./index.ts", import.meta.url);

Deno.test("receive-quote-sync valida a origem de pdf_url antes de gravar em quotes", async () => {
  const source = await Deno.readTextFile(sourceUrl);

  assertStringIncludes(source, 'from "../_shared/quote-pdf-url.ts"');
  assertStringIncludes(source, 'ehUrlPdfDoProjeto(pdfUrlRecebida, Deno.env.get("SUPABASE_URL"))');
  assertStringIncludes(source, '"pdf_url_invalid"');

  // A recusa tem de acontecer ANTES da reserva de dedupe e da escrita, senão o
  // correlation_key fica queimado e o retry legítimo vira duplicate_ignored.
  const validacaoEm = source.indexOf("pdfUrlRecebida");
  const dedupeEm = source.indexOf('.from("webhook_inbound_dedupe")\n    .insert(');
  assert(validacaoEm >= 0, "a validação de pdf_url deve existir no handler V4");
  assert(dedupeEm >= 0, "a reserva de dedupe deve existir");
  assert(
    validacaoEm < dedupeEm,
    "pdf_url inválido deve ser recusado antes de reservar a deduplicação",
  );

  // Se a coluna sair da lista aceita, esta validação perde sentido — e o
  // contrário também: voltar a coluna sem validação reabre o buraco.
  assertStringIncludes(source, '"pdf_url",');
});
