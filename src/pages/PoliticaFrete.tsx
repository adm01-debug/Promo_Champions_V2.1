import { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  usePoliticas,
  useSalvarRegras,
  useNovaVersao,
  usePublicarVersao,
  useAvaliacoesRecentes,
  useSimularFrete,
  OPERADORES,
  type PoliticaCondicao,
  type PoliticaRegra,
} from '@/hooks/comercial/useComercialPoliticas';
import { Truck, Plus, Save, Rocket, Ban, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { FilaDeExcecoesDeFrete } from '@/components/comercial/FilaDeExcecoesDeFrete';
import { brCepField } from '@/lib/validators/brSchemas';

const SITUACAO_LABEL: Record<string, string> = {
  rascunho: 'Rascunho',
  publicada: 'Publicada',
  arquivada: 'Arquivada',
};

/**
 * Campos que o motor do banco realmente le em `comercial_condicao_casa`:
 * os fatos que `frete_politica_avaliar` monta (`20261230130000:273-285`).
 * Nome inventado aqui nao casa condicao nenhuma e a regra nunca vale.
 */
const CAMPOS_FRETE = [
  { valor: 'valor_venda', rotulo: 'Valor da venda (R$)' },
  { valor: 'frete_cotado', rotulo: 'Frete cotado (R$)' },
  { valor: 'margem_reais', rotulo: 'Margem do pedido (R$)' },
  { valor: 'uf', rotulo: 'UF do cliente' },
];

/**
 * CEP do simulador: o formato vem do campo zod compartilhado (`brCepField`, 8
 * dígitos com dígito repetido barrado), e aqui ele deixa de ser opcional porque
 * `frete_politica_simular` precisa do CEP para resolver a UF do cliente.
 */
const CEP_SIMULADOR = brCepField().refine(v => v.trim() !== '', 'Informe o CEP');

const QUEM_PAGA = [
  { valor: 'cliente', rotulo: 'Cliente paga o frete' },
  { valor: 'promo', rotulo: 'Promo assume o frete' },
  { valor: 'dividido', rotulo: 'Dividido' },
  { valor: 'a_combinar', rotulo: 'A combinar (sem regra publicada)' },
];

export default function PoliticaFrete() {
  const { data: politicas, isLoading } = usePoliticas('frete');
  const { data: avaliacoes } = useAvaliacoesRecentes('frete');
  const salvar = useSalvarRegras();
  const novaVersao = useNovaVersao();
  const publicar = usePublicarVersao();
  const simular = useSimularFrete();

  const [versaoId, setVersaoId] = useState<string | null>(null);
  const [regras, setRegras] = useState<PoliticaRegra[] | null>(null);
  const [cep, setCep] = useState('01001000');
  const [valorVenda, setValorVenda] = useState('3500');
  const [freteCotado, setFreteCotado] = useState('180');
  const [resultado, setResultado] = useState<Record<string, unknown> | null>(null);

  const versoes = useMemo(
    () =>
      (politicas ?? []).flatMap(p =>
        p.versoes.map(v => ({ ...v, politica_nome: p.nome }))
      ),
    [politicas]
  );
  const versao = versoes.find(v => v.id === versaoId) ?? versoes[0];
  const regrasAtuais = regras ?? versao?.regras ?? [];
  const editavel = versao?.situacao === 'rascunho';

  const selecionar = (id: string) => {
    setVersaoId(id);
    setRegras(null);
  };

  const atualizarRegra = (index: number, patch: Partial<PoliticaRegra>) => {
    setRegras(regrasAtuais.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  };

  const adicionarRegra = () => {
    setRegras([
      ...regrasAtuais,
      {
        ordem: regrasAtuais.length + 1,
        nome: `Regra ${regrasAtuais.length + 1}`,
        condicoes: [],
        saidas: { quem_paga: 'cliente', texto: '' },
      },
    ]);
  };

  const removerRegra = (index: number) => {
    setRegras(
      regrasAtuais.filter((_, i) => i !== index).map((r, i) => ({ ...r, ordem: i + 1 }))
    );
  };

  const atualizarCondicao = (
    regraIndex: number,
    condIndex: number,
    patch: Partial<PoliticaCondicao>
  ) => {
    const regra = regrasAtuais[regraIndex];
    if (!regra) return;
    atualizarRegra(regraIndex, {
      condicoes: regra.condicoes.map((c, i) =>
        i === condIndex ? { ...c, ...patch } : c
      ),
    });
  };

  const adicionarCondicao = (regraIndex: number) => {
    const regra = regrasAtuais[regraIndex];
    if (!regra) return;
    atualizarRegra(regraIndex, {
      condicoes: [
        ...regra.condicoes,
        { campo: 'valor_venda', op: 'maior_igual', valor: '' },
      ],
    });
  };

  const removerCondicao = (regraIndex: number, condIndex: number) => {
    const regra = regrasAtuais[regraIndex];
    if (!regra) return;
    atualizarRegra(regraIndex, {
      condicoes: regra.condicoes.filter((_, i) => i !== condIndex),
    });
  };

  const atualizarSaida = (regraIndex: number, chave: string, valor: string) => {
    const regra = regrasAtuais[regraIndex];
    if (!regra) return;
    atualizarRegra(regraIndex, {
      saidas: { ...regra.saidas, [chave]: valor },
    });
  };

  const cepVerificado = CEP_SIMULADOR.safeParse(cep);
  const cepErro = cepVerificado.success
    ? null
    : (cepVerificado.error.issues[0]?.message ?? null);

  const rodarSimulacao = async () => {
    if (cepErro) return;
    const r = await simular.mutateAsync({
      cep,
      valor_venda: Number(valorVenda),
      frete_cotado: Number(freteCotado),
    });
    setResultado(r);
    toast.success('Simulação concluída (nada foi gravado)');
  };

  return (
    <div className="space-y-6 p-6">
      <header className="flex items-center gap-3">
        <Truck className="h-6 w-6 text-primary" />
        <div>
          <h1 className="text-2xl font-semibold">Política de frete</h1>
          <p className="text-sm text-muted-foreground">
            Quanto o cliente paga e quanto a Promo assume. Publicar cria uma versão que
            não muda mais.
          </p>
        </div>
      </header>

      {isLoading && (
        <p className="text-sm text-muted-foreground">Carregando políticas…</p>
      )}

      {!isLoading && versoes.length === 0 && (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Nenhuma política de frete cadastrada.
          </CardContent>
        </Card>
      )}

      {versoes.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-[320px,1fr]">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Versões</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {versoes.map(v => (
                <button
                  key={v.id}
                  onClick={() => selecionar(v.id)}
                  className={`w-full rounded-md border p-3 text-left text-sm transition-colors ${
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
                    {v.publicada_em
                      ? `Publicada em ${new Date(v.publicada_em).toLocaleDateString('pt-BR')}`
                      : 'Ainda não publicada'}
                  </p>
                </button>
              ))}
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base">
                  Regras {editavel ? '(rascunho editável)' : '(somente leitura)'}
                </CardTitle>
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
                    disabled={!editavel}
                    onClick={adicionarRegra}
                  >
                    <Plus className="mr-1 h-4 w-4" /> Nova regra
                  </Button>
                  <Button
                    size="sm"
                    disabled={!versao || !editavel || salvar.isPending}
                    onClick={() =>
                      versao &&
                      salvar.mutate({ versaoId: versao.id, regras: regrasAtuais })
                    }
                  >
                    <Save className="mr-1 h-4 w-4" /> Salvar rascunho
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={
                      !versao || versao.situacao !== 'rascunho' || publicar.isPending
                    }
                    onClick={() => versao && publicar.mutate(versao.id)}
                  >
                    <Rocket className="mr-1 h-4 w-4" /> Publicar
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {regrasAtuais.map((regra, i) => (
                  <div key={`regra-${i}`} className="rounded-md border p-3">
                    <div className="flex items-center gap-2">
                      <Input
                        value={regra.nome}
                        disabled={!editavel}
                        onChange={e => atualizarRegra(i, { nome: e.target.value })}
                        className="h-8"
                      />
                      <Badge variant="outline">#{regra.ordem}</Badge>
                      {regra.condicoes.length === 0 && (
                        <Badge variant="secondary">Padrão</Badge>
                      )}
                      {editavel && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="ml-auto"
                          onClick={() => removerRegra(i)}
                        >
                          <Ban className="mr-1 h-4 w-4" /> Remover
                        </Button>
                      )}
                    </div>

                    {regra.condicoes.length === 0 ? (
                      <p className="mt-2 text-xs text-muted-foreground">
                        Regra padrão — vale quando nenhuma outra casa.
                      </p>
                    ) : (
                      <div className="mt-2 space-y-2">
                        {regra.condicoes.map((cond, ci) => (
                          <div
                            key={`cond-${i}-${ci}`}
                            className="flex items-center gap-2"
                          >
                            <Select
                              value={cond.campo}
                              disabled={!editavel}
                              onValueChange={v => atualizarCondicao(i, ci, { campo: v })}
                            >
                              <SelectTrigger className="h-8 w-[190px]">
                                <SelectValue placeholder="Campo" />
                              </SelectTrigger>
                              <SelectContent>
                                {CAMPOS_FRETE.map(c => (
                                  <SelectItem key={c.valor} value={c.valor}>
                                    {c.rotulo}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Select
                              value={cond.op}
                              disabled={!editavel}
                              onValueChange={v => atualizarCondicao(i, ci, { op: v })}
                            >
                              <SelectTrigger className="h-8 w-[160px]">
                                <SelectValue placeholder="Operador" />
                              </SelectTrigger>
                              <SelectContent>
                                {OPERADORES.map(o => (
                                  <SelectItem key={o.valor} value={o.valor}>
                                    {o.rotulo}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            {cond.op === 'entre' ? (
                              <>
                                <Input
                                  value={cond.de ?? ''}
                                  disabled={!editavel}
                                  onChange={e =>
                                    atualizarCondicao(i, ci, { de: e.target.value })
                                  }
                                  className="h-8 w-24"
                                  aria-label="De"
                                />
                                <Input
                                  value={cond.ate ?? ''}
                                  disabled={!editavel}
                                  onChange={e =>
                                    atualizarCondicao(i, ci, { ate: e.target.value })
                                  }
                                  className="h-8 w-24"
                                  aria-label="Até"
                                />
                              </>
                            ) : (
                              <Input
                                value={cond.valor ?? ''}
                                disabled={!editavel}
                                onChange={e =>
                                  atualizarCondicao(i, ci, { valor: e.target.value })
                                }
                                className="h-8 w-32"
                                aria-label="Valor"
                              />
                            )}
                            {editavel && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => removerCondicao(i, ci)}
                                aria-label="Remover condição"
                              >
                                <Ban className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {editavel && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => adicionarCondicao(i)}
                        >
                          <Plus className="mr-1 h-4 w-4" /> Condição
                        </Button>
                      )}
                      <Select
                        value={String(regra.saidas.quem_paga ?? 'cliente')}
                        disabled={!editavel}
                        onValueChange={v => atualizarSaida(i, 'quem_paga', v)}
                      >
                        <SelectTrigger className="h-8 w-[210px]">
                          <SelectValue placeholder="Quem paga" />
                        </SelectTrigger>
                        <SelectContent>
                          {QUEM_PAGA.map(q => (
                            <SelectItem key={q.valor} value={q.valor}>
                              {q.rotulo}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Input
                        value={
                          regra.saidas.teto_reais != null
                            ? String(regra.saidas.teto_reais)
                            : ''
                        }
                        disabled={!editavel}
                        onChange={e => atualizarSaida(i, 'teto_reais', e.target.value)}
                        placeholder="Teto R$"
                        className="h-8 w-28"
                        aria-label="Teto em reais"
                      />
                      <Input
                        value={String(regra.saidas.texto ?? '')}
                        disabled={!editavel}
                        onChange={e => atualizarSaida(i, 'texto', e.target.value)}
                        placeholder="Frase que o vendedor vê"
                        className="h-8 flex-1"
                        aria-label="Frase da regra"
                      />
                    </div>
                  </div>
                ))}
                {regrasAtuais.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    Esta versão não tem regras.
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Simulador</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <Label htmlFor="cep">CEP</Label>
                    <Input
                      id="cep"
                      value={cep}
                      onChange={e => setCep(e.target.value)}
                      aria-invalid={cepErro ? true : undefined}
                      aria-describedby={cepErro ? 'cep-erro' : undefined}
                    />
                    {cepErro && (
                      <p id="cep-erro" className="mt-1 text-xs text-destructive">
                        {cepErro}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="valor">Valor da venda (sem frete)</Label>
                    <Input
                      id="valor"
                      type="number"
                      value={valorVenda}
                      onChange={e => setValorVenda(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="frete">Frete cotado</Label>
                    <Input
                      id="frete"
                      type="number"
                      value={freteCotado}
                      onChange={e => setFreteCotado(e.target.value)}
                    />
                  </div>
                </div>
                <Button
                  onClick={rodarSimulacao}
                  disabled={simular.isPending || Boolean(cepErro)}
                >
                  Simular
                </Button>
                {resultado && (
                  <div className="rounded-md bg-muted/50 p-3 text-sm">
                    <p>
                      Situação: <strong>{String(resultado.situacao)}</strong>
                    </p>
                    <p>
                      Cliente paga:{' '}
                      {resultado.cobrado != null ? `R$ ${resultado.cobrado}` : '—'}
                    </p>
                    <p>
                      Promo assume:{' '}
                      {resultado.assumido != null ? `R$ ${resultado.assumido}` : '—'}
                    </p>
                    {resultado.texto ? (
                      <p className="mt-1 italic">“{String(resultado.texto)}”</p>
                    ) : null}
                    {resultado.alerta ? (
                      <p className="mt-1 text-destructive">
                        Alerta: {String(resultado.alerta)}
                      </p>
                    ) : null}
                  </div>
                )}
              </CardContent>
            </Card>

            <FilaDeExcecoesDeFrete />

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
                      {String(a.resultado?.situacao ?? '—')} · regra #
                      {a.regra_indice ?? '—'}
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
      )}
    </div>
  );
}
