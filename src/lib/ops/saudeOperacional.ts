/**
 * Regras de negócio da tela /admin/saude-operacional (módulo puro, sem I/O).
 *
 * Todo limiar usado pela tela mora aqui, em LIMIARES, para ser lido, discutido
 * e testado num lugar só. A tela só renderiza o que estas funções devolvem.
 *
 * ---------------------------------------------------------------------------
 * `public.fn_test_mark_cron_failure` NÃO é exposta na UI de produção.
 * Lida no banco: é SECURITY DEFINER, só `service_role` tem EXECUTE, recusa
 * `_jobid >= 0` ("requires negative synthetic jobid") e grava em
 * `cron_failure_alerts` um alerta sintético com `ON CONFLICT (jobid,start_time)
 * DO UPDATE`. Ou seja: existe para os testes de integração do alerta de cron
 * fabricarem falhas falsas. Um botão para isso numa tela de produção só
 * poluiria o painel de falhas e dispararia alerta falso. Fica só no banco.
 * O mesmo vale para `cleanup_old_audit_logs`: EXECUTE só para `service_role`
 * (o navegador não consegue chamar) e a limpeza do audit_log já está em
 * `cleanup_old_records`, que a aba Manutenção expõe.
 * ---------------------------------------------------------------------------
 */

export type Severidade = 'ok' | 'atencao' | 'critico';

const ORDEM_SEVERIDADE: Record<Severidade, number> = { ok: 0, atencao: 1, critico: 2 };

export function piorSeveridade(...itens: Severidade[]): Severidade {
  return itens.reduce<Severidade>(
    (pior, atual) => (ORDEM_SEVERIDADE[atual] > ORDEM_SEVERIDADE[pior] ? atual : pior),
    'ok'
  );
}

/** Limiares da tela. Mudou a regra de negócio? Muda aqui e no teste. */
export const LIMIARES = {
  cron: {
    /** Janela para contar falhas repetidas de um mesmo job. */
    janelaHoras: 24,
    /** >= N falhas do mesmo job na janela = crítico. */
    falhasCriticas: 3,
    /** >= N falhas (1 ou 2) na janela = atenção. */
    falhasAtencao: 1,
    /** Job sem execução registrada há mais que isto = atenção (tolera job semanal). */
    ultimaExecucaoDias: 7,
  },
  transacoes: {
    /** % de rollback entre dois snapshots. */
    rollbackPctAtencao: 5,
    rollbackPctCritico: 15,
    /** Abaixo disto, o intervalo é pequeno demais para a taxa significar algo. */
    minTransacoesParaTaxa: 50,
    /** Deadlocks novos no intervalo. */
    deadlocksAtencao: 1,
    deadlocksCritico: 3,
  },
  webhooksEntrada: {
    /** Taxa de rejected+error sobre o total da janela. */
    falhaPctAtencao: 10,
    falhaPctCritico: 25,
    /** Amostra mínima para classificar (evita 1 erro em 2 = 50%). */
    amostraMinima: 10,
  },
  webhooksSaida: {
    falhaPctAtencao: 10,
    falhaPctCritico: 25,
    amostraMinima: 10,
  },
  dispatchRate: {
    /** Uso do rate limit da assinatura (disparos/min contra o limite). */
    usoPctAtencao: 80,
    usoPctCritico: 100,
  },
  replay: {
    /** % de replays "skipped_locked" (disputa de lock) que merece atenção. */
    skippedLockedPctAtencao: 30,
    amostraMinima: 10,
  },
  manutencao: {
    logsDiasPadrao: 90,
    logsDiasMin: 30,
    logsDiasMax: 3650,
    atividadesDiasPadrao: 365,
    /** Arquivar atividade com menos de 90 dias é erro de digitação, não rotina. */
    atividadesDiasMin: 90,
    atividadesDiasMax: 3650,
  },
} as const;

const MS_HORA = 3_600_000;
const MS_DIA = 24 * MS_HORA;

// ---------------------------------------------------------------------------
// Falhas de cron
// ---------------------------------------------------------------------------

export interface AlertaCron {
  jobid: number;
  jobname: string | null;
  start_time: string;
  notified_admin_count: number;
}

export interface ResumoFalhaCron {
  jobid: number;
  jobname: string;
  falhasJanela: number;
  falhasTotal: number;
  ultimaFalha: string;
  /** Algum alerta da janela saiu sem nenhum admin notificado. */
  semDestinatario: boolean;
  severidade: Severidade;
}

/**
 * Agrupa os alertas por job. Regra: >= 3 falhas do mesmo job em 24h = crítico;
 * 1 ou 2 = atenção; só falha antiga (fora da janela) = ok (fica no histórico).
 * Alerta da janela com 0 admins notificados sobe pelo menos para atenção.
 */
export function resumirFalhasCron(
  alertas: AlertaCron[],
  agora: Date = new Date()
): ResumoFalhaCron[] {
  const corte = agora.getTime() - LIMIARES.cron.janelaHoras * MS_HORA;
  const porJob = new Map<number, AlertaCron[]>();
  for (const a of alertas) {
    const lista = porJob.get(a.jobid);
    if (lista) lista.push(a);
    else porJob.set(a.jobid, [a]);
  }

  const resumos: ResumoFalhaCron[] = [];
  for (const [jobid, lista] of porJob) {
    const naJanela = lista.filter(a => new Date(a.start_time).getTime() >= corte);
    const semDestinatario = naJanela.some(a => a.notified_admin_count === 0);
    let severidade: Severidade = 'ok';
    if (naJanela.length >= LIMIARES.cron.falhasCriticas) severidade = 'critico';
    else if (naJanela.length >= LIMIARES.cron.falhasAtencao || semDestinatario)
      severidade = 'atencao';

    const ultima = lista.reduce(
      (maisRecente, a) => (a.start_time > maisRecente ? a.start_time : maisRecente),
      lista[0]?.start_time ?? ''
    );
    resumos.push({
      jobid,
      jobname: lista.find(a => a.jobname)?.jobname ?? `job ${jobid}`,
      falhasJanela: naJanela.length,
      falhasTotal: lista.length,
      ultimaFalha: ultima,
      semDestinatario,
      severidade,
    });
  }

  return resumos.sort(
    (a, b) =>
      ORDEM_SEVERIDADE[b.severidade] - ORDEM_SEVERIDADE[a.severidade] ||
      b.falhasJanela - a.falhasJanela ||
      (a.ultimaFalha < b.ultimaFalha ? 1 : -1)
  );
}

/** Job sem execução registrada há mais de 7 dias = atenção. */
export function classificarUltimaExecucao(
  lastStart: string,
  agora: Date = new Date()
): Severidade {
  const idade = agora.getTime() - new Date(lastStart).getTime();
  return idade > LIMIARES.cron.ultimaExecucaoDias * MS_DIA ? 'atencao' : 'ok';
}

// ---------------------------------------------------------------------------
// Transações do banco (db_rollback_snapshots)
// ---------------------------------------------------------------------------

export interface SnapshotTransacoes {
  captured_at: string;
  xact_commit: number;
  xact_rollback: number;
  deadlocks: number;
  temp_files: number;
  temp_bytes: number;
}

export interface PontoTransacoes {
  captured_at: string;
  intervaloSeg: number;
  commitsPorMin: number;
  rollbacksPorMin: number;
  /** % de rollback sobre commits+rollbacks do intervalo (0 se amostra pequena). */
  rollbackPct: number;
  deadlocksNovos: number;
  tempFilesNovos: number;
  tempBytesNovos: number;
  /** Contador decresceu (restart do Postgres): o intervalo não tem taxa válida. */
  contadorReiniciado: boolean;
  severidade: Severidade;
}

const arredondar = (n: number, casas = 2) => {
  const f = 10 ** casas;
  return Math.round(n * f) / f;
};

export function classificarTransacoes(
  rollbackPct: number,
  totalTransacoes: number,
  deadlocksNovos: number
): Severidade {
  const t = LIMIARES.transacoes;
  let sev: Severidade = 'ok';
  if (totalTransacoes >= t.minTransacoesParaTaxa) {
    if (rollbackPct >= t.rollbackPctCritico) sev = 'critico';
    else if (rollbackPct >= t.rollbackPctAtencao) sev = 'atencao';
  }
  if (deadlocksNovos >= t.deadlocksCritico) return 'critico';
  if (deadlocksNovos >= t.deadlocksAtencao) return piorSeveridade(sev, 'atencao');
  return sev;
}

/**
 * Os contadores de pg_stat_database são cumulativos: a taxa vem da diferença
 * entre dois snapshots consecutivos. Mesma regra de
 * `admin_get_rollback_rate_series`: contador que diminui = restart, taxa 0.
 * O primeiro snapshot não tem anterior e fica de fora da série.
 */
export function calcularSerieTransacoes(
  snapshots: SnapshotTransacoes[]
): PontoTransacoes[] {
  const ordenados = [...snapshots].sort((a, b) =>
    a.captured_at < b.captured_at ? -1 : a.captured_at > b.captured_at ? 1 : 0
  );
  const pontos: PontoTransacoes[] = [];
  for (let i = 1; i < ordenados.length; i++) {
    const ant = ordenados[i - 1];
    const atual = ordenados[i];
    if (!ant || !atual) continue;
    const intervaloSeg =
      (new Date(atual.captured_at).getTime() - new Date(ant.captured_at).getTime()) /
      1000;
    const reiniciado =
      atual.xact_commit < ant.xact_commit ||
      atual.xact_rollback < ant.xact_rollback ||
      atual.deadlocks < ant.deadlocks;

    if (reiniciado || intervaloSeg <= 0) {
      pontos.push({
        captured_at: atual.captured_at,
        intervaloSeg: Math.max(intervaloSeg, 0),
        commitsPorMin: 0,
        rollbacksPorMin: 0,
        rollbackPct: 0,
        deadlocksNovos: 0,
        tempFilesNovos: 0,
        tempBytesNovos: 0,
        contadorReiniciado: reiniciado,
        severidade: 'ok',
      });
      continue;
    }

    const commits = atual.xact_commit - ant.xact_commit;
    const rollbacks = atual.xact_rollback - ant.xact_rollback;
    const total = commits + rollbacks;
    const rollbackPct = total > 0 ? (rollbacks * 100) / total : 0;
    const deadlocksNovos = atual.deadlocks - ant.deadlocks;
    pontos.push({
      captured_at: atual.captured_at,
      intervaloSeg,
      commitsPorMin: arredondar((commits * 60) / intervaloSeg),
      rollbacksPorMin: arredondar((rollbacks * 60) / intervaloSeg),
      rollbackPct: arredondar(rollbackPct),
      deadlocksNovos,
      tempFilesNovos: Math.max(atual.temp_files - ant.temp_files, 0),
      tempBytesNovos: Math.max(atual.temp_bytes - ant.temp_bytes, 0),
      contadorReiniciado: false,
      severidade: classificarTransacoes(rollbackPct, total, deadlocksNovos),
    });
  }
  return pontos;
}

export interface ResumoTransacoes {
  pontos: number;
  severidade: Severidade;
  maxRollbackPct: number;
  totalDeadlocks: number;
  pontosCriticos: number;
  pontosAtencao: number;
}

export function resumirTransacoes(pontos: PontoTransacoes[]): ResumoTransacoes {
  return {
    pontos: pontos.length,
    severidade: piorSeveridade(...pontos.map(p => p.severidade)),
    maxRollbackPct: pontos.reduce((m, p) => Math.max(m, p.rollbackPct), 0),
    totalDeadlocks: pontos.reduce((s, p) => s + p.deadlocksNovos, 0),
    pontosCriticos: pontos.filter(p => p.severidade === 'critico').length,
    pontosAtencao: pontos.filter(p => p.severidade === 'atencao').length,
  };
}

// ---------------------------------------------------------------------------
// Webhooks
// ---------------------------------------------------------------------------

export const OUTCOMES_ENTRADA = [
  'accepted',
  'duplicate',
  'rejected',
  'error',
  'ignored',
] as const;
export type OutcomeEntrada = (typeof OUTCOMES_ENTRADA)[number];

export const ROTULO_OUTCOME: Record<OutcomeEntrada, string> = {
  accepted: 'Aceito',
  duplicate: 'Duplicado',
  rejected: 'Rejeitado',
  error: 'Erro',
  ignored: 'Ignorado',
};

export interface LinhaEntrada {
  outcome: string;
}

export interface ResumoTaxaFalha {
  total: number;
  falhas: number;
  falhaPct: number;
  severidade: Severidade;
}

function classificarTaxa(
  total: number,
  falhas: number,
  lim: { falhaPctAtencao: number; falhaPctCritico: number; amostraMinima: number }
): ResumoTaxaFalha {
  const falhaPct = total > 0 ? arredondar((falhas * 100) / total, 1) : 0;
  let severidade: Severidade = 'ok';
  if (total >= lim.amostraMinima) {
    if (falhaPct >= lim.falhaPctCritico) severidade = 'critico';
    else if (falhaPct >= lim.falhaPctAtencao) severidade = 'atencao';
  }
  return { total, falhas, falhaPct, severidade };
}

/** Falha de entrada = `rejected` ou `error`. `duplicate`/`ignored` são normais. */
export function resumirEntrada(linhas: LinhaEntrada[]): {
  porOutcome: Record<string, number>;
} & ResumoTaxaFalha {
  const porOutcome: Record<string, number> = {};
  for (const l of linhas) porOutcome[l.outcome] = (porOutcome[l.outcome] ?? 0) + 1;
  const falhas = (porOutcome.rejected ?? 0) + (porOutcome.error ?? 0);
  return {
    porOutcome,
    ...classificarTaxa(linhas.length, falhas, LIMIARES.webhooksEntrada),
  };
}

export interface LinhaSaida {
  status: string;
  response_status: number | null;
  error_message: string | null;
}

const STATUS_SAIDA_FALHA = new Set(['failed', 'failure', 'error', 'timeout']);

/** Entrega de saída falhou: status de falha, HTTP >= 400 ou mensagem de erro. */
export function entregaSaidaFalhou(l: LinhaSaida): boolean {
  if (STATUS_SAIDA_FALHA.has(l.status.toLowerCase())) return true;
  if (l.response_status !== null && l.response_status >= 400) return true;
  return Boolean(l.error_message);
}

export function resumirSaida(linhas: LinhaSaida[]): ResumoTaxaFalha {
  const falhas = linhas.filter(entregaSaidaFalhou).length;
  return classificarTaxa(linhas.length, falhas, LIMIARES.webhooksSaida);
}

export interface DisparoRate {
  subscription_id: string;
  dispatched_at: string;
}

export interface LimiteAssinatura {
  id: string;
  url: string;
  rate_limit_per_minute: number;
}

export interface UsoRateLimit {
  subscription_id: string;
  url: string | null;
  disparosUltimoMin: number;
  disparosJanela: number;
  /** Pico de disparos num mesmo minuto dentro da janela. */
  picoPorMin: number;
  limitePorMin: number | null;
  usoPct: number | null;
  severidade: Severidade;
}

/** Uso do rate limit por assinatura: pico por minuto contra `rate_limit_per_minute`. */
export function calcularUsoRateLimit(
  disparos: DisparoRate[],
  limites: LimiteAssinatura[],
  agora: Date = new Date()
): UsoRateLimit[] {
  const porSub = new Map<string, number[]>();
  for (const d of disparos) {
    const t = new Date(d.dispatched_at).getTime();
    const lista = porSub.get(d.subscription_id);
    if (lista) lista.push(t);
    else porSub.set(d.subscription_id, [t]);
  }
  const limitePorId = new Map(limites.map(l => [l.id, l]));
  const umMinAtras = agora.getTime() - 60_000;

  const resultado: UsoRateLimit[] = [];
  for (const [subscription_id, tempos] of porSub) {
    const buckets = new Map<number, number>();
    for (const t of tempos) {
      const minuto = Math.floor(t / 60_000);
      buckets.set(minuto, (buckets.get(minuto) ?? 0) + 1);
    }
    const picoPorMin = Math.max(...buckets.values());
    const lim = limitePorId.get(subscription_id);
    const limitePorMin =
      lim && lim.rate_limit_per_minute > 0 ? lim.rate_limit_per_minute : null;
    const usoPct = limitePorMin ? arredondar((picoPorMin * 100) / limitePorMin, 0) : null;
    let severidade: Severidade = 'ok';
    if (usoPct !== null) {
      if (usoPct >= LIMIARES.dispatchRate.usoPctCritico) severidade = 'critico';
      else if (usoPct >= LIMIARES.dispatchRate.usoPctAtencao) severidade = 'atencao';
    }
    resultado.push({
      subscription_id,
      url: lim?.url ?? null,
      disparosUltimoMin: tempos.filter(t => t >= umMinAtras).length,
      disparosJanela: tempos.length,
      picoPorMin,
      limitePorMin,
      usoPct,
      severidade,
    });
  }
  return resultado.sort(
    (a, b) =>
      ORDEM_SEVERIDADE[b.severidade] - ORDEM_SEVERIDADE[a.severidade] ||
      b.picoPorMin - a.picoPorMin
  );
}

// ---------------------------------------------------------------------------
// Replay de dead-letter (auditoria)
// ---------------------------------------------------------------------------

export const OUTCOMES_REPLAY = [
  'replayed',
  'skipped_locked',
  'not_found_or_not_dead_letter',
] as const;

export const ROTULO_OUTCOME_REPLAY: Record<(typeof OUTCOMES_REPLAY)[number], string> = {
  replayed: 'Reprocessado',
  skipped_locked: 'Pulado (em uso)',
  not_found_or_not_dead_letter: 'Não encontrado / não é dead-letter',
};

export function resumirReplay(linhas: { outcome: string }[]): {
  porOutcome: Record<string, number>;
  total: number;
  skippedLockedPct: number;
  severidade: Severidade;
} {
  const porOutcome: Record<string, number> = {};
  for (const l of linhas) porOutcome[l.outcome] = (porOutcome[l.outcome] ?? 0) + 1;
  const total = linhas.length;
  const skippedLockedPct =
    total > 0 ? arredondar(((porOutcome.skipped_locked ?? 0) * 100) / total, 1) : 0;
  const severidade: Severidade =
    total >= LIMIARES.replay.amostraMinima &&
    skippedLockedPct >= LIMIARES.replay.skippedLockedPctAtencao
      ? 'atencao'
      : 'ok';
  return { porOutcome, total, skippedLockedPct, severidade };
}

// ---------------------------------------------------------------------------
// Migrações (migration_log)
// ---------------------------------------------------------------------------

export type SituacaoMigracao = 'ok' | 'falha' | 'pendente';

/** `migration_log.status` é texto livre (sem CHECK): classifica pelo que dá para ler. */
export function classificarMigracao(status: string): SituacaoMigracao {
  const s = status.trim().toLowerCase();
  if (/(fail|error|erro|falh|rollback|revert)/.test(s)) return 'falha';
  if (/(ok|success|sucesso|applied|aplicad|done|conclu|complete)/.test(s)) return 'ok';
  return 'pendente';
}

// ---------------------------------------------------------------------------
// Allowlist de jobs internos
// ---------------------------------------------------------------------------

const NOME_FUNCAO_EDGE = /^[a-z0-9][a-z0-9_-]{0,62}$/;

/** Normaliza (trim + minúsculas) e valida o nome da edge function. */
export function validarNomeFuncaoEdge(
  entrada: string
): { valido: true; nome: string } | { valido: false; motivo: string } {
  const nome = entrada.trim().toLowerCase();
  if (!nome) return { valido: false, motivo: 'Informe o nome da edge function.' };
  if (!NOME_FUNCAO_EDGE.test(nome))
    return {
      valido: false,
      motivo:
        'Use só letras minúsculas, números, hífen e sublinhado (até 63 caracteres).',
    };
  return { valido: true, nome };
}

// ---------------------------------------------------------------------------
// Versões de entidade (entity_versions)
// ---------------------------------------------------------------------------

/** Mesmo guard de `restore_record` no banco (soft delete só nestas tabelas). */
export const TABELAS_RESTAURAVEIS = [
  'clients',
  'activities',
  'products',
  'suppliers',
  'teams',
] as const;
export type TabelaRestauravel = (typeof TABELAS_RESTAURAVEIS)[number];

export function entidadeRestauravel(entityType: string): entityType is TabelaRestauravel {
  return (TABELAS_RESTAURAVEIS as readonly string[]).includes(entityType);
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const ehUuid = (valor: string) => UUID_RE.test(valor.trim());

export interface MudancaCampo {
  campo: string;
  tipo: 'adicionado' | 'removido' | 'alterado';
  antes: unknown;
  depois: unknown;
}

function achatar(valor: unknown, prefixo: string, saida: Map<string, unknown>) {
  if (valor !== null && typeof valor === 'object' && !Array.isArray(valor)) {
    const entradas = Object.entries(valor as Record<string, unknown>);
    if (entradas.length === 0 && prefixo) saida.set(prefixo, {});
    for (const [k, v] of entradas) achatar(v, prefixo ? `${prefixo}.${k}` : k, saida);
    return;
  }
  saida.set(prefixo, valor);
}

/**
 * Diferença campo a campo entre duas versões (objetos aninhados viram caminho
 * `a.b.c`; arrays são comparados inteiros). Só devolve o que mudou.
 */
export function diffVersoes(antes: unknown, depois: unknown): MudancaCampo[] {
  const a = new Map<string, unknown>();
  const b = new Map<string, unknown>();
  achatar(antes ?? {}, '', a);
  achatar(depois ?? {}, '', b);
  const campos = Array.from(new Set([...a.keys(), ...b.keys()])).sort();
  const mudancas: MudancaCampo[] = [];
  for (const campo of campos) {
    const temA = a.has(campo);
    const temB = b.has(campo);
    if (temA && !temB)
      mudancas.push({ campo, tipo: 'removido', antes: a.get(campo), depois: undefined });
    else if (!temA && temB)
      mudancas.push({
        campo,
        tipo: 'adicionado',
        antes: undefined,
        depois: b.get(campo),
      });
    else if (JSON.stringify(a.get(campo)) !== JSON.stringify(b.get(campo)))
      mudancas.push({
        campo,
        tipo: 'alterado',
        antes: a.get(campo),
        depois: b.get(campo),
      });
  }
  return mudancas;
}

// ---------------------------------------------------------------------------
// Manutenção
// ---------------------------------------------------------------------------

/** O que `cleanup_old_records()` apaga (corpo lido no banco). */
export const REGRAS_CLEANUP_OLD_RECORDS = [
  { tabela: 'audit_log', dias: 90 },
  { tabela: 'user_2fa_log', dias: 90 },
  { tabela: 'security_events', dias: 180 },
] as const;

/**
 * Tabelas varridas por `fn_cleanup_stale_logs(_days)` (corpo lido no banco).
 * `webhook_inbound_log` consta na lista do banco mas a função filtra por
 * `created_at` e a tabela só tem `received_at`: o banco pula a tabela em
 * silêncio (undefined_column). Por isso ela não entra na contagem prévia.
 */
export const TABELAS_STALE_LOGS = [
  'access_denied_logs',
  'geo_access_logs',
  'rate_limit_logs',
  'email_tracking_events',
  'login_attempts',
  'error_logs',
  'duplicate_block_logs',
  'mfa_verification_attempts',
  'page_analytics',
] as const;
export type TabelaStaleLog = (typeof TABELAS_STALE_LOGS)[number];

export function validarDias(
  valor: number,
  min: number,
  max: number
): { valido: true } | { valido: false; motivo: string } {
  if (!Number.isInteger(valor))
    return { valido: false, motivo: 'Informe um número inteiro de dias.' };
  if (valor < min) return { valido: false, motivo: `O mínimo permitido é ${min} dias.` };
  if (valor > max) return { valido: false, motivo: `O máximo permitido é ${max} dias.` };
  return { valido: true };
}

/** Data de corte ISO: registros mais antigos que `dias` entram na limpeza. */
export function dataCorte(dias: number, agora: Date = new Date()): string {
  return new Date(agora.getTime() - dias * MS_DIA).toISOString();
}

export const ROTULO_SEVERIDADE: Record<Severidade, string> = {
  ok: 'Normal',
  atencao: 'Atenção',
  critico: 'Crítico',
};
