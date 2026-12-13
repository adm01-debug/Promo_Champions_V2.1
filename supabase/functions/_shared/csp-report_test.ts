import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { fingerprint, normalizeCspReport } from "./csp-report.ts";

Deno.test("le o formato classico csp-report", () => {
  const [v] = normalizeCspReport({
    "csp-report": {
      "document-uri": "https://promochampions.com.br/dashboard",
      "blocked-uri": "inline",
      "violated-directive": "script-src",
      "effective-directive": "script-src-elem",
      disposition: "report",
      "source-file": "https://promochampions.com.br/assets/index-abc.js",
      "line-number": 12,
      "script-sample": "window.__x = 1",
    },
  });
  assertEquals(v.pageUrl, "https://promochampions.com.br/dashboard");
  assertEquals(v.blockedUri, "inline");
  assertEquals(v.effectiveDirective, "script-src-elem");
  assertEquals(v.lineNumber, 12);
  assertEquals(v.sample, "window.__x = 1");
});

Deno.test("le o formato reports+json e ignora tipos que nao sao CSP", () => {
  const vs = normalizeCspReport([
    { type: "csp-violation", url: "https://app/x", body: { blockedURL: "https://cdn/x.js", effectiveDirective: "script-src" } },
    { type: "deprecation", url: "https://app/x", body: {} },
  ]);
  assertEquals(vs.length, 1);
  assertEquals(vs[0].blockedUri, "https://cdn/x.js");
  assertEquals(vs[0].pageUrl, "https://app/x");
});

Deno.test("descarta relatorio sem document-uri", () => {
  assertEquals(normalizeCspReport({ "csp-report": { "blocked-uri": "inline" } }), []);
  assertEquals(normalizeCspReport(null), []);
  assertEquals(normalizeCspReport("texto"), []);
});

Deno.test("corta campo gigante para nao inflar a tabela", () => {
  const [v] = normalizeCspReport({
    "csp-report": { "document-uri": "https://app", "script-sample": "a".repeat(2000) },
  });
  assertEquals((v.sample as string).length, 201);
});

Deno.test("fingerprint agrupa mesma pagina, diretiva e destino", () => {
  const base = {
    pageUrl: "https://app/p",
    documentUri: "https://app/p",
    blockedUri: "https://cdn/x.js",
    violatedDirective: "script-src",
    effectiveDirective: "script-src",
    disposition: "report",
    sourceFile: null,
    lineNumber: 3,
    sample: "um",
  };
  assertEquals(fingerprint(base), fingerprint({ ...base, lineNumber: 99, sample: "outro" }));
  assertEquals(fingerprint(base).includes("https://cdn/x.js"), true);
});

Deno.test("remove query string e fragmento da pagina para nao explodir cardinalidade", () => {
  const [v] = normalizeCspReport({
    "csp-report": { "document-uri": "https://app/checkout?session=abc#passo2", "blocked-uri": "inline" },
  });
  assertEquals(v.pageUrl, "https://app/checkout");
});
