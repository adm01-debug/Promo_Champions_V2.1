import { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  usePoliticas,
  useSalvarRegras,
  useNovaVersao,
  usePublicarVersao,
  useAvaliacoesRecentes,
  useSimularPrazo,
  usePainelPontualidade,
  usePeriodosPico,
  useSalvarPeriodoPico,
  useExcecoes,
  useDecidirExcecao,
} from '@/hooks/comercial/useComercialPoliticas';
import { CalendarClock, Copy, Save, Rocket, Check, X } from 'lucide-react';
import { toast } from 'sonner';

const SITUACAO_LABEL: Record<string, string> = {
  rascunho: 'Rascunho',
  publicada: 'Publicada',
  arquivada: 'Arquivada',
};

const VIABILIDADE_LABEL: Record<string, string> = {
  viavel: 'Viável',
  apertado: 'Apertado',
  inviavel: 'Inviável',
  sem_data: 'Sem data de evento',
};

export default function PoliticaPrazo() {
  const { data: politicas, isLoading } = usePoliticas('prazo');
  const { data: avaliacoes } = useAvaliacoesRecentes('prazo');
  const novaVersao = useNovaVersao();
  const publicar = usePublicarVersao();
  const salvar = useSalvarRegras();
  const simular = useSimularPrazo();
  const { data: painel } = usePainelPontualidade(180);
  const { data: picos } = usePeriodosPico();
  const { data: excecoes } = useExcecoes('prazo');
  const salvarPico = useSalvarPeriodoPico();
  const decidir = useDecidirExcecao();
  const [novoPico, setNovoPico] = useState({
    nome: '',
    inicio: '',
    fim: '',
    folga_dias: '0',
  });

  const [versaoId, setVersaoId] = useState<string | null>(null);
  const [dataEvento, setDataEvento] = useState('');
  const [etapas, setEtapas] = useState<{ nome: string; dias: string }[]>([
    { nome: 'Formalização', dias: '1' },
    { nome: 'Arte', dias: '3' },
    { nome: 'Fornecedor', dias: '5' },
    { nome: 'Gravação', dias: '4' },
    { nome: 'Transporte', dias: '3' },
  ]);
  const [resultado, setResultado] = useState<Record<string, unknown> | null>(null);

  const versoes = useMemo(
    () =>
      (politicas ?? []).flatMap(p =>
        p.versoes.map(v => ({ ...v, politica_nome: p.nome }))
      ),
    [politicas]
  );
  const versao = versoes.find(v => v.id === versaoId) ?? versoes[0];

  const rodar = async () => {
    const r = await simular.mutateAsync({
      data_evento: dataEvento || null,
      etapas: etapas.map(e => ({ nome: e.nome, dias: Number(e.dias) || 0 })),
      faltando_dado: etapas.some(e => !e.dias.trim()),
    });
    setResultado(r);
    toast.success('Simulação concluída (nada foi gravado)');
  };

  return (
    <div className="space-y-6 p-6">
      <header className="flex items-center gap-3">
        <CalendarClock className="h-6 w-6 text-primary" />
        <div>
          <h1 className="text-2xl font-semibold">Política de prazo de entrega</h1>
          <p className="text-sm text-muted-foreground">
            O prazo é a soma das etapas em dias úteis mais a folga da política — nunca um
            número fixo.
          </p>
        </div>
      </header>

      {isLoading && <p className="text-sm text-muted-foreground">Carregando…</p>}

      {!isLoading && versoes.length === 0 && (
        <Card>
          <CardContent className="space-y-2 py-8 text-center text-sm text-muted-foreground">
            <p>Nenhuma política de prazo publicada ainda.</p>
            <p>
              Enquanto isso o simulador mostra a soma das etapas reais, marcada “prazo a
              confirmar”.
            </p>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-[320px,1fr]">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Versões</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {versoes.map(v => (
              <button
                key={v.id}
                onClick={() => setVersaoId(v.id)}
                className={`w-full rounded-md border p-3 text-left text-sm ${
                  v.id === versao?.id ? 'border-primary bg-primary/5' : 'border-border'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium">
                    {v.politica_nome} · v{v.numero}
                  </span>
                  <Badge variant={v.situacao === 'publicada' ? 'default' : 'secondary'}>
                    {SITUACAO_LABEL[v.situacao] ?? v.situacao}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {v.regras.length} regra(s)
                  {v.publicada_em
                    ? ` · publicada ${new Date(v.publicada_em).toLocaleDateString('pt-BR')}`
                    : ' · ainda não publicada'}
                </p>
              </button>
            ))}
            {versoes.length === 0 && (
              <p className="text-xs text-muted-foreground">
                O rascunho é criado pelo coordenador no primeiro envio de regras.
              </p>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Regras</CardTitle>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!versao || novaVersao.isPending}
                  onClick={() => versao && novaVersao.mutate(versao.politica_id)}
                >
                  <Copy className="mr-1 h-4 w-4" /> Nova versão
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!versao || versao.situacao !== 'rascunho' || salvar.isPending}
                  onClick={() =>
                    versao &&
                    salvar.mutate({ versaoId: versao.id, regras: versao.regras })
                  }
                >
                  <Save className="mr-1 h-4 w-4" /> Revalidar rascunho
                </Button>
                <Button
                  size="sm"
                  disabled={
                    !versao || versao.situacao !== 'rascunho' || publicar.isPending
                  }
                  onClick={() => versao && publicar.mutate(versao.id)}
                >
                  <Rocket className="mr-1 h-4 w-4" /> Publicar
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {(versao?.regras ?? []).map((r, i) => (
                <div
                  key={`${r.ordem}-${i}`}
                  className="flex items-center justify-between border-b py-1"
                >
                  <span>
                    #{r.ordem} {r.nome}
                    {r.condicoes.length === 0 && (
                      <Badge variant="secondary" className="ml-2">
                        Padrão
                      </Badge>
                    )}
                  </span>
                  <span className="text-muted-foreground">
                    folga {String(r.saidas.folga_dias ?? 0)}d
                    {r.saidas.prazo_minimo_dias
                      ? ` · mínimo ${String(r.saidas.prazo_minimo_dias)}d`
                      : ''}
                  </span>
                </div>
              ))}
              {(versao?.regras ?? []).length === 0 && (
                <p className="text-muted-foreground">
                  Sem regras cadastradas nesta versão.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Simulador de prazo</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label htmlFor="evento">Data do evento do cliente (opcional)</Label>
                <Input
                  id="evento"
                  type="date"
                  value={dataEvento}
                  onChange={e => setDataEvento(e.target.value)}
                />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {etapas.map((etapa, i) => (
                  <div key={etapa.nome} className="flex items-center gap-2">
                    <Label className="w-32 shrink-0 text-xs">{etapa.nome}</Label>
                    <Input
                      type="number"
                      min={0}
                      value={etapa.dias}
                      onChange={e =>
                        setEtapas(prev =>
                          prev.map((x, j) =>
                            j === i ? { ...x, dias: e.target.value } : x
                          )
                        )
                      }
                      className="h-8"
                    />
                    <span className="text-xs text-muted-foreground">dias úteis</span>
                  </div>
                ))}
              </div>
              <Button onClick={rodar} disabled={simular.isPending}>
                Calcular prazo
              </Button>
              {resultado && (
                <div className="space-y-1 rounded-md bg-muted/50 p-3 text-sm">
                  <p>
                    Total:{' '}
                    <strong>
                      {String(resultado.total_dias ?? resultado.dias_uteis)}
                    </strong>{' '}
                    dias úteis · folga {String(resultado.folga ?? 0)}
                  </p>
                  {resultado.data_limite ? (
                    <p>Data-limite: {String(resultado.data_limite)}</p>
                  ) : null}
                  {resultado.viabilidade ? (
                    <p>
                      Viabilidade:{' '}
                      <strong>
                        {VIABILIDADE_LABEL[String(resultado.viabilidade)] ??
                          String(resultado.viabilidade)}
                      </strong>
                    </p>
                  ) : null}
                  <p className="italic">“{String(resultado.texto ?? '')}”</p>
                  {resultado.exige_aprovacao ? (
                    <p className="text-destructive">
                      Exige autorização do Coordenador Comercial.
                    </p>
                  ) : null}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Painel de pontualidade (180 dias)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {painel ? (
                <>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <div className="rounded-md bg-muted/50 p-2">
                      <p className="text-xs text-muted-foreground">No prazo</p>
                      <p className="text-lg font-semibold">
                        {painel.pct_no_prazo === null ? '—' : `${painel.pct_no_prazo}%`}
                      </p>
                    </div>
                    <div className="rounded-md bg-muted/50 p-2">
                      <p className="text-xs text-muted-foreground">Atrasados</p>
                      <p className="text-lg font-semibold">{painel.atrasados}</p>
                    </div>
                    <div className="rounded-md bg-muted/50 p-2">
                      <p className="text-xs text-muted-foreground">Atraso médio</p>
                      <p className="text-lg font-semibold">
                        {painel.atraso_medio_uteis === null
                          ? '—'
                          : `${painel.atraso_medio_uteis} d.ú.`}
                      </p>
                    </div>
                    <div className="rounded-md bg-muted/50 p-2">
                      <p className="text-xs text-muted-foreground">A confirmar</p>
                      <p className="text-lg font-semibold">{painel.a_confirmar}</p>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground">
                      Fornecedores (prometido × entregue)
                    </p>
                    {painel.fornecedores.length === 0 && (
                      <p className="text-muted-foreground">
                        Nenhum pedido de fornecedor com entrega registrada.
                      </p>
                    )}
                    {painel.fornecedores.map(f => (
                      <div
                        key={f.fornecedor}
                        className="flex items-center justify-between border-b py-1"
                      >
                        <span>{f.fornecedor}</span>
                        <span className="text-muted-foreground">
                          {f.no_prazo}/{f.pedidos} · atraso{' '}
                          {f.atraso_medio === null ? '—' : `${f.atraso_medio}d`}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-muted-foreground">Calculando…</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Períodos de pico</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {(picos ?? []).map(p => (
                <div
                  key={p.id}
                  className="flex items-center justify-between border-b py-1"
                >
                  <span>
                    {p.nome} · {new Date(p.inicio).toLocaleDateString('pt-BR')} a{' '}
                    {new Date(p.fim).toLocaleDateString('pt-BR')}
                  </span>
                  <Badge variant={p.ativo ? 'default' : 'secondary'}>
                    {p.ativo ? `+${p.folga_dias} d.ú.` : 'inativo'}
                  </Badge>
                </div>
              ))}
              <div className="grid gap-2 pt-2 sm:grid-cols-4">
                <Input
                  placeholder="Nome (ex.: Natal)"
                  value={novoPico.nome}
                  onChange={e => setNovoPico(v => ({ ...v, nome: e.target.value }))}
                />
                <Input
                  type="date"
                  value={novoPico.inicio}
                  onChange={e => setNovoPico(v => ({ ...v, inicio: e.target.value }))}
                />
                <Input
                  type="date"
                  value={novoPico.fim}
                  onChange={e => setNovoPico(v => ({ ...v, fim: e.target.value }))}
                />
                <div className="flex gap-2">
                  <Input
                    type="number"
                    min={0}
                    placeholder="Folga"
                    value={novoPico.folga_dias}
                    onChange={e =>
                      setNovoPico(v => ({ ...v, folga_dias: e.target.value }))
                    }
                  />
                  <Button
                    size="sm"
                    disabled={
                      !novoPico.nome ||
                      !novoPico.inicio ||
                      !novoPico.fim ||
                      salvarPico.isPending
                    }
                    onClick={() =>
                      salvarPico.mutate({
                        nome: novoPico.nome,
                        inicio: novoPico.inicio,
                        fim: novoPico.fim,
                        folga_dias: Number(novoPico.folga_dias) || 0,
                        ativo: true,
                      })
                    }
                  >
                    Adicionar
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Fila de exceções de prazo</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {(excecoes ?? []).length === 0 && (
                <p className="text-muted-foreground">Nenhuma exceção pedida.</p>
              )}
              {(excecoes ?? []).map(x => (
                <div
                  key={x.id}
                  className="flex items-start justify-between gap-2 border-b py-2"
                >
                  <div>
                    <p>{x.motivo}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(x.created_at).toLocaleString('pt-BR')} ·{' '}
                      {x.decisao ?? 'pendente'}
                    </p>
                  </div>
                  {(x.decisao ?? 'pendente') === 'pendente' && (
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => decidir.mutate({ id: x.id, decisao: 'aprovada' })}
                      >
                        <Check className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => decidir.mutate({ id: x.id, decisao: 'recusada' })}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Últimas avaliações</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              {(avaliacoes ?? []).map(a => (
                <div
                  key={a.id}
                  className="flex items-center justify-between border-b py-1"
                >
                  <span>{new Date(a.created_at).toLocaleString('pt-BR')}</span>
                  <span className="text-muted-foreground">
                    {String(a.resultado?.total_dias ?? '—')} dias ·{' '}
                    {String(a.resultado?.viabilidade ?? a.resultado?.situacao ?? '—')}
                  </span>
                </div>
              ))}
              {(avaliacoes ?? []).length === 0 && (
                <p className="text-muted-foreground">Nenhuma avaliação registrada.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
