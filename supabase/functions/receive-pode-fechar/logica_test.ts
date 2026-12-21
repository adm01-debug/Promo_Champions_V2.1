import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  EVENTO_PODE_FECHAR,
  chaveDeDedupe,
  escolherOrcamento,
  lerSinal,
  rotaDoAviso,
  sufixoBusca,
  telefoneDigitos,
} from "./logica.ts";

Deno.test("telefoneDigitos normaliza DDI, máscara e formato inválido", () => {
  assertEquals(telefoneDigitos("+55 (11) 98765-4321"), "11987654321");
  assertEquals(telefoneDigitos("5511987654321"), "11987654321");
  assertEquals(telefoneDigitos("11 3456-7890"), "1134567890");
  assertEquals(telefoneDigitos("1234"), null);
  assertEquals(telefoneDigitos(null), null);
  assertEquals(telefoneDigitos("sem numero"), null);
});

Deno.test("sufixoBusca usa os últimos 8 dígitos", () => {
  assertEquals(sufixoBusca("11987654321"), "87654321");
});

Deno.test("lerSinal aceita o contrato do Zapp", () => {
  const leitura = lerSinal({
    evento: EVENTO_PODE_FECHAR,
    telefone: "+55 11 98765-4321",
    nome: "Maria",
    texto: "pode fechar sim",
    externalId: "zapp-123",
    connectionId: "conn-1",
    recebidoEm: "2026-12-15T10:00:00Z",
  });
  assertEquals(leitura.ok, true);
  if (!leitura.ok) return;
  assertEquals(leitura.sinal.telefoneDigitos, "11987654321");
  assertEquals(leitura.sinal.texto, "pode fechar sim");
  assertEquals(leitura.sinal.nome, "Maria");
  assertEquals(leitura.sinal.externalId, "zapp-123");
});

Deno.test("lerSinal recusa evento diferente, corpo não-objeto e telefone ruim", () => {
  assertEquals(lerSinal({ evento: "venda.criada.v1", telefone: "11987654321" }).ok, false);
  assertEquals(lerSinal([]).ok, false);
  assertEquals(lerSinal({ evento: EVENTO_PODE_FECHAR }).ok, false);
  assertEquals(lerSinal({ telefone: "11987654321" }).ok, false);
});

Deno.test("lerSinal aplica texto padrão quando o Zapp não manda texto", () => {
  const leitura = lerSinal({ evento: EVENTO_PODE_FECHAR, telefone: "11987654321" });
  assertEquals(leitura.ok, true);
  if (!leitura.ok) return;
  assertEquals(leitura.sinal.texto, "pode fechar");
});

Deno.test("chaveDeDedupe prioriza externalId e cai no telefone", () => {
  const comExterno = lerSinal({ evento: EVENTO_PODE_FECHAR, telefone: "11987654321", externalId: "abc" });
  const semExterno = lerSinal({ evento: EVENTO_PODE_FECHAR, telefone: "11987654321" });
  assertEquals(comExterno.ok && chaveDeDedupe(comExterno.sinal), "ext:abc");
  assertEquals(semExterno.ok && chaveDeDedupe(semExterno.sinal), "tel:11987654321");
});

Deno.test("escolherOrcamento pega o aberto mais recente e ignora encerrado", () => {
  const escolhido = escolherOrcamento([
    { id: "a", status: "approved", created_at: "2026-12-14T10:00:00Z" },
    { id: "b", status: "sent", created_at: "2026-12-10T10:00:00Z" },
    { id: "c", status: "draft", created_at: "2026-12-12T10:00:00Z" },
  ]);
  assertEquals(escolhido?.id, "c");

  assertEquals(escolherOrcamento([{ id: "x", status: "won" }]), null);
  assertEquals(escolherOrcamento([]), null);
});

Deno.test("rotaDoAviso usa as rotas em PT-BR que o app realmente tem", () => {
  assertEquals(
    rotaDoAviso("8f3c1e22-0000-4000-8000-000000000001"),
    "/orcamentos?orcamento=8f3c1e22-0000-4000-8000-000000000001",
  );
  assertEquals(rotaDoAviso(null), "/tarefas");
  assertEquals(rotaDoAviso(undefined), "/tarefas");
  // Nunca os caminhos em inglês, que caíam no NotFound.
  assertEquals(rotaDoAviso("abc").startsWith("/quotes"), false);
});
