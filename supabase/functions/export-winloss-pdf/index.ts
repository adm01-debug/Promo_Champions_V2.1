import { getCorsHeaders } from '../_shared/cors.ts';
import { withRequestId } from "../_shared/request-id.ts";
import { getUserClient, getServiceClient, UnauthorizedError, type AuthenticatedContext } from '../_shared/auth-client.ts';
import { toBusinessDate } from "../_shared/business-date.ts";
import {
  collectErrors, validateEnum, validateArray,
  validationErrorResponse, type ValidationError,
} from '../_shared/validation.ts';
import { PDFDocument, StandardFonts, rgb } from 'npm:pdf-lib@1.17.1';

interface AnalysisRow {
  outcome: string;
  primary_reason: string | null;
  competitor: string | null;
  amount: number | null;
  analyzed_at: string;
}

// As fontes padrão do PDF (Helvetica) só codificam WinAnsi. Motivo de perda e
// nome de concorrente vêm do banco e podem trazer emoji, aspas tipográficas ou
// travessão — pdf-lib lança em qualquer um deles. Normaliza antes de desenhar.
function sanitizarWinAnsi(texto: string): string {
  return texto
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/[^\x20-\xFF]/g, '');
}

// Quebra a linha na largura útil da página em vez de deixar o texto vazar para
// fora da folha (drawText não quebra sozinho).
function quebrarLinha(
  texto: string,
  font: { widthOfTextAtSize(t: string, s: number): number },
  size: number,
  larguraMax: number,
): string[] {
  const palavras = texto.split(/\s+/).filter(Boolean);
  if (!palavras.length) return [''];
  const linhas: string[] = [];
  let atual = palavras[0];
  for (const palavra of palavras.slice(1)) {
    const candidata = `${atual} ${palavra}`;
    if (font.widthOfTextAtSize(candidata, size) <= larguraMax) {
      atual = candidata;
    } else {
      linhas.push(atual);
      atual = palavra;
    }
  }
  linhas.push(atual);
  return linhas;
}

/** Monta o relatório executivo como PDF (application/pdf) com pdf-lib. */
async function construirPdf(
  titulo: string,
  subtitulo: string,
  secoes: { titulo: string; linhas: string[] }[],
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const fonte = await doc.embedFont(StandardFonts.Helvetica);
  const fonteNegrito = await doc.embedFont(StandardFonts.HelveticaBold);

  const LARGURA = 595.28; // A4 em pontos
  const ALTURA = 841.89;
  const MARGEM = 56;
  const LARGURA_UTIL = LARGURA - MARGEM * 2;
  const cinza = rgb(0.35, 0.35, 0.35);
  const preto = rgb(0.1, 0.1, 0.1);

  let page = doc.addPage([LARGURA, ALTURA]);
  let y = ALTURA - MARGEM;

  const escrever = (
    texto: string,
    size: number,
    font: typeof fonte,
    color: typeof preto,
    espacoDepois: number,
  ) => {
    for (const linha of quebrarLinha(sanitizarWinAnsi(texto), font, size, LARGURA_UTIL)) {
      if (y - size < MARGEM) {
        page = doc.addPage([LARGURA, ALTURA]);
        y = ALTURA - MARGEM;
      }
      y -= size;
      page.drawText(linha, { x: MARGEM, y, size, font, color });
      y -= 4;
    }
    y -= espacoDepois;
  };

  escrever(titulo, 18, fonteNegrito, preto, 2);
  escrever(subtitulo, 10, fonte, cinza, 14);
  for (const secao of secoes) {
    escrever(secao.titulo, 13, fonteNegrito, preto, 4);
    for (const linha of secao.linhas) escrever(linha, 11, fonte, preto, 0);
    y -= 12;
  }

  return await doc.save();
}

// O payload da function é JSON; o PDF do caminho de fallback viaja em base64.
// btoa não aceita Uint8Array, e espalhar o array inteiro estoura a pilha.
function paraBase64(bytes: Uint8Array): string {
  const PEDACO = 0x8000;
  let binario = '';
  for (let i = 0; i < bytes.length; i += PEDACO) {
    binario += String.fromCharCode(...bytes.subarray(i, i + PEDACO));
  }
  return btoa(binario);
}

Deno.serve(withRequestId("export-winloss-pdf", async (req, _ctx) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  // ── Authentication ────────────────────────────────────────────────────
  // Require a valid user JWT — prevents unauthenticated callers from
  // exfiltrating win/loss competitive intelligence.
  let authCtx: AuthenticatedContext | null = null;
  try {
    authCtx = await getUserClient(req);
  } catch (e) {
    if (e instanceof UnauthorizedError) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized: ' + e.message }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    throw e;
  }

  try {
    // Governanca (A3): o relatorio so expoe o que o usuario ja enxerga na UI.
    // admin/manager (is_admin_or_manager) veem o conjunto global; os demais
    // rodam com o client escopado ao JWT, e a policy RLS "wla read auth"
    // (20260515150338) filtra win_loss_analyses pelo dono via sale_id. Isso
    // impede que o PDF vaze analises de win/loss de outro vendedor.
    const { data: isPrivileged } = await authCtx!.client.rpc(
      "is_admin_or_manager",
      { _user_id: authCtx!.userId }
    );
    const supabase = isPrivileged
      ? getServiceClient("export-winloss-pdf: admin/manager agregam win_loss_analyses globais para o relatorio")
      : authCtx.client;

    // AUD-VALIDACAO: o body chega como { filters }. Validação de entrada antes
    // de qualquer leitura — period do conjunto permitido, listas sem tamanho
    // abusivo. Um body inválido responde 400 sem tocar no banco.
    let bodyData: unknown = {};
    try {
      bodyData = await req.json();
    } catch {
      // body ausente/vazio é tratado como filtros padrão (sem erro).
    }
    const rawFilters = (bodyData as { filters?: unknown })?.filters ?? {};
    const fperiod = (rawFilters as { period?: unknown })?.period;
    const fsales = (rawFilters as { salespersonIds?: unknown })?.salespersonIds;
    const fseg = (rawFilters as { segments?: unknown })?.segments;
    const fsrc = (rawFilters as { sources?: unknown })?.sources;
    const periodStr = typeof fperiod === "number" ? String(fperiod) : null;
    const errors: (ValidationError | null)[] = [
      periodStr ? validateEnum(periodStr, "period", ["7", "30", "90", "180", "365"]) : null,
      validateArray(fsales ?? [], "salespersonIds", { required: false, maxLength: 100 }),
      validateArray(fseg ?? [], "segments", { required: false, maxLength: 100 }),
      validateArray(fsrc ?? [], "sources", { required: false, maxLength: 100 }),
    ];
    const collected = collectErrors(errors);
    if (collected.length) {
      return validationErrorResponse(collected, corsHeaders);
    }
    const periodDays = periodStr ? Number(periodStr) : 90;
    const since = new Date();
    since.setDate(since.getDate() - periodDays);

    const query = supabase
      .from('win_loss_analyses')
      .select('outcome, primary_reason, competitor, amount, analyzed_at')
      .gte('analyzed_at', since.toISOString())
      .order('analyzed_at', { ascending: false })
      .limit(500);
    const { data: analyses } = await query;

    const rows = (analyses ?? []) as AnalysisRow[];
    const wins = rows.filter(r => r.outcome === 'won');
    const losses = rows.filter(r => r.outcome === 'lost');
    const total = rows.length;
    const winRate = total ? (wins.length / total) * 100 : 0;
    const totalRevenue = wins.reduce((acc, r) => acc + (Number(r.amount) || 0), 0);

    const reasonCounts = new Map<string, number>();
    losses.forEach(r => {
      const k = r.primary_reason ?? '—';
      reasonCounts.set(k, (reasonCounts.get(k) ?? 0) + 1);
    });
    const topReasons = Array.from(reasonCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const competitorCounts = new Map<string, number>();
    rows.forEach(r => {
      if (!r.competitor) return;
      competitorCounts.set(r.competitor, (competitorCounts.get(r.competitor) ?? 0) + 1);
    });
    const topCompetitors = Array.from(competitorCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    // PDF de verdade. Até 2026-12 esta function montava Markdown e gravava um
    // .md — o botão "Exportar relatório PDF" entregava texto cru. pdf-lib roda
    // em Deno sem dependência nativa; as seções são as mesmas (KPIs, motivos de
    // perda, concorrentes).
    const secoes: { titulo: string; linhas: string[] }[] = [
      {
        titulo: 'KPIs',
        linhas: [
          `Win rate: ${winRate.toFixed(1)}%`,
          `Volume: ${total} analises (${wins.length} ganhos, ${losses.length} perdidos)`,
          `Receita ganha: R$ ${totalRevenue.toLocaleString('pt-BR')}`,
        ],
      },
      {
        titulo: 'Top motivos de perda',
        linhas: topReasons.length
          ? topReasons.map(([r, c], i) => `${i + 1}. ${r} - ${c} ocorrencias`)
          : ['Sem perdas analisadas no periodo.'],
      },
      {
        titulo: 'Concorrentes mais frequentes',
        linhas: topCompetitors.length
          ? topCompetitors.map(([c, n], i) => `${i + 1}. ${c} - ${n} encontros`)
          : ['Nenhum concorrente registrado no periodo.'],
      },
    ];

    const pdfBytes = await construirPdf(
      'Win/Loss Intelligence - Relatorio Executivo',
      `Gerado em ${new Date().toLocaleString('pt-BR')} | ultimos ${periodDays} dias`,
      secoes,
    );

    // Persiste o PDF no bucket privado; se o upload falhar, devolve o arquivo
    // no próprio payload (base64) para o front baixar — ver ExportPdfButton.
    const bucket = 'winloss-reports';
    // Prefixo com o id do usuário: as policies de storage.objects do bucket
    // (migration 20270217000000) escopam leitura/escrita pela primeira pasta.
    const fileName =
      `${authCtx!.userId}/winloss-report-${toBusinessDate()}-${crypto.randomUUID().slice(0, 8)}.pdf`;

    let signedUrl: string | null = null;
    try {
      const { error: upErr } = await supabase.storage
        .from(bucket)
        // `pdfBytes` vem de pdf-lib como Uint8Array<ArrayBufferLike>, e BlobPart
        // exige ArrayBuffer concreto. A cópia abaixo fixa o tipo do buffer sem
        // asserção, e o custo é um relatório de poucos KB.
        .upload(fileName, new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' }), {
          contentType: 'application/pdf',
          upsert: false,
        });
      if (!upErr) {
        const { data: signed } = await supabase.storage
          .from(bucket)
          .createSignedUrl(fileName, 60 * 60);
        signedUrl = signed?.signedUrl ?? null;
      } else {
        console.warn('storage upload failed, returning inline:', upErr.message);
      }
    } catch (e) {
      console.warn('storage upload failed, returning inline:', e);
    }

    return new Response(
      JSON.stringify({
        url: signedUrl,
        format: 'pdf',
        fileName: fileName.split('/').pop(),
        inlineBase64: signedUrl ? null : paraBase64(pdfBytes),
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (e) {
    console.error('export-winloss-pdf error:', e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : 'unknown' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
}));
