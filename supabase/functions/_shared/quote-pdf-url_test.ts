import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { ehUrlPdfDoProjeto, extrairCaminhoPdf, MAX_PDF_URL_LENGTH } from "./quote-pdf-url.ts";

// `receive-quote-sync` aceitava `pdf_url` do payload externo e gravava a string
// crua em `public.quotes`; o front abria esse valor. Estes testes travam o
// validador que impede o CRM de virar redirecionador para fora.

const PROJETO = "https://usyxfpqlsspldubptrdl.supabase.co";

Deno.test("ehUrlPdfDoProjeto: aceita objeto do bucket quote-pdfs do próprio projeto", () => {
  assertEquals(
    ehUrlPdfDoProjeto(
      `${PROJETO}/storage/v1/object/public/quote-pdfs/usuario-1/ORC-123.pdf`,
      PROJETO,
    ),
    true,
  );
  // Caminho assinado também é do projeto.
  assertEquals(
    ehUrlPdfDoProjeto(
      `${PROJETO}/storage/v1/object/sign/quote-pdfs/usuario-1/ORC-123.pdf`,
      PROJETO,
    ),
    true,
  );
  // Nome com espaço chega percent-encoded.
  assertEquals(
    ehUrlPdfDoProjeto(
      `${PROJETO}/storage/v1/object/public/quote-pdfs/usuario-1/Or%C3%A7amento%20123.pdf`,
      PROJETO,
    ),
    true,
  );
});

Deno.test("ehUrlPdfDoProjeto: recusa host de terceiro, que era o redirecionamento aberto", () => {
  // Esta era exatamente a string que o payload externo conseguia gravar.
  assertEquals(
    ehUrlPdfDoProjeto("https://evil.example/storage/v1/object/public/quote-pdfs/x.pdf", PROJETO),
    false,
  );
  // Host que só COMEÇA com o do projeto: por isso a checagem é por origem.
  assertEquals(
    ehUrlPdfDoProjeto(
      "https://usyxfpqlsspldubptrdl.supabase.co.evil.example/storage/v1/object/public/quote-pdfs/x.pdf",
      PROJETO,
    ),
    false,
  );
  // Subdomínio diferente também é outra origem.
  assertEquals(
    ehUrlPdfDoProjeto(`${PROJETO.replace("usyxfpqlsspldubptrdl", "outro")}/storage/v1/object/public/quote-pdfs/x.pdf`, PROJETO),
    false,
  );
  // Esquema diferente é outra origem.
  assertEquals(
    ehUrlPdfDoProjeto("http://usyxfpqlsspldubptrdl.supabase.co/storage/v1/object/public/quote-pdfs/x.pdf", PROJETO),
    false,
  );
  assertEquals(ehUrlPdfDoProjeto("javascript:alert(1)", PROJETO), false);
  assertEquals(ehUrlPdfDoProjeto("//evil.example/quote-pdfs/x.pdf", PROJETO), false);
});

Deno.test("ehUrlPdfDoProjeto: recusa origem certa mas caminho fora do storage ou de outro bucket", () => {
  assertEquals(ehUrlPdfDoProjeto(`${PROJETO}/quote-pdfs/x.pdf`, PROJETO), false);
  assertEquals(
    ehUrlPdfDoProjeto(`${PROJETO}/storage/v1/object/public/avatars/x.pdf`, PROJETO),
    false,
  );
  // Bucket certo mas sem caminho dentro dele.
  assertEquals(ehUrlPdfDoProjeto(`${PROJETO}/storage/v1/object/public/quote-pdfs/`, PROJETO), false);
});

Deno.test("ehUrlPdfDoProjeto: recusa entrada que não é string, vazia ou gigante", () => {
  for (const v of [null, undefined, 0, 123, {}, [], true, ""]) {
    assertEquals(ehUrlPdfDoProjeto(v, PROJETO), false);
  }
  const gigante = `${PROJETO}/storage/v1/object/public/quote-pdfs/${"a".repeat(MAX_PDF_URL_LENGTH)}.pdf`;
  assertEquals(ehUrlPdfDoProjeto(gigante, PROJETO), false);
});

Deno.test("ehUrlPdfDoProjeto: sem SUPABASE_URL configurada, nada passa", () => {
  // Fail-closed: sem saber a origem do projeto não há como autorizar.
  assertEquals(
    ehUrlPdfDoProjeto(`${PROJETO}/storage/v1/object/public/quote-pdfs/x.pdf`, undefined),
    false,
  );
  assertEquals(
    ehUrlPdfDoProjeto(`${PROJETO}/storage/v1/object/public/quote-pdfs/x.pdf`, "não é url"),
    false,
  );
});

Deno.test("extrairCaminhoPdf: devolve o caminho decodificado dentro do bucket", () => {
  assertEquals(
    extrairCaminhoPdf("/storage/v1/object/public/quote-pdfs/usuario-1/ORC-123.pdf"),
    "usuario-1/ORC-123.pdf",
  );
  assertEquals(
    extrairCaminhoPdf(`${PROJETO}/storage/v1/object/public/quote-pdfs/u/Or%C3%A7amento.pdf`),
    "u/Orçamento.pdf",
  );
});

Deno.test("extrairCaminhoPdf: null quando não há caminho utilizável", () => {
  // null em vez de "" de propósito: "" viraria createSignedUrl("").
  assertEquals(extrairCaminhoPdf("/storage/v1/object/public/quote-pdfs/"), null);
  assertEquals(extrairCaminhoPdf("/storage/v1/object/public/avatars/x.pdf"), null);
  assertEquals(extrairCaminhoPdf("/storage/v1/object/public/quote-pdfs/%zz"), null);
  assertEquals(extrairCaminhoPdf("/storage/v1/object/public/quote-pdfs/%20"), null);
  // `..` escaparia do prefixo do dono, que é o que as policies de storage usam.
  assertEquals(extrairCaminhoPdf("/storage/v1/object/public/quote-pdfs/../outro/x.pdf"), null);
});

// Os dois casos abaixo guardam defeitos que a revisão adversarial achou
// EXECUTANDO o validador — não por leitura. Antes do conserto, os dois
// devolviam `true` e um caminho, o que dava confiança falsa de que a checagem
// de bucket e a de caminho existiam.
Deno.test("extrairCaminhoPdf: query e fragmento não entram no caminho do objeto", () => {
  // Antes: "real.pdf?download=1" — ehUrlPdfDoProjeto aprovava (ela já olhava
  // url.pathname) e createSignedUrl nunca achava o objeto.
  assertEquals(
    extrairCaminhoPdf(`${PROJETO}/storage/v1/object/public/quote-pdfs/real.pdf?download=1`),
    "real.pdf",
  );
  assertEquals(
    extrairCaminhoPdf(`${PROJETO}/storage/v1/object/public/quote-pdfs/real.pdf#frag`),
    "real.pdf",
  );
});

Deno.test("quote-pdfs tem de ser o SEGMENTO de bucket, não um marcador em qualquer posição", () => {
  // Antes: true / "evil.pdf", porque o marcador "/quote-pdfs/" era procurado
  // com indexOf em qualquer posição do caminho.
  const disfarcada = `${PROJETO}/storage/v1/object/public/avatars/x/quote-pdfs/evil.pdf`;
  assertEquals(extrairCaminhoPdf(disfarcada), null);
  assertEquals(ehUrlPdfDoProjeto(disfarcada, PROJETO), false);
});

Deno.test("formato de legado /quote-pdfs/<caminho> continua extraindo", () => {
  // Não é regressão aceitável quebrar linha antiga: o conserto ancora o padrão
  // no início mas mantém o prefixo de storage OPCIONAL.
  assertEquals(extrairCaminhoPdf("/quote-pdfs/u/ORC-9.pdf"), "u/ORC-9.pdf");
});
