import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useBitrix24 } from '@/hooks/useBitrix24';
import { BitrixSyncHistory } from '@/components/bitrix/BitrixSyncHistory';
import {
  ExternalLink,
  RefreshCw,
  Loader2,
  ArrowDownToLine,
  ArrowUpFromLine,
} from 'lucide-react';

/**
 * Sincronizacoes direcionais aceitas pela edge function `bitrix24-sync`
 * (supabase/functions/bitrix24-sync/index.ts:1141-1163). Estavam implementadas
 * no back e so existiam na pagina `/pages/Bitrix24.tsx`, que nenhuma rota
 * renderiza desde que `/bitrix24` virou redirecionamento para esta tela.
 */
const SINCRONIZACOES_DIRECIONAIS = [
  {
    acao: 'sync-companies-from-bitrix',
    rotulo: 'Importar empresas',
    Icone: ArrowDownToLine,
  },
  {
    acao: 'sync-companies-to-bitrix',
    rotulo: 'Exportar empresas',
    Icone: ArrowUpFromLine,
  },
  { acao: 'sync-deals-from-bitrix', rotulo: 'Importar negócios', Icone: ArrowDownToLine },
  { acao: 'sync-deals-to-bitrix', rotulo: 'Exportar negócios', Icone: ArrowUpFromLine },
] as const;

/** Correspondencia aplicada por `mapBitrixStageToCRM` na edge function. */
const MAPA_DE_ESTAGIOS = [
  { bitrix: 'NEW', crm: 'Lead' },
  { bitrix: 'PREPARATION', crm: 'Qualificado' },
  { bitrix: 'PREPAYMENT_INVOICE', crm: 'Proposta' },
  { bitrix: 'EXECUTING', crm: 'Negociação' },
  { bitrix: 'WON', crm: 'Fechado' },
  { bitrix: 'LOSE', crm: 'Perdido' },
] as const;

export function Bitrix24Tab() {
  const b = useBitrix24();
  return (
    <div className="space-y-4">
      <Card className="glass border-border/40">
        <CardHeader>
          <CardTitle className="text-section-title">Bitrix24</CardTitle>
          <CardDescription>Status da integração OAuth com o Bitrix24.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2" role="status" aria-live="polite">
            {b.isLoadingStatus ? (
              <Badge variant="outline" aria-label="Verificando status do Bitrix24">
                Verificando…
              </Badge>
            ) : b.isConnected ? (
              <>
                <Badge
                  className="bg-success/20 text-success border-success/30"
                  aria-label="Bitrix24: conectado"
                >
                  Conectado
                </Badge>
                <span className="text-sm text-muted-foreground">{b.domain}</span>
              </>
            ) : (
              <Badge variant="destructive" aria-label="Bitrix24: não conectado">
                Não conectado
              </Badge>
            )}
            {b.needsReauth && (
              <Badge
                variant="outline"
                className="text-warning"
                aria-label="Bitrix24: re-autenticação necessária"
              >
                Re-autenticação necessária
              </Badge>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="default"
              onClick={() => b.authorize()}
              disabled={b.isAuthorizing}
              className="gap-2"
              aria-label={
                b.isConnected ? 'Reconectar ao Bitrix24' : 'Conectar ao Bitrix24'
              }
            >
              {b.isAuthorizing ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              )}
              {b.isConnected ? 'Reconectar' : 'Conectar'}
            </Button>
            {b.isConnected && (
              <>
                {/*
                Era `sync('incremental')`. A edge function nao conhece essa
                acao e o `default` do switch cai em `sync-all`, entao o botao ja
                rodava a sincronizacao completa nos dois sentidos enquanto dizia
                so "Sincronizar". O rotulo agora diz o que acontece.
              */}
                <Button
                  variant="outline"
                  onClick={() => b.sync('sync-all')}
                  disabled={b.isSyncing}
                  className="gap-2"
                  aria-label="Sincronizar tudo com o Bitrix24, nos dois sentidos"
                >
                  {b.isSyncing ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  )}
                  Sincronizar tudo
                </Button>
                <Button
                  variant="outline"
                  onClick={() => b.refreshToken()}
                  disabled={b.isRefreshing}
                  aria-label="Atualizar token de acesso do Bitrix24"
                >
                  {b.isRefreshing ? '...' : 'Atualizar token'}
                </Button>
              </>
            )}
          </div>

          {b.isConnected && (
            <>
              <Separator />
              <div className="space-y-2">
                <p className="text-sm font-medium">Sincronização por sentido</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {SINCRONIZACOES_DIRECIONAIS.map(({ acao, rotulo, Icone }) => (
                    <Button
                      key={acao}
                      variant="outline"
                      size="sm"
                      className="gap-2 justify-start"
                      onClick={() => b.sync(acao)}
                      disabled={b.isSyncing}
                      aria-label={`${rotulo} entre o CRM e o Bitrix24`}
                    >
                      {b.isSyncing ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Icone className="h-4 w-4" aria-hidden="true" />
                      )}
                      {rotulo}
                    </Button>
                  ))}
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/*
        O histórico já era carregado pelo hook (`syncLogs`/`isLoadingLogs`) e a
        aba só mostrava a contagem; a tabela existia em
        `src/components/bitrix/BitrixSyncHistory.tsx` sem nenhum renderizador.
      */}
      <BitrixSyncHistory syncLogs={b.syncLogs} isLoading={b.isLoadingLogs} />

      <Card className="glass border-border/40">
        <CardHeader>
          <CardTitle className="text-section-title">Mapeamento de estágios</CardTitle>
          <CardDescription>
            Correspondência entre os estágios do Bitrix24 e os do pipeline.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
            {MAPA_DE_ESTAGIOS.map(estagio => (
              <div
                key={estagio.bitrix}
                className="rounded-lg border border-border/50 bg-muted/30 p-3 text-center"
              >
                <p className="text-xs text-muted-foreground mb-1">{estagio.bitrix}</p>
                <p className="font-medium text-sm">→ {estagio.crm}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
