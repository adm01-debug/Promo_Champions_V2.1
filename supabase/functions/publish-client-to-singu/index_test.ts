// D061: o cliente que entra na ponte precisa aparecer no CRM local
// (public.clients), a tabela lida por useClients/Kanban/mapa. Sem isto o
// cadastro existia no Singu e ficava invisivel na tela.
import { assertEquals } from "jsr:@std/assert@1";
import { mirrorToClients, normalize } from "./index.ts";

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

// AUD-VALIDACAO: a ponte grava no CRM local, entao o payload tem que passar
// pelo validador compartilhado antes de virar insert.
Deno.test("normalize aceita registro valido e apara espacos", () => {
  const { client, errors } = normalize({
    name: "  Ana Souza  ",
    email: " ana@exemplo.com ",
    phone: "  ",
    company: null,
  });
  assertEquals(errors, []);
  assertEquals(client, {
    name: "Ana Souza",
    email: "ana@exemplo.com",
    phone: null,
    company: null,
  });
});

Deno.test("normalize recusa nome ausente ou vazio", () => {
  const semNome = normalize({ email: "a@b.com" });
  assertEquals(semNome.client, null);
  assertEquals(semNome.errors[0].field, "name");

  const vazio = normalize({ name: "   " });
  assertEquals(vazio.client, null);
  assertEquals(vazio.errors[0].field, "name");
});

Deno.test("normalize recusa tipo errado e tamanho excessivo", () => {
  const tipoErrado = normalize({ name: "Ana", phone: 11999998888 });
  assertEquals(tipoErrado.client, null);
  assertEquals(tipoErrado.errors[0].field, "phone");

  const longo = normalize({ name: "Ana", email: "a".repeat(300) });
  assertEquals(longo.client, null);
  assertEquals(longo.errors[0].field, "email");
});

Deno.test("normalize recusa registro que nao e objeto", () => {
  const { client, errors } = normalize("texto solto");
  assertEquals(client, null);
  assertEquals(errors[0].field, "records");
});
