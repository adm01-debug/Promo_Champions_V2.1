const sourceUrl = new URL("./index.ts", import.meta.url);

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

Deno.test("email-bulk-retry exige POST e autorização interna ou de gestão", async () => {
  const source = await Deno.readTextFile(sourceUrl);
  assert(
    source.includes('req.method !== "POST"'),
    "o processador deve aceitar apenas POST",
  );
  assert(
    source.includes("isAuthorizedCronRequest(req"),
    "cron deve aceitar service_role ou o segredo compartilhado",
  );
  assert(
    source.includes('.eq("key", "coaching_cron_secret")'),
    "cron deve buscar o segredo compartilhado no armazenamento interno",
  );
  assert(
    source.includes("isAdminOrManagerRequest(req)"),
    "execução manual deve validar gestão",
  );
  assert(
    source.includes('error: "forbidden"'),
    "vendedor comum deve ser negado",
  );
});

// O filtro de vencimento saiu do cliente e foi para o SQL do claim atômico
// (migration 20261202050000): antes a function fazia
// `.or("next_retry_at.is.null,next_retry_at.lte.…").limit(SCAN_LIMIT)` num
// SELECT puro, que não reservava nada e deixava duas execuções simultâneas
// reenviarem o mesmo e-mail. O teste segue cobrando a mesma garantia, agora no
// lugar onde ela passou a morar — e cobra também que a reserva venha ANTES do
// envio.
Deno.test("email-bulk-retry reserva o lote antes de enviar", async () => {
  const source = await Deno.readTextFile(sourceUrl);
  const claim = source.indexOf("claim_email_bulk_drafts_for_retry");
  const envio = source.indexOf("sendTransactionalEmail({");

  assert(claim >= 0, "a leitura do lote precisa passar pelo claim atômico");
  assert(envio >= 0, "o envio precisa continuar existindo");
  assert(claim < envio, "a reserva precisa ocorrer antes do envio");
  assert(
    !source.includes('.from("email_bulk_drafts")\n      .select('),
    "o SELECT puro sem reserva não pode voltar",
  );
});

Deno.test("o claim mantém o filtro de vencimento e é atômico", async () => {
  const migration = await Deno.readTextFile(
    new URL(
      "../../migrations/20261202050000_claim_email_bulk_drafts_for_retry.sql",
      import.meta.url,
    ),
  );
  assert(
    migration.includes("d.next_retry_at IS NULL OR d.next_retry_at <= p_now"),
    "o claim precisa selecionar somente rascunhos vencidos ou sem agenda",
  );
  assert(
    migration.includes("FOR UPDATE OF d SKIP LOCKED"),
    "sem FOR UPDATE SKIP LOCKED a reserva não é atômica",
  );
  assert(
    migration.includes("d.sent_at IS NULL") && migration.includes("d.approved = true"),
    "o claim precisa manter os critérios de elegibilidade",
  );
  assert(
    migration.includes("GRANT EXECUTE ON FUNCTION public.claim_email_bulk_drafts_for_retry") &&
      migration.includes("FROM PUBLIC, anon, authenticated"),
    "a reserva não pode ficar exposta a cliente",
  );
});
