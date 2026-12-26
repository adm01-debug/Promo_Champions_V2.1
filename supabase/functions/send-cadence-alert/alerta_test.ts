// Sem import de std: roda offline com `deno test --no-lock`.
import {
  dentroDaJanela,
  type Dependencias,
  enviarAlerta,
  idDoAlerta,
} from "./alerta.ts";

function igual(obtido: unknown, esperado: unknown, msg = "") {
  const a = JSON.stringify(obtido);
  const b = JSON.stringify(esperado);
  if (a !== b) throw new Error(`${msg} esperado ${b}, obtido ${a}`);
}

const TASK = "11111111-1111-1111-1111-111111111111";
// `notifications.user_id` é uuid; a validação do insert recusa outro formato.
const U1 = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const U2 = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
// Segunda-feira, 10:00 em São Paulo (13:00 UTC).
const SEGUNDA_10H = new Date("2027-03-15T13:00:00Z");
const JANELA = {
  start_time: "09:00:00",
  end_time: "18:00:00",
  days_of_week: ["Monday", "Friday"],
  timezone: "America/Sao_Paulo",
};

type Linha = Record<string, unknown>;

function cliente(tabelas: Record<string, Linha[]>, gravadas: Linha[] = []) {
  return {
    from(tabela: string) {
      let linhas = [...(tabelas[tabela] ?? [])];
      const q = {
        select: () => q,
        order: () => q,
        limit: () => q,
        eq(coluna: string, valor: unknown) {
          linhas = linhas.filter((l) => l[coluna] === valor);
          return q;
        },
        in(coluna: string, valores: unknown[]) {
          linhas = linhas.filter((l) => valores.includes(l[coluna]));
          return q;
        },
        maybeSingle: () =>
          Promise.resolve({ data: linhas[0] ?? null, error: null }),
        insert(linha: Linha) {
          if (gravadas.some((g) => g.id === linha.id)) {
            return Promise.resolve({
              error: { code: "23505", message: "duplicada" },
            });
          }
          gravadas.push(linha);
          return Promise.resolve({ error: null });
        },
        then(ok: (v: unknown) => unknown) {
          return Promise.resolve({ data: linhas, error: null }).then(ok);
        },
      };
      return q;
    },
  };
}

function cenario(mudancas: Record<string, Linha[]> = {}, agora = SEGUNDA_10H) {
  const tabelas: Record<string, Linha[]> = {
    cadence_tasks: [{
      id: TASK,
      prospect_cadence_id: "pc",
      call_result: "nao_atendeu",
    }],
    cadence_outcome_rules: [
      {
        outcome: "nao_atendeu",
        to_stage: "high_interest",
        push_template_id: "tp",
        email_template_id: null,
      },
    ],
    cadence_alert_templates: [
      {
        id: "tp",
        name: "Retornar",
        type: "push",
        subject: null,
        content: "{{singu_lead_name}} - {{funnel_stage}} - {{trigger_name}}",
        ...JANELA,
      },
      {
        id: "te",
        name: "Aviso",
        type: "email",
        subject: "Lead {{singu_lead_name}}",
        content: "<b>oi</b>\n{{singu_preferred_service}}",
        ...JANELA,
      },
    ],
    prospect_cadences: [{
      id: "pc",
      salesperson_id: "v1",
      sale_id: "s1",
      funnel_stage: "new",
    }],
    sales: [{
      id: "s1",
      client_name: "Ana",
      product_name: "Caneca",
      salesperson_id: "v2",
    }],
    salespeople: [
      {
        id: "v1",
        auth_user_id: U1,
        email: "v1@empresa.test",
        is_active: true,
      },
      {
        id: "v2",
        auth_user_id: U2,
        email: "v2@empresa.test",
        is_active: true,
      },
    ],
    ...mudancas,
  };
  const notificacoes: Linha[] = [];
  const pushes: unknown[][] = [];
  const emails: unknown[][] = [];
  const db = cliente(tabelas, notificacoes);
  const deps: Dependencias = {
    usuario: db,
    servico: db,
    agora,
    enviarPush: (...args) => {
      pushes.push(args);
      return Promise.resolve("enviado" as const);
    },
    enviarEmail: (...args) => {
      emails.push(args);
      return Promise.resolve("enviado" as const);
    },
  };
  return { deps, notificacoes, pushes, emails };
}

const COM_EMAIL = [
  {
    outcome: "nao_atendeu",
    to_stage: "",
    push_template_id: null,
    email_template_id: "te",
  },
];

Deno.test("janela respeita horário, dia e fuso do template", () => {
  igual(dentroDaJanela(JANELA, SEGUNDA_10H), true);
  igual(
    dentroDaJanela(JANELA, new Date("2027-03-15T11:59:00Z")),
    false,
    "08:59 local",
  );
  igual(
    dentroDaJanela(JANELA, new Date("2027-03-15T21:01:00Z")),
    false,
    "18:01 local",
  );
  igual(
    dentroDaJanela(JANELA, new Date("2027-03-16T13:00:00Z")),
    false,
    "terça fora",
  );
  igual(
    dentroDaJanela(
      { ...JANELA, timezone: "America/Manaus" },
      new Date("2027-03-15T12:30:00Z"),
    ),
    false,
  );
  igual(
    dentroDaJanela({ ...JANELA, timezone: "Fuso/Invalido" }, SEGUNDA_10H),
    false,
  );
});

Deno.test("push vai ao vendedor da inscrição, com variáveis preenchidas, sem e-mail", async () => {
  const c = cenario();
  igual(await enviarAlerta(c.deps, TASK), {
    enviado: true,
    canais: { push: "enviado" },
  });
  igual(c.pushes, [[
    U1,
    "Retornar",
    "Ana - Interesse Alto - Não Atendeu",
    `cadence-alert-${TASK}`,
  ]]);
  igual(c.emails, []);
  igual(c.notificacoes.map((n) => [n.id, n.user_id, n.type]), [
    [await idDoAlerta(TASK), U1, "cadence_alert"],
  ]);
});

Deno.test("e-mail só com template de e-mail, escapado e para o vendedor", async () => {
  const c = cenario({ cadence_outcome_rules: COM_EMAIL });
  igual(await enviarAlerta(c.deps, TASK), {
    enviado: true,
    canais: { email: "enviado" },
  });
  igual(c.emails, [[
    "v1@empresa.test",
    "Lead Ana",
    "<p>&lt;b&gt;oi&lt;/b&gt;<br>Caneca</p>",
  ]]);
  igual(c.pushes, []);
});

Deno.test("título que fica vazio ganha o texto padrão em vez de falhar", async () => {
  const c = cenario({
    cadence_alert_templates: [{
      id: "tp",
      name: "{{singu_preferred_service}}",
      type: "push",
      subject: null,
      content: "oi",
      ...JANELA,
    }],
    sales: [],
  });
  igual((await enviarAlerta(c.deps, TASK))?.enviado, true);
  igual(c.notificacoes.map((n) => n.title), ["Alerta de cadência"]);
  igual(c.pushes[0]?.[1], "Alerta de cadência");
});

Deno.test("segundo disparo da mesma tarefa não reenvia", async () => {
  const c = cenario();
  await enviarAlerta(c.deps, TASK);
  igual(await enviarAlerta(c.deps, TASK), {
    enviado: false,
    motivo: "ja_enviado",
  });
  igual(c.pushes.length, 1);
});

Deno.test("fora da janela nada é gravado nem enviado", async () => {
  const c = cenario({}, new Date("2027-03-14T13:00:00Z"));
  igual(await enviarAlerta(c.deps, TASK), {
    enviado: false,
    motivo: "fora_da_janela",
  });
  igual([c.notificacoes.length, c.pushes.length, c.emails.length], [0, 0, 0]);
});

Deno.test("tarefa que o chamador não enxerga não dispara", async () => {
  const c = cenario({ cadence_tasks: [] });
  igual(await enviarAlerta(c.deps, TASK), null);
  igual(c.pushes, []);
});

Deno.test("regra sem template e vendedor inativo não enviam", async () => {
  const semTemplate = cenario({
    cadence_outcome_rules: [
      {
        outcome: "nao_atendeu",
        to_stage: "new",
        push_template_id: null,
        email_template_id: null,
      },
    ],
  });
  igual(await enviarAlerta(semTemplate.deps, TASK), {
    enviado: false,
    motivo: "sem_alerta_configurado",
  });
  const inativo = cenario({
    salespeople: [{
      id: "v1",
      auth_user_id: U1,
      email: null,
      is_active: false,
    }],
  });
  igual(await enviarAlerta(inativo.deps, TASK), {
    enviado: false,
    motivo: "sem_destinatario",
  });
});
