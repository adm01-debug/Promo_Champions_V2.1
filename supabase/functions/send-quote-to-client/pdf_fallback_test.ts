// Guard-rail estático contra a volta do fallback que mandava link morto ao
// cliente: quando `createSignedUrl` falhava (ou o caminho não casava), a edge
// fazia `signedPdfUrl = quote.pdf_url`. O bucket `quote-pdfs` é privado
// (supabase/schema.sql cria com `public` = false; migration 20260402110607 faz
// `UPDATE storage.buckets SET public = false`) e `pdf_url` guarda o endereço
// `/storage/v1/object/public/quote-pdfs/...`, que responde 404 — o cliente
// recebia por e-mail e WhatsApp um link que não abre, com um `console.warn`.
//
// O mesmo padrão de `authz_test.ts`: a edge não tem harness de runtime aqui,
// então o contrato é travado na fonte.
import { assert, assertStringIncludes } from "https://deno.land/std@0.224.0/assert/mod.ts";

const sourceUrl = new URL("./index.ts", import.meta.url);

Deno.test("send-quote-to-client nunca reusa a URL pública quando a assinatura falha", async () => {
  const source = await Deno.readTextFile(sourceUrl);

  assert(
    !/signedPdfUrl\s*=\s*quote\.pdf_url/.test(source),
    "o fallback para a URL pública do bucket privado não pode voltar: manda link morto ao cliente",
  );
  assert(
    !/signed\?\.signedUrl\s*\?\?\s*quote\.pdf_url/.test(source),
    "o `??` para a URL pública é o mesmo fallback, escrito curto",
  );
  // A assinatura passa pelo validador compartilhado, não por regex solta.
  assertStringIncludes(source, 'from "../_shared/quote-pdf-url.ts"');
  assertStringIncludes(source, "extrairCaminhoPdf(");
  // O erro de assinatura precisa aparecer no log como erro, não como warn.
  assertStringIncludes(source, "[send-quote-to-client] PDF não anexado");
});

Deno.test("send-quote-to-client deixa o chamador distinguir proposta sem PDF", async () => {
  const source = await Deno.readTextFile(sourceUrl);

  // DECISÃO registrada no código: o envio segue sem o link (a mensagem ainda
  // tem valor), e a resposta diz que o PDF não foi anexado.
  assertStringIncludes(source, "pdf_attached: signedPdfUrl !== null");
  assertStringIncludes(source, "pdf_error: pdfError");
  assert(
    /let pdfError: string \| null = null/.test(source),
    "o motivo da falha precisa ser carregado até a resposta",
  );
});
