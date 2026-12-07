export const ACAO_DO_WEBHOOK_DE_ORCAMENTOS = 'receive-quote-sync';

export interface BloqueioRow {
  id: string;
  identifier: string;
  request_count: number | null;
  created_at: string | null;
}

export interface BloqueioPorIp {
  ip: string;
  bloqueios: number;
  ultimoEm: string | null;
  limite: number | null;
}

/** Agrupa os registros por IP; o mais barulhento (e depois o mais recente) vem primeiro. */
export function agruparPorIp(linhas: BloqueioRow[]): BloqueioPorIp[] {
  const mapa = new Map<string, BloqueioPorIp>();
  for (const l of linhas) {
    const atual = mapa.get(l.identifier);
    if (!atual) {
      mapa.set(l.identifier, {
        ip: l.identifier,
        bloqueios: 1,
        ultimoEm: l.created_at,
        limite: l.request_count,
      });
      continue;
    }
    atual.bloqueios += 1;
    if ((l.created_at ?? '') > (atual.ultimoEm ?? '')) {
      atual.ultimoEm = l.created_at;
      atual.limite = l.request_count;
    }
  }
  return [...mapa.values()].sort(
    (a, b) =>
      b.bloqueios - a.bloqueios || (b.ultimoEm ?? '').localeCompare(a.ultimoEm ?? '')
  );
}

/** `unknown` é o que o limitador grava quando o IP não veio nos cabeçalhos. */
export function rotuloDoIp(ip: string): string {
  return ip === 'unknown' ? 'IP não identificado' : ip;
}
