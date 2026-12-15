// D061: o cliente que entra na ponte precisa aparecer no CRM local
// (public.clients), a tabela lida por useClients/Kanban/mapa. Sem isto o
// cadastro existia no Singu e ficava invisivel na tela.
import { assertEquals } from "jsr:@std/assert@1";
import { mirrorToClients } from "./index.ts";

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
