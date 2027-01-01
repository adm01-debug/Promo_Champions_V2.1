/**
 * Varredura de PII em campos JSONB (LGPD) — RPC `anonymize_jsonb_pii`.
 *
 * A RPC existe desde 20261208120000 e não tinha nenhum chamador no front: a
 * tela de solicitações do titular só executava `anonymize_data_subject`, que
 * cobre as colunas tipadas. Dado do titular escondido dentro de coluna JSONB
 * (payload de webhook, metadata, snapshot) continuava lá.
 *
 * `p_dry_run=true` é o padrão da própria função: relata o que SERIA alterado,
 * sem alterar. A tela sempre faz a prévia antes de deixar aplicar.
 *
 * Guarda da RPC (20261208120000_jsonb_pii_varredura_automatica.sql:185-187):
 * só `service_role` ou `is_admin_or_manager(auth.uid())`; qualquer outro recebe
 * `forbidden`. GRANT EXECUTE para `authenticated` (linha 298).
 */
import { useMutation } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface JsonbPiiScanInput {
  email?: string;
  telefone?: string;
  ip?: string;
  subjectId?: string;
  /** false aplica de verdade; a tela só manda false depois de uma prévia. */
  dryRun: boolean;
}

export interface JsonbPiiScanResult {
  dry_run: boolean;
  linhas_afetadas: number;
  por_tabela: Record<string, number>;
  erros: Record<string, string>;
  chaves_varridas: string[];
}

/** Mensagens da RPC traduzidas para quem não é dev. */
/** Texto das duas telas que trocavam dado pessoal: só o que é verdade hoje, sem prometer análise nem prazo. */
export const EXECUCAO_DESLIGADA =
  'Esta execução está desligada. Nenhum dado foi alterado, e o pedido continua registrado e em aberto.';

/** O banco não deixa quem está logado executar (migration 20270374000000). */
export function execucaoDesligada(error: unknown): boolean {
  const e = error as { code?: unknown; message?: unknown } | null;
  return (
    e?.code === '42501' ||
    (typeof e?.message === 'string' &&
      e.message.includes('permission denied for function'))
  );
}

export function mensagemDeErro(error: unknown): string {
  if (execucaoDesligada(error)) {
    return 'A varredura está desligada. Nenhum dado foi alterado.';
  }
  const bruto = (error as { message?: unknown } | null)?.message;
  const msg = typeof bruto === 'string' ? bruto : '';
  if (msg.includes('forbidden')) {
    return 'Só admin ou gestor pode varrer PII em campos livres.';
  }
  if (msg.includes('pelo menos um identificador')) {
    return 'Informe pelo menos um identificador do titular (e-mail, telefone, IP ou ID).';
  }
  return msg || 'Falha na varredura de PII.';
}

/** Há identificador suficiente para a RPC aceitar a chamada? */
export function temIdentificador(input: Omit<JsonbPiiScanInput, 'dryRun'>): boolean {
  return Boolean(
    input.email?.trim() ||
    input.telefone?.trim() ||
    input.ip?.trim() ||
    input.subjectId?.trim()
  );
}

/** `{tabela: n}` ordenado da tabela com mais linhas para a com menos. */
export function porTabelaOrdenado(
  resultado: JsonbPiiScanResult | null
): Array<{ tabela: string; linhas: number }> {
  if (!resultado) return [];
  return Object.entries(resultado.por_tabela ?? {})
    .map(([tabela, linhas]) => ({ tabela, linhas: Number(linhas) }))
    .sort((a, b) => b.linhas - a.linhas || a.tabela.localeCompare(b.tabela));
}

export function errosOrdenados(
  resultado: JsonbPiiScanResult | null
): Array<{ tabela: string; erro: string }> {
  if (!resultado) return [];
  return Object.entries(resultado.erros ?? {})
    .map(([tabela, erro]) => ({ tabela, erro: String(erro) }))
    .sort((a, b) => a.tabela.localeCompare(b.tabela));
}

function semVazios(valor: string | undefined): string | undefined {
  const limpo = valor?.trim();
  return limpo ? limpo : undefined;
}

function mapaDeNumeros(valor: unknown): Record<string, number> {
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return {};
  const saida: Record<string, number> = {};
  for (const [chave, bruto] of Object.entries(valor)) {
    const n = Number(bruto);
    if (Number.isFinite(n)) saida[chave] = n;
  }
  return saida;
}

function mapaDeTextos(valor: unknown): Record<string, string> {
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return {};
  const saida: Record<string, string> = {};
  for (const [chave, bruto] of Object.entries(valor)) saida[chave] = String(bruto);
  return saida;
}

/** A RPC devolve `jsonb`; os tipos gerados dizem só `Json`. Normaliza sem asserção. */
export function normalizarResultado(bruto: unknown): JsonbPiiScanResult {
  const obj =
    bruto && typeof bruto === 'object' && !Array.isArray(bruto)
      ? (bruto as Record<string, unknown>)
      : {};
  const chaves = Array.isArray(obj.chaves_varridas)
    ? obj.chaves_varridas.map(c => String(c))
    : [];
  return {
    dry_run: obj.dry_run !== false,
    linhas_afetadas: Number(obj.linhas_afetadas ?? 0) || 0,
    por_tabela: mapaDeNumeros(obj.por_tabela),
    erros: mapaDeTextos(obj.erros),
    chaves_varridas: chaves,
  };
}

export function useJsonbPiiScan() {
  return useMutation({
    mutationFn: async (input: JsonbPiiScanInput): Promise<JsonbPiiScanResult> => {
      const { data, error } = await supabase.rpc('anonymize_jsonb_pii', {
        p_subject_email: semVazios(input.email),
        p_subject_id: semVazios(input.subjectId),
        p_phone: semVazios(input.telefone),
        p_ip: semVazios(input.ip),
        p_dry_run: input.dryRun,
      });
      if (error) throw error;
      return normalizarResultado(data);
    },
  });
}
