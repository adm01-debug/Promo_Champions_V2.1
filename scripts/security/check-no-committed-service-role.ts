import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { dirname, relative, resolve } from "node:path";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

type Finding = {
  file: string;
  kind: string;
  line: number;
};

const currentFile = fileURLToPath(import.meta.url);
const scriptsRoot = resolve(dirname(currentFile), "..");
const repositoryRoot = resolve(scriptsRoot, "..");
const execFileAsync = promisify(execFile);
const legacyJwtPattern = /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g;
const secretKeyLiteralPattern = /(['"`])sb_secret_[A-Za-z0-9_-]{16,}\1/g;
// sb_publishable_* e publica (vai no bundle), mas nao deve se espalhar:
// so env.ts pode carregar o literal, com comentario explicando.
const publishableKeyLiteralPattern = /(['"`])sb_publishable_[A-Za-z0-9_-]{16,}\1/g;
const operationalSecretAssignmentPattern =
  /\b(?:const|let|var)\s+[A-Za-z0-9_]*(?:ACCESS_KEY|SECRET|TOKEN|PASSWORD|PRIVATE_KEY)[A-Za-z0-9_]*\s*=\s*(['"`])(?:[0-9a-f]{32,}|[A-Za-z0-9_+/=-]{40,})\1/gi;

async function listTrackedFiles(): Promise<string[]> {
  const { stdout } = await execFileAsync("git", ["ls-files", "-z"], {
    cwd: repositoryRoot,
    encoding: "utf8",
  });

  return stdout
    .split("\0")
    .filter(Boolean)
    .map((file) => resolve(repositoryRoot, file));
}

function lineAt(content: string, index: number): number {
  return content.slice(0, index).split("\n").length;
}

/** Devolve o `role` do payload de um JWT, ou null se nao for JWT decodificavel. */
function jwtRole(token: string): string | null {
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1]!, "base64url").toString("utf8")) as {
      role?: unknown;
    };

    return typeof payload.role === "string" ? payload.role : null;
  } catch {
    return null;
  }
}

/**
 * Allowlist por caminho. Etapa 036: o repositorio e publico e o modelo de PR
 * promete "nenhum secret/credencial no codigo-fonte", mas a chave `anon` e
 * publica por desenho - ela vai no bundle do browser de qualquer forma e quem
 * protege os dados e a RLS. Entao a chave anon NAO pode bloquear o gate; o que
 * pode bloquear e `service_role`, `sb_secret_*` e segredo operacional.
 *
 * Cada entrada aqui precisa de um motivo escrito. O que estiver fora da lista
 * e um JWT de qualquer role passa a ser reportado.
 */
const ALLOWLIST: Array<{ path: string | RegExp; kind: string; reason: string }> = [
  {
    path: "src/integrations/supabase/env.ts",
    kind: "publishable",
    reason: "chave publishable de producao, publica por desenho (vai no bundle)",
  },
  {
    path: /^supabase\/migrations\/(?:20260418124334_2874267c|20260512213243_8e4190b5|20260512214007_64196e26|20260726202421_0e6c60a8|20260726202545_ba25ae3a)\b/,
    kind: "anon",
    reason:
      "migration ja aplicada nao pode ser reescrita (etapa 010); as 5 unicas com JWT anon literal historico. Tratar na etapa 036",
  },
];

/** Roles liberados para um caminho da allowlist, ou set vazio. */
function allowlistedKinds(relativeFile: string): Set<string> {
  const kinds = new Set<string>();
  for (const entry of ALLOWLIST) {
    const casa =
      typeof entry.path === "string"
        ? relativeFile === entry.path
        : entry.path.test(relativeFile);
    if (casa) kinds.add(entry.kind);
  }
  return kinds;
}

async function findCommittedServiceRoleKeys(): Promise<Finding[]> {
  const trackedFiles = await listTrackedFiles();
  const findings: Finding[] = [];

  for (const file of trackedFiles) {
    if (file === currentFile) continue;

    let content: string;
    try {
      content = await readFile(file, "utf8");
    } catch {
      continue;
    }
    const relativeFile = relative(repositoryRoot, file);

    const allowedKinds = allowlistedKinds(relativeFile);

    for (const match of content.matchAll(legacyJwtPattern)) {
      const role = jwtRole(match[0]);
      if (role === null) continue;
      // a chave anon e publica; so o service_role quebra o gate, salvo allowlist
      if (role === "service_role") {
        findings.push({
          file: relativeFile,
          kind: "JWT de service_role literal",
          line: lineAt(content, match.index ?? 0),
        });
        continue;
      }
      // chave anon e publica: nunca quebra o gate, nem dentro da allowlist
      if (allowedKinds.has("anon")) continue;
      findings.push({
        file: relativeFile,
        kind: `JWT literal com role=${role}`,
        line: lineAt(content, match.index ?? 0),
      });
    }

    if (relativeFile !== "src/integrations/supabase/env.ts") {
      for (const match of content.matchAll(publishableKeyLiteralPattern)) {
        findings.push({
          file: relativeFile,
          kind: "chave publishable Supabase literal fora de env.ts",
          line: lineAt(content, match.index ?? 0),
        });
      }
    }

    for (const match of content.matchAll(secretKeyLiteralPattern)) {
      findings.push({
        file: relativeFile,
        kind: "chave secreta Supabase literal",
        line: lineAt(content, match.index ?? 0),
      });
    }

    for (const match of content.matchAll(operationalSecretAssignmentPattern)) {
      findings.push({
        file: relativeFile,
        kind: "segredo operacional literal",
        line: lineAt(content, match.index ?? 0),
      });
    }
  }

  return findings;
}

const findings = await findCommittedServiceRoleKeys();

if (findings.length > 0) {
  console.error("Foram encontradas credenciais de serviço versionadas no repositório:");
  for (const finding of findings) {
    console.error(`- ${finding.file}:${finding.line} (${finding.kind})`);
  }
  console.error("Os valores não são exibidos por segurança.");
  process.exitCode = 1;
} else {
  console.log("Nenhuma credencial de serviço literal foi encontrada nos arquivos versionados.");
}
