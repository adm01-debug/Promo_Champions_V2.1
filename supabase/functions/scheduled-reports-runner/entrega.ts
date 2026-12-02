/**
 * Entrega do relatório agendado aos destinatários.
 *
 * POR QUE ISSO EXISTE
 *
 * O runner gerava o relatório, subia o arquivo no bucket `report-snapshots`,
 * gravava `scheduled_report_runs` com `status: 'success'` e atualizava
 * `last_run_at` — e **nunca usava o campo `recipients`**. Quem cadastrou um
 * agendamento com três e-mails via "sucesso" em toda execução e não recebia
 * nada, para sempre. O arquivo ficava num bucket que a pessoa não sabe abrir.
 *
 * Módulo puro (sem Deno, sem Supabase, sem fetch) para o recorte de
 * destinatários e o corpo do e-mail terem teste próprio.
 */

export interface DadosDoEmail {
  nomeDoAgendamento: string;
  formato: string;
  linhas: number;
  url: string;
  /** Dias até o link assinado expirar, para o texto dizer a verdade. */
  diasDeValidade: number;
}

/**
 * Destinatários válidos, sem repetição e normalizados.
 *
 * Mais do que estética: e-mail repetido no cadastro geraria duas cópias do
 * mesmo relatório, e string vazia ou sem `@` viraria uma falha de envio que
 * marcaria a execução inteira como problemática.
 */
export function destinatariosValidos(recipients: unknown): string[] {
  if (!Array.isArray(recipients)) return [];
  const vistos = new Set<string>();
  for (const bruto of recipients) {
    if (typeof bruto !== 'string') continue;
    const e = bruto.trim().toLowerCase();
    // Checagem mínima de forma: algo@algo.algo, sem espaço.
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) continue;
    vistos.add(e);
  }
  return [...vistos];
}

export function assuntoDoEmail(d: DadosDoEmail): string {
  return `Relatório "${d.nomeDoAgendamento}" — ${d.linhas} linha${d.linhas === 1 ? '' : 's'}`;
}

/** Escapa o que vai para dentro do HTML; nome de agendamento é texto digitado. */
export function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function corpoDoEmail(d: DadosDoEmail): string {
  const nome = escaparHtml(d.nomeDoAgendamento);
  const formato = escaparHtml(d.formato.toUpperCase());
  return [
    `<p>O relatório <strong>${nome}</strong> foi gerado.</p>`,
    `<p>${d.linhas} linha${d.linhas === 1 ? '' : 's'}, formato ${formato}.</p>`,
    `<p><a href="${escaparHtml(d.url)}">Baixar o arquivo</a></p>`,
    `<p style="color:#666;font-size:12px">O link vale ${d.diasDeValidade} dia${
      d.diasDeValidade === 1 ? '' : 's'
    }. Depois disso, gere o relatório de novo pela tela de relatórios agendados.</p>`,
  ].join('\n');
}

export interface ResultadoDaEntrega {
  enviados: number;
  falhas: Array<{ para: string; motivo: string }>;
}

/**
 * Decide o status da execução a partir da entrega.
 *
 * Sem destinatário cadastrado, gerar o arquivo É o trabalho — sucesso. Com
 * destinatário e nenhum envio concluído, a execução falhou mesmo que o arquivo
 * exista: o agendamento serve para entregar. Entrega parcial fica como sucesso
 * com o erro registrado, para não repetir o envio de quem já recebeu.
 */
export function statusDaExecucao(
  destinatarios: number,
  r: ResultadoDaEntrega
): 'success' | 'failed' {
  if (destinatarios === 0) return 'success';
  return r.enviados > 0 ? 'success' : 'failed';
}

/** Mensagem de erro de entrega, ou `null` quando tudo saiu. */
export function erroDaEntrega(r: ResultadoDaEntrega): string | null {
  if (r.falhas.length === 0) return null;
  const amostra = r.falhas
    .slice(0, 5)
    .map(f => `${f.para}: ${f.motivo}`)
    .join('; ');
  const resto = r.falhas.length > 5 ? ` (+${r.falhas.length - 5})` : '';
  return `Falha ao enviar para ${r.falhas.length} destinatário(s) — ${amostra}${resto}`;
}
