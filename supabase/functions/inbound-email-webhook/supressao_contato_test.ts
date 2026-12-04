function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

async function read(relativePath: string): Promise<string> {
  return await Deno.readTextFile(new URL(relativePath, import.meta.url));
}

// Teste de contrato de código-fonte, no mesmo formato do contract_test.ts deste
// diretório: não há harness de mock do cliente Supabase para executar o
// handler, então o que se garante aqui é a invariante que a refatoração de
// amanhã quebraria calada — supressão e busca de inscrição nunca voltarem a
// usar o remetente, que em evento de entrega do Resend somos nós.

Deno.test("inbound-email-webhook: supressão não usa o remetente", async () => {
  const source = await read("./index.ts");
  // Regex ancorada em \b de propósito: `from_email: event.fromEmail` (a coluna
  // crua de inbound_reply_events) é legítima e tem de continuar passando.
  assert(
    !/\b_email:\s*event\.fromEmail/.test(source),
    "record_email_opt_out não pode receber o remetente: no Resend data.from é o nosso endereço de envio, então suprimiríamos a nós mesmos e deixaríamos o endereço que deu bounce recebendo e-mail",
  );
  assert(
    /\b_email:\s*contactEmail\b/.test(source),
    "a supressão deve usar o endereço do contato resolvido por contactEmailForEvent",
  );
});

Deno.test("inbound-email-webhook: busca de inscrição casa pelo contato, não pelo remetente", async () => {
  const source = await read("./index.ts");
  assert(
    !/_contact_email:\s*event\.fromEmail/.test(source),
    "match_reply_to_enrollment casa por lower(clients.email): com o nosso remetente nunca casa e o bounce nunca pausa a cadência",
  );
  assert(
    /_contact_email:\s*contactEmail\b/.test(source),
    "a busca de inscrição deve usar o endereço do contato",
  );
});

Deno.test("inbound-email-webhook: contato não resolvido fica em log, não suprime ninguém", async () => {
  const source = await read("./index.ts");
  assert(
    source.includes("contactEmailForEvent(event)"),
    "o endereço do contato deve ser resolvido por contactEmailForEvent",
  );
  assert(
    source.includes("'supressao_sem_destinatario'"),
    "payload de entrega sem destinatário válido deve ser registrado em log em vez de sumir calado",
  );
  const guard = source.indexOf("if (!insertedRows?.length) continue;");
  const supressao = source.indexOf("'record_email_opt_out'");
  assert(guard > 0 && supressao > 0, "guard de upsert e supressão devem existir");
  assert(
    guard < supressao,
    "a supressão deve seguir depois do guard de upsert, senão reentrega assinada repete o opt-out",
  );
});

Deno.test("inbound-email-webhook: a coluna crua from_email continua sendo o remetente do evento", async () => {
  const source = await read("./index.ts");
  assert(
    /from_email:\s*event\.fromEmail/.test(source),
    "from_email de inbound_reply_events é o campo cru do evento e não deve mudar de significado",
  );
});
