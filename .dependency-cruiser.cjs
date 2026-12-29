/**
 * Onda P — dependency-cruiser guard-rail.
 * Detecta ciclos, imports test→prod e violações de camada.
 * `type-only` e `dynamic-import` são excluídos de ciclos/layer rules pois não
 * geram hazard de runtime (TS apaga tipos; dynamic-import quebra o ciclo em
 * tempo de execução via lazy loading).
 */
const RUNTIME_ONLY_TO = {
  dependencyTypesNot: ["type-only", "dynamic-import"],
};

module.exports = {
  forbidden: [
    {
      name: "no-circular",
      severity: "error",
      comment:
        "Ciclos de import em runtime quebram tree-shaking. Ciclos type-only/dynamic-import documentados abaixo são permitidos.",
      from: {
        pathNot: [
          // Type-only cycle (import type BISDRData) — TS apaga em compile.
          "^src/hooks/bi/useBISDR(Transformers)?\\.ts$",
        ],
      },
      to: { circular: true, ...RUNTIME_ONLY_TO },
    },
    {
      name: "no-orphans",
      severity: "error",
      comment: "Módulo órfão — provavelmente código morto.",
      from: {
        orphan: true,
        pathNot: [
          "\\.d\\.ts$",
          "^src/main\\.tsx$",
          "^src/integrations/",
          "^src/test/",
          "^src/types/",
          "^scripts/",
          "^supabase/functions/",
          "\\.(test|spec)\\.(ts|tsx)$",
          "_test\\.ts$",
        ],
      },
      to: {},
    },
    {
      name: "not-to-test",
      severity: "error",
      comment: "Código de produção não pode importar arquivos de teste.",
      from: { pathNot: "\\.(test|spec)\\.(ts|tsx)$" },
      to: { path: "\\.(test|spec)\\.(ts|tsx)$" },
    },
    {
      name: "lib-not-to-ui",
      severity: "error",
      comment: "src/lib é camada pura; não deve depender de components/pages.",
      from: { path: "^src/lib/" },
      to: { path: "^src/(components|pages)/", ...RUNTIME_ONLY_TO },
    },
    {
      name: "components-not-to-pages",
      severity: "error",
      comment: "Components não podem importar pages (inversão). Dynamic-import (prefetch) é permitido.",
      from: { path: "^src/components/" },
      to: { path: "^src/pages/", ...RUNTIME_ONLY_TO },
    },
    {
      name: "hooks-not-to-ui",
      severity: "warn",
      comment:
        "Camada de dados não depende de UI. Arestas legadas estão na baseline de scripts/check-domain-boundaries.mjs (novo edge = error).",
      from: { path: "^src/hooks/" },
      to: { path: "^src/(components|pages)/", ...RUNTIME_ONLY_TO },
    },
    {
      name: "services-not-to-ui",
      severity: "warn",
      comment:
        "Services (acesso não-React) não dependem de UI. Arestas legadas na baseline de scripts/check-domain-boundaries.mjs.",
      from: { path: "^src/services/" },
      to: { path: "^src/(components|pages)/", ...RUNTIME_ONLY_TO },
    },
    {
      name: "shared-not-to-function",
      severity: "error",
      comment: "_shared/ não pode depender de edge functions específicas.",
      from: { path: "^supabase/functions/_shared/" },
      to: {
        path: "^supabase/functions/(?!_shared/)",
      },
    },
  ],
  options: {
    doNotFollow: { path: ["node_modules"] },
    exclude: {
      path: [
        "node_modules",
        "dist",
        "bundle-stats",
        "coverage",
        "\\.(test|spec)\\.(ts|tsx)$",
        "_test\\.ts$",
        "supabase/functions/[^/]+/vendor/",
        "tests/",
      ],
    },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default"],
      mainFields: ["module", "main", "types", "typings"],
    },
    reporterOptions: {
      archi: {
        collapsePattern:
          "^(node_modules|packages|src|lib|app|test|spec)/[^/]+|^supabase/functions/[^/]+",
      },
    },
  },
};
