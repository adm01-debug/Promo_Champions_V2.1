import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Globe, ShieldCheck, Settings2 } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

/**
 * Regioes efetivamente bloqueadas, lidas de public.geo_blocked_regions.
 *
 * Substitui o GeoBlockingMap, que desenhava um "mapa" de quatro retangulos
 * (BR, US, CN, RU) com o comentario "Mock paths, in reality would be full
 * world SVG" e tres circulos decorativos com `cursor-pointer` e hover de
 * clique que nao faziam nada. Na pratica:
 *   - so dava para bloquear 4 paises, dos 20+ que o
 *     GeoBlockingManager (src/components/security/GeoBlockingManager.tsx:41)
 *     ja oferece em /configuracoes;
 *   - pais bloqueado que nao fosse um dos 4 ficava INVISIVEL no painel, e
 *     portanto impossivel de desbloquear por ali;
 *   - os <path> tinham onClick sem papel nem foco: nao davam para operar
 *     por teclado.
 *
 * Aqui o painel de seguranca mostra o estado real e manda gerenciar no lugar
 * onde a gestao completa ja existe, em vez de duplicar a tela.
 */
export function BlockedRegionsPanel() {
  const navigate = useNavigate();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['geo-blocked-regions', 'painel-seguranca'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('geo_blocked_regions')
        .select('country_code, country_name, reason, blocked_at')
        .eq('is_active', true)
        .order('country_name', { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-2" aria-busy="true">
        <Skeleton className="h-10 w-full rounded-lg" />
        <Skeleton className="h-10 w-full rounded-lg" />
      </div>
    );
  }

  if (isError) {
    return (
      <p role="alert" className="text-xs text-destructive">
        Não foi possível ler as regiões bloqueadas.
      </p>
    );
  }

  const regioes = data ?? [];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-1.5">
          <Globe className="h-3.5 w-3.5" />
          Regiões bloqueadas
        </span>
        <Badge
          variant="outline"
          className={
            regioes.length === 0
              ? 'border-success/30 bg-success/10 text-success text-[10px] font-black'
              : 'border-destructive/30 bg-destructive/10 text-destructive text-[10px] font-black'
          }
        >
          {regioes.length}
        </Badge>
      </div>

      {regioes.length === 0 ? (
        <div className="flex items-start gap-2 p-3 rounded-lg bg-white/5 border border-white/5">
          <ShieldCheck className="h-4 w-4 text-success mt-0.5 shrink-0" />
          <p className="text-xs text-muted-foreground leading-relaxed">
            Nenhum país bloqueado. O acesso é liberado de qualquer região.
          </p>
        </div>
      ) : (
        <ScrollArea className="max-h-48">
          <ul className="space-y-2 pr-3">
            {regioes.map(r => (
              <li
                key={r.country_code}
                className="p-3 rounded-lg bg-destructive/5 border border-destructive/20"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">
                    {r.country_name}
                    <span className="ml-1.5 font-mono text-[10px] text-muted-foreground">
                      {r.country_code}
                    </span>
                  </span>
                  {r.blocked_at && (
                    <span className="text-[10px] font-mono tabular-nums text-muted-foreground shrink-0">
                      {format(new Date(r.blocked_at), 'dd/MM/yy', { locale: ptBR })}
                    </span>
                  )}
                </div>
                {r.reason && (
                  <p className="text-[10px] text-muted-foreground mt-1 leading-relaxed">
                    {r.reason}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </ScrollArea>
      )}

      <Button
        variant="outline"
        size="sm"
        onClick={() => navigate('/configuracoes')}
        className="w-full text-[10px] font-black uppercase tracking-widest"
      >
        <Settings2 className="h-3.5 w-3.5 mr-1.5" />
        Gerenciar bloqueio geográfico
      </Button>
    </div>
  );
}
