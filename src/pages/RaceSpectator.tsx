import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Flag, Eye, AlertTriangle, LogIn } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { uniqueChannelTopic } from '@/lib/supabase/realtime';
import { fmtCompact } from '@/components/race/raceFormatters';
import { decidirEstadoEspectador } from '@/lib/raceSpectator';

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

/** Modo Espectador público — sem dados sensíveis. Ideal para TVs do escritório. */
export default function RaceSpectator() {
  const { seasonId } = useParams<{ seasonId: string }>();
  const [rows, setRows] = useState<SpectatorRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [autenticado, setAutenticado] = useState(false);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    if (!seasonId) return;
    let cancelled = false;
    async function load() {
      const [consulta, sessao] = await Promise.all([
        supabase
          .from('race_spectator_view')
          .select(
            'car_id, salesperson_id, salesperson_name, avatar_url, car_number, primary_color, total_sales, progress'
          )
          .eq('season_id', seasonId as string),
        supabase.auth.getSession(),
      ]);
      if (cancelled) return;
      const sorted = (consulta.data ?? []).sort(
        (a, b) => Number(b.progress) - Number(a.progress)
      );
      setRows(sorted as SpectatorRow[]);
      setErro(consulta.error ? consulta.error.message : null);
      setAutenticado(!!sessao.data.session);
      setLoading(false);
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
  }, [seasonId, tentativa]);

  const estado = decidirEstadoEspectador({
    carregando: loading,
    erro,
    totalLinhas: rows.length,
    autenticado,
  });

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

      {estado === 'carregando' ? (
        <p className="text-muted-foreground text-center py-12">Carregando pista…</p>
      ) : estado === 'erro' ? (
        <Card className="max-w-md mx-auto border-destructive/40">
          <CardContent className="p-6 text-center space-y-3">
            <AlertTriangle className="w-8 h-8 mx-auto text-destructive" />
            <p className="text-sm font-bold">Não foi possível carregar a pista</p>
            <p className="text-xs text-muted-foreground break-words">{erro}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setTentativa(t => t + 1);
              }}
              className="text-xs font-bold uppercase tracking-widest text-primary hover:underline"
            >
              Tentar novamente
            </button>
          </CardContent>
        </Card>
      ) : estado === 'sem-acesso' ? (
        <Card className="max-w-md mx-auto">
          <CardContent className="p-6 text-center space-y-3">
            <LogIn className="w-8 h-8 mx-auto text-primary" />
            <p className="text-sm font-bold">O modo espectador precisa de login</p>
            <p className="text-xs text-muted-foreground">
              Sem sessão a pista não libera os pilotos. Entre na plataforma para
              acompanhar a corrida.
            </p>
            <Link
              to="/auth"
              className="inline-block text-xs font-bold uppercase tracking-widest text-primary hover:underline"
            >
              Entrar
            </Link>
          </CardContent>
        </Card>
      ) : rows.length === 0 ? (
        <p className="text-muted-foreground text-center py-12">Nenhum piloto na pista.</p>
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
