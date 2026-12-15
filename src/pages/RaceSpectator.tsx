import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Flag, Eye } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { uniqueChannelTopic } from '@/lib/supabase/realtime';
import { fmtCompact } from '@/components/race/raceFormatters';
import { decidirEstadoEspectador, type EstadoEspectador } from '@/lib/raceSpectator';

interface SpectatorRow {
  car_id: string;
  salesperson_id: string;
  salesperson_name: string;
  avatar_url: string | null;
  car_number: number;
  primary_color: string;
  total_sales: number;
  progress: number;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Modo Espectador público — sem dados sensíveis. Ideal para TVs do escritório.
 *
 * Etapa 114: a view é `security_invoker`, então para quem não tem sessão ela
 * devolve 0 linhas sem erro. A tela tratava isso como "nenhum piloto na pista",
 * o que é mentira quando existe corrida em andamento. Agora o estado vazio só
 * é afirmado quando há sessão; sem sessão a tela explica e oferece o login.
 */
export default function RaceSpectator() {
  const { seasonId } = useParams<{ seasonId: string }>();
  const [rows, setRows] = useState<SpectatorRow[]>([]);
  const [state, setState] = useState<EstadoEspectador | 'invalid'>('carregando');

  useEffect(() => {
    if (!seasonId) return;
    if (!UUID_RE.test(seasonId)) {
      setState('invalid');
      return;
    }
    let cancelled = false;
    async function load() {
      const { data, error } = await supabase
        .from('race_spectator_view')
        .select(
          'car_id, salesperson_id, salesperson_name, avatar_url, car_number, primary_color, total_sales, progress'
        )
        .eq('season_id', seasonId as string);
      if (cancelled) return;
      if (error) {
        setState('erro');
        return;
      }
      const sorted = (data ?? []).sort((a, b) => Number(b.progress) - Number(a.progress));
      setRows(sorted as SpectatorRow[]);
      const { data: session } = await supabase.auth.getSession();
      if (cancelled) return;
      // Etapa 114 / A-81: sem sessao a view devolve 0 linhas SEM erro. So a funcao
      // separa "pista vazia" de "sem acesso" — a tela decidia isso inline e
      // precisava de `setRows` + `state` combinados para nao mentir.
      setState(
        decidirEstadoEspectador({
          carregando: false,
          erro: null,
          totalLinhas: sorted.length,
          autenticado: Boolean(session?.session),
        })
      );
    }
    load();
    const channel = supabase
      .channel(uniqueChannelTopic(`spectator-${seasonId}`))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sales' }, load)
      .subscribe();
    const interval = window.setInterval(load, 30_000);
    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
      window.clearInterval(interval);
    };
  }, [seasonId]);

  return (
    <div className="min-h-screen bg-background p-6">
      <Helmet>
        <title>Race Arena — Modo Espectador</title>
        <meta
          name="description"
          content="Acompanhe a corrida em tempo real no modo público (somente exibição)."
        />
        <meta name="robots" content="noindex" />
      </Helmet>

      <header className="flex items-center justify-between mb-6">
        <h1 className="text-page-title flex items-center gap-3">
          <Flag className="w-8 h-8 text-primary" /> Race Arena · Ao Vivo
        </h1>
        <Badge variant="default" className="animate-pulse">
          <Eye className="w-3 h-3 mr-1" /> ESPECTADOR
        </Badge>
      </header>

      {state === 'invalid' ? (
        <p className="text-muted-foreground text-center py-12">
          Endereço inválido. Abra o modo espectador pelo botão da temporada, na tela{' '}
          <i>Gerenciar temporadas</i>.
        </p>
      ) : state === 'erro' ? (
        <p className="text-muted-foreground text-center py-12">
          Não foi possível carregar a pista agora. A tela tenta de novo a cada 30
          segundos.
        </p>
      ) : state === 'carregando' ? (
        <p className="text-muted-foreground text-center py-12">Carregando pista…</p>
      ) : rows.length === 0 ? (
        state === 'sem-acesso' ? (
          <div className="text-center py-12 space-y-3">
            <p className="text-muted-foreground">
              A pista não é exibida sem sessão iniciada.
            </p>
            <Link
              to="/auth"
              className="text-sm font-semibold text-primary hover:underline"
            >
              Entrar para acompanhar ao vivo
            </Link>
          </div>
        ) : (
          <p className="text-muted-foreground text-center py-12">
            Nenhum piloto na pista.
          </p>
        )
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {rows.map((r, i) => (
            <Card key={r.car_id} className="overflow-hidden">
              <CardContent className="p-4 flex items-center gap-3">
                <div
                  className="w-12 h-12 rounded-lg flex items-center justify-center font-display font-black text-lg shrink-0 shadow"
                  style={{ background: r.primary_color, color: '#fff' }}
                >
                  #{r.car_number}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
                    P{i + 1}
                  </p>
                  <p className="text-sm font-bold truncate">{r.salesperson_name}</p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {fmtCompact(Number(r.total_sales))} pts
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
