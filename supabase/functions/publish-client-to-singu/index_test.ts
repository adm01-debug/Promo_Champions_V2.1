// D061: o cliente que entra na ponte precisa aparecer no CRM local
// (public.clients), a tabela lida por useClients/Kanban/mapa. Sem isto o
// cadastro existia no Singu e ficava invisivel na tela.
import { assertEquals } from "jsr:@std/assert@1";
import { collectFieldErrors, mirrorToClients } from "./index.ts";

type Insert = Record<string, unknown>;

function adminFalso(erro: { code?: string; message: string } | null) {
  const inserts: Insert[] = [];
  const admin = {
    from(table: string) {
      assertEquals(table, "clients");
      return {
        insert(row: Insert) {
          inserts.push(row);
          return Promise.resolve({ error: erro });
        },
      };
    },
  };
  // deno-lint-ignore no-explicit-any
  return { admin: admin as any, inserts };
}

Deno.test("espelha o cliente com lead_source importacao", async () => {
  const { admin, inserts } = adminFalso(null);
  const erro = await mirrorToClients(admin, {
    name: "ACME",
    email: "a@b.com",
    phone: null,
    company: "ACME LTDA",
  });
  assertEquals(erro, undefined);
  assertEquals(inserts, [
    { name: "ACME", email: "a@b.com", phone: null, company: "ACME LTDA", lead_source: "importacao" },
  ]);
});

Deno.test("duplicado no CRM vira aviso, nao erro", async () => {
  const { admin } = adminFalso({ code: "23505", message: "duplicate key value" });
  const erro = await mirrorToClients(admin, {
    name: "ACME",
    email: "a@b.com",
    phone: null,
    company: null,
  });
  assertEquals(erro, "cadastro ja existe no CRM local");
});

Deno.test("outro erro de escrita e reportado ao operador", async () => {
  const { admin } = adminFalso({ code: "42501", message: "permission denied" });
  const erro = await mirrorToClients(admin, {
    name: "ACME",
    email: null,
    phone: null,
    company: null,
  });
  assertEquals(erro, "permission denied");
});

// A edge grava direto no Singu (fonte do cadastro), entao o payload da planilha
// precisa ser barrado aqui: nome vazio ou campo gigante nao chega ao outro
// sistema.
Deno.test("payload invalido e barrado antes de publicar", () => {
  const erros = collectFieldErrors([
    { name: "ACME", email: "a@b.com", phone: "11 99999-0000", company: null },
    { name: "" },
    null,
  ]);
  assertEquals(erros.map((e) => e.field), ["records[1].name", "records[2]"]);
});

Deno.test("campo acima do limite e barrado com o caminho do registro", () => {
  const erros = collectFieldErrors([{ name: "x".repeat(201) }]);
  assertEquals(erros.length, 1);
  assertEquals(erros[0].field, "records[0].name");
});

Deno.test("registro valido nao gera erro", () => {
  assertEquals(collectFieldErrors([{ name: "ACME" }]), []);
});
