/**
 * RN-24 (fase 1): prova de aprovação do orçamento pelo e-mail do cliente.
 *
 * Funções puras usadas pelo diálogo "Registrar aprovação": ler os cabeçalhos
 * de um `.eml`, sugerir a classificação da resposta, calcular o sha256 do
 * arquivo e mapear os erros das RPCs. A regra de verdade (domínio gratuito,
 * prova do mesmo orçamento, quem pode liberar) mora no banco — migration
 * 20261219640000 —; aqui só se ajuda o vendedor a preencher.
 */

export const BUCKET_PROVAS_DE_APROVACAO = 'quote-approval-evidence';

/** Limite do bucket (25 MB) — o mesmo `file_size_limit` da migration. */
export const TAMANHO_MAXIMO_PROVA = 25 * 1024 * 1024;

export const EXTENSOES_ACEITAS = ['.eml', '.msg', '.pdf'] as const;

export type ClassificacaoSugerida = 'aprovacao' | 'recusa' | 'duvida' | 'indefinida';

export interface CabecalhosDoEmail {
  remetenteEmail: string | null;
  remetenteNome: string | null;
  messageId: string | null;
  inReplyTo: string | null;
  assunto: string | null;
  recebidoEm: string | null;
  dkim: string | null;
  spf: string | null;
  dmarc: string | null;
  corpo: string;
}

/** Extensão em minúsculas (com ponto) ou `null`. */
export function extensaoDoArquivo(nome: string): string | null {
  const m = /\.[^./\\]+$/.exec(nome.trim().toLowerCase());
  return m ? m[0] : null;
}

/** MIME aceito pelo bucket para o arquivo (navegador costuma mandar vazio para .eml/.msg). */
export function mimeDaProva(nome: string): string {
  switch (extensaoDoArquivo(nome)) {
    case '.eml':
      return 'message/rfc822';
    case '.msg':
      return 'application/vnd.ms-outlook';
    case '.pdf':
      return 'application/pdf';
    default:
      return 'application/octet-stream';
  }
}

/** Mensagem de erro do arquivo, ou `null` se aceito. */
export function validarArquivoDeProva(arquivo: {
  name: string;
  size: number;
}): string | null {
  const ext = extensaoDoArquivo(arquivo.name);
  if (!ext || !(EXTENSOES_ACEITAS as readonly string[]).includes(ext)) {
    return 'Anexe o e-mail do cliente em .eml, .msg ou PDF.';
  }
  if (arquivo.size <= 0) return 'O arquivo está vazio.';
  if (arquivo.size > TAMANHO_MAXIMO_PROVA) return 'O arquivo passa de 25 MB.';
  return null;
}

/** Nome seguro para o caminho no storage (sem barra, espaço ou acento). */
export function nomeSeguroDoArquivo(nome: string): string {
  const limpo = nome
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return (limpo || 'email').slice(0, 120);
}

/** Caminho no bucket: a primeira pasta é o id do orçamento (exigido pela policy). */
export function caminhoDaProva(quoteId: string, sha256: string, nome: string): string {
  return `${quoteId}/${sha256}-${nomeSeguroDoArquivo(nome)}`;
}

export async function sha256Hex(dados: ArrayBuffer): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', dados);
  return Array.from(new Uint8Array(hash))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function emailValido(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

export function dominioDoEmail(email: string): string {
  return email.trim().toLowerCase().split('@')[1] ?? '';
}

/** Decodifica palavras RFC 2047 (`=?UTF-8?B?...?=` / `=?UTF-8?Q?...?=`). */
export function decodificarRfc2047(valor: string): string {
  return valor
    .replace(/\?=\s+=\?/g, '?==?')
    .replace(
      /=\?([^?]+)\?([bBqQ])\?([^?]*)\?=/g,
      (_m, charset: string, enc: string, texto: string) => {
        try {
          let bytes: Uint8Array;
          if (enc.toUpperCase() === 'B') {
            const bin = atob(texto);
            bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
          } else {
            const q = texto.replace(/_/g, ' ');
            const out: number[] = [];
            for (let i = 0; i < q.length; i++) {
              if (q[i] === '=' && /^[0-9A-Fa-f]{2}$/.test(q.slice(i + 1, i + 3))) {
                out.push(parseInt(q.slice(i + 1, i + 3), 16));
                i += 2;
              } else {
                out.push(q.charCodeAt(i));
              }
            }
            bytes = Uint8Array.from(out);
          }
          return new TextDecoder(charset.toLowerCase()).decode(bytes);
        } catch {
          return texto;
        }
      }
    );
}

function extrairEndereco(valor: string): { email: string | null; nome: string | null } {
  const decodificado = decodificarRfc2047(valor).trim();
  const angulo = /<([^>]+)>/.exec(decodificado);
  const email = (
    angulo?.[1] ??
    /[^\s<>"]+@[^\s<>"]+/.exec(decodificado)?.[0] ??
    ''
  ).trim();
  const nome = angulo
    ? decodificado.slice(0, angulo.index).trim().replace(/^"|"$/g, '').trim() || null
    : null;
  return { email: email && emailValido(email) ? email.toLowerCase() : null, nome };
}

function resultadoDeAutenticacao(
  cabecalho: string,
  metodo: 'dkim' | 'spf' | 'dmarc'
): string | null {
  const m = new RegExp(`\\b${metodo}=([a-z]+)`, 'i').exec(cabecalho);
  return m ? m[1].toLowerCase() : null;
}

/**
 * Lê os cabeçalhos de um `.eml` (RFC 5322): desdobra linhas continuadas e pega
 * From, Message-ID, In-Reply-To, Subject, Date e Authentication-Results. O
 * resultado DKIM/SPF/DMARC é o que está escrito no arquivo — não é checagem
 * criptográfica (essa é do Fuxico, na fase 2).
 */
export function lerCabecalhosDoEml(conteudo: string): CabecalhosDoEmail {
  const normalizado = conteudo.replace(/\r\n/g, '\n');
  const fim = normalizado.indexOf('\n\n');
  const blocoCabecalho = fim >= 0 ? normalizado.slice(0, fim) : normalizado;
  const corpo = fim >= 0 ? normalizado.slice(fim + 2) : '';

  const cabecalhos: Array<[string, string]> = [];
  for (const linha of blocoCabecalho.split('\n')) {
    if (/^[ \t]/.test(linha) && cabecalhos.length > 0) {
      cabecalhos[cabecalhos.length - 1][1] += ' ' + linha.trim();
      continue;
    }
    const i = linha.indexOf(':');
    if (i > 0)
      cabecalhos.push([
        linha.slice(0, i).trim().toLowerCase(),
        linha.slice(i + 1).trim(),
      ]);
  }
  const primeiro = (nome: string) => cabecalhos.find(([n]) => n === nome)?.[1] ?? null;
  const autenticacao = cabecalhos
    .filter(([n]) => n === 'authentication-results')
    .map(([, v]) => v)
    .join('; ');

  const from = primeiro('from');
  const endereco = from ? extrairEndereco(from) : { email: null, nome: null };
  const data = primeiro('date');
  const dataIso =
    data && !Number.isNaN(Date.parse(data)) ? new Date(data).toISOString() : null;
  const assunto = primeiro('subject');

  return {
    remetenteEmail: endereco.email,
    remetenteNome: endereco.nome,
    messageId: primeiro('message-id'),
    inReplyTo: primeiro('in-reply-to'),
    assunto: assunto ? decodificarRfc2047(assunto) : null,
    recebidoEm: dataIso,
    dkim: autenticacao ? resultadoDeAutenticacao(autenticacao, 'dkim') : null,
    spf: autenticacao ? resultadoDeAutenticacao(autenticacao, 'spf') : null,
    dmarc: autenticacao ? resultadoDeAutenticacao(autenticacao, 'dmarc') : null,
    corpo,
  };
}

const SINAIS_DE_RECUSA = [
  /n[aã]o\s+(vamos\s+)?(aprov|seguir|fechar|aceit)/i,
  /\brecus/i,
  /\bdeclin/i,
  /\bcancel/i,
  /fora do (nosso )?or[cç]amento/i,
];
const SINAIS_DE_APROVACAO = [
  /\baprovad[oa]s?\b/i,
  /\baprovo\b/i,
  /\bde acordo\b/i,
  /pode(m)?\s+(seguir|prosseguir|produzir|fechar|faturar)/i,
  /\bfechad[oa]\b/i,
  /\bok,?\s+pode\b/i,
  /\bautoriz/i,
];
const SINAIS_DE_DUVIDA = [
  /\?/,
  /\bd[uú]vida/i,
  /\bconsegue(m)?\b/i,
  /\bseria poss[ií]vel\b/i,
];

/**
 * Sugestão da classificação da resposta. É só sugestão: quem confirma que é
 * aprovação é o vendedor (decisão do dono, 13/12/2026). Recusa vence aprovação
 * ("não vamos aprovar" contém "aprov").
 */
export function sugerirClassificacao(
  texto: string | null | undefined
): ClassificacaoSugerida {
  // Só a resposta nova: corta o histórico citado ("> ..." e "Em ..., escreveu:").
  const resposta = (texto ?? '')
    .split('\n')
    .filter(l => !l.trimStart().startsWith('>'))
    .join('\n')
    .split(
      /\n(?:Em .{0,80}escreveu:|On .{0,80}wrote:|-----\s*Original Message|De:\s)/i
    )[0]
    .slice(0, 4000);
  if (!resposta.trim()) return 'indefinida';
  if (SINAIS_DE_RECUSA.some(r => r.test(resposta))) return 'recusa';
  if (SINAIS_DE_APROVACAO.some(r => r.test(resposta))) return 'aprovacao';
  if (SINAIS_DE_DUVIDA.some(r => r.test(resposta))) return 'duvida';
  return 'indefinida';
}

export const ROTULO_CLASSIFICACAO: Record<ClassificacaoSugerida, string> = {
  aprovacao: 'Parece aprovação',
  recusa: 'Parece recusa',
  duvida: 'Parece dúvida',
  indefinida: 'Sem sugestão',
};

export type ErroAprovacaoCodigo =
  | 'NOT_AUTHENTICATED'
  | 'QUOTE_NOT_FOUND'
  | 'FORBIDDEN'
  | 'ALREADY_APPROVED'
  | 'APPROVAL_EVIDENCE_REQUIRED'
  | 'APPROVAL_EVIDENCE_MISMATCH'
  | 'FREE_EMAIL_NEEDS_OVERRIDE'
  | 'PROVA_DE_OUTRA_VERSAO'
  | 'JUSTIFICATIVA_OBRIGATORIA'
  | 'EVIDENCE_NOT_FOUND'
  | 'NOT_FREE_EMAIL'
  | 'DUPLICADA'
  | 'UNKNOWN';

export const MENSAGENS_ERRO_APROVACAO: Record<ErroAprovacaoCodigo, string> = {
  NOT_AUTHENTICATED: 'Sessão expirada. Faça login novamente.',
  QUOTE_NOT_FOUND: 'Orçamento não encontrado.',
  FORBIDDEN: 'Você não tem permissão para esta ação.',
  ALREADY_APPROVED: 'Este orçamento já está aprovado.',
  APPROVAL_EVIDENCE_REQUIRED:
    'Aprovação só vale com o e-mail do cliente anexado como prova.',
  APPROVAL_EVIDENCE_MISMATCH: 'Esta prova não é deste orçamento.',
  FREE_EMAIL_NEEDS_OVERRIDE:
    'E-mail gratuito não formaliza aprovação. Peça ao coordenador para liberar com justificativa.',
  PROVA_DE_OUTRA_VERSAO:
    'O orçamento mudou depois deste e-mail. Anexe a nova aprovação do cliente.',
  JUSTIFICATIVA_OBRIGATORIA: 'Escreva a justificativa (mínimo 10 caracteres).',
  EVIDENCE_NOT_FOUND: 'Prova não encontrada.',
  NOT_FREE_EMAIL: 'Este e-mail já é corporativo; não precisa liberação.',
  DUPLICADA: 'Este e-mail já foi anexado a este orçamento.',
  UNKNOWN: 'Não foi possível concluir. Tente de novo.',
};

/** Código `[CODIGO]` da mensagem da RPC/guarda; violação de unicidade vira DUPLICADA. */
export function codigoDoErroDeAprovacao(
  erro: { message?: string; code?: string } | null
): ErroAprovacaoCodigo {
  if (!erro) return 'UNKNOWN';
  if (erro.code === '23505') return 'DUPLICADA';
  const m = /\[([A-Z_]+)\]/.exec(erro.message ?? '');
  const codigo = m?.[1] as ErroAprovacaoCodigo | undefined;
  return codigo && codigo in MENSAGENS_ERRO_APROVACAO ? codigo : 'UNKNOWN';
}
