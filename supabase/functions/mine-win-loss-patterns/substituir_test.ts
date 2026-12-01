import {
  assertEquals,
  assertRejects,
} from "https://deno.land/std@0.224.0/assert/mod.ts";
import { substituiSeTiverConteudo } from "./substituir.ts";

function espiao() {
  const chamadas: string[] = [];
  return {
    chamadas,
    io: {
      apagarTudo: () => {
        chamadas.push("apagar");
        return Promise.resolve({ error: null });
      },
      inserir: (linhas: readonly unknown[]) => {
        chamadas.push(`inserir:${linhas.length}`);
        return Promise.resolve({ error: null });
      },
    },
  };
}

Deno.test("lista vazia NAO apaga a tabela (a regressao que zerou win_loss_insights)", async () => {
  const e = espiao();
  const r = await substituiSeTiverConteudo([], e.io);
  assertEquals(r, "mantido_sem_conteudo_novo");
  assertEquals(e.chamadas, []);
});

Deno.test("com conteudo, apaga e insere nessa ordem", async () => {
  const e = espiao();
  const r = await substituiSeTiverConteudo([{ a: 1 }, { a: 2 }], e.io);
  assertEquals(r, "substituido");
  assertEquals(e.chamadas, ["apagar", "inserir:2"]);
});

Deno.test("erro no delete interrompe antes de inserir", async () => {
  const chamadas: string[] = [];
  await assertRejects(() =>
    substituiSeTiverConteudo([{ a: 1 }], {
      apagarTudo: () => {
        chamadas.push("apagar");
        return Promise.resolve({ error: new Error("rls") });
      },
      inserir: () => {
        chamadas.push("inserir");
        return Promise.resolve({ error: null });
      },
    })
  );
  assertEquals(chamadas, ["apagar"]);
});

Deno.test("erro no insert propaga em vez de passar como sucesso", async () => {
  await assertRejects(() =>
    substituiSeTiverConteudo([{ a: 1 }], {
      apagarTudo: () => Promise.resolve({ error: null }),
      inserir: () => Promise.resolve({ error: new Error("constraint") }),
    })
  );
});
