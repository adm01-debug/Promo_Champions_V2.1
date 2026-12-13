import { getCorsHeaders } from '../_shared/cors.ts';
import { withRequestId } from '../_shared/request-id.ts';
import { fingerprint, normalizeCspReport } from '../_shared/csp-report.ts';
import { getServiceClient } from '../_shared/auth-client.ts';

// Coletor dos relatórios da CSP em modo Report-Only (docs/decisions/ADR-009 e
// etapa 35 do plano de QA). Sem este endpoint, `Content-Security-Policy-Report-Only`
// em vercel.json não coleta nada: o browser descarta a violação.
//
// Público por natureza (o browser posta sozinho, sem Authorization), então:
//   - verify_jwt = false em config.toml
//   - corpo limitado a 8 KB
//   - agrupamento por fingerprint no RPC, então um flood só incrementa
//     `occurrences` de uma linha existente em vez de criar dados novos.
const MAX_BODY_BYTES = 8 * 1024;
// Um relatório da Report API pode trazer vários itens; 20 cobre o lote normal.
const MAX_VIOLATIONS_PER_REQUEST = 20;

Deno.serve(
  withRequestId('csp-report', async (req, ctx) => {
    const corsHeaders = getCorsHeaders(req);
    if (req.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }
    if (req.method !== 'POST') {
      return new Response(null, { status: 405, headers: { ...corsHeaders, Allow: 'POST, OPTIONS' } });
    }

    const bruto = await req.text();
    if (bruto.length > MAX_BODY_BYTES) {
      ctx.log('warn', 'relatorio de csp acima do limite', { bytes: bruto.length });
      return new Response(null, { status: 413, headers: corsHeaders });
    }

    let payload: unknown;
    try {
      payload = JSON.parse(bruto);
    } catch {
      return new Response(null, { status: 400, headers: corsHeaders });
    }

    const violacoes = normalizeCspReport(payload).slice(0, MAX_VIOLATIONS_PER_REQUEST);
    if (violacoes.length === 0) {
      // Formato desconhecido não é erro do cliente: o browser só precisa de 2xx
      // para parar de reenviar o mesmo relatório.
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const userAgent = (req.headers.get('user-agent') ?? '').slice(0, 300);

    // service_role porque o browser que reporta não tem sessão e a tabela não
    // aceita escrita de anon/authenticated: o RPC de ingestão é a única porta.
    let admin;
    try {
      admin = getServiceClient('csp-report: ingestao anonima de violacao de csp, sem sessao de usuario');
    } catch (error) {
      // Sem credencial a function não pode gravar; aceitar e logar mantém o
      // browser silencioso e deixa o rastro no log da function.
      ctx.log('error', 'service credentials ausentes: relatorio descartado', {
        motivo: error instanceof Error ? error.message : String(error),
        violacoes: violacoes.length,
      });
      return new Response(null, { status: 204, headers: corsHeaders });
    }
    let gravadas = 0;
    for (const v of violacoes) {
      const { error } = await admin.rpc('fn_csp_report_ingest', {
        p_payload: {
          fingerprint: fingerprint(v),
          page_url: v.pageUrl,
          document_uri: v.documentUri,
          blocked_uri: v.blockedUri,
          violated_directive: v.violatedDirective,
          effective_directive: v.effectiveDirective,
          disposition: v.disposition,
          source_file: v.sourceFile,
          line_number: v.lineNumber,
          sample: v.sample,
          user_agent: userAgent,
        },
      });
      if (error) {
        ctx.log('error', 'falha ao gravar relatorio de csp', { message: error.message });
      } else {
        gravadas += 1;
      }
    }

    ctx.log('info', 'relatorio de csp recebido', { recebidas: violacoes.length, gravadas });
    return new Response(null, { status: 204, headers: corsHeaders });
  }),
);
