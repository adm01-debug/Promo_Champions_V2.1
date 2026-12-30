import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  TIPOS_DE_PEDIDO,
  useGravarPedidoSetores,
  type Entrega,
  type PedidoSetores,
  type PessoaDoKit,
} from '@/hooks/orders/usePedidoSetores';
import { NomesETamanhosDoItem } from './NomesETamanhosDoItem';
import { isValidCEP, isValidCNPJ } from '@/lib/validators/brDocuments';

const SELECT =
  'h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

const CAMPOS_DO_ENDERECO = [
  ['cep', 'CEP'],
  ['logradouro', 'Rua ou avenida'],
  ['numero', 'Número (ou S/N)'],
  ['complemento', 'Complemento'],
  ['bairro', 'Bairro'],
  ['cidade', 'Cidade'],
  ['uf', 'UF'],
] as const;

const texto = (v: unknown) => (typeof v === 'string' ? v : '');

interface Props {
  pedidoId: string;
  dados: PedidoSetores;
  aoTerminar: () => void;
}

export function DadosDosSetoresForm({ pedidoId, dados, aoTerminar }: Props) {
  const gravar = useGravarPedidoSetores(pedidoId);
  const [form, setForm] = useState({
    tipo: dados.tipo as string,
    razao_social: texto(dados.razao_social),
    cnpj: texto(dados.cnpj),
    inscricao_estadual: texto(dados.inscricao_estadual),
    condicao_pagamento: texto(dados.condicao_pagamento),
    data_evento: texto(dados.data_evento),
  });
  const [semEvento, setSemEvento] = useState(dados.sem_evento);
  const [entregas, setEntregas] = useState<Entrega[]>(
    dados.entregas.length > 0 ? dados.entregas : [{}]
  );
  const [fornecimento, setFornecimento] = useState<Record<string, string>>(
    Object.fromEntries(dados.itens.map(i => [i.id, i.fornecimento ?? '']))
  );
  const [pessoas, setPessoas] = useState<Record<string, PessoaDoKit[]>>(
    Object.fromEntries(dados.itens.map(i => [i.id, i.pessoas ?? []]))
  );
  const [grade, setGrade] = useState<Record<string, string>>(
    Object.fromEntries(dados.itens.map(i => [i.id, i.grade_tamanhos ?? '']))
  );

  const cnpjRuim = form.cnpj.trim() !== '' && !isValidCNPJ(form.cnpj);
  const cepRuim = entregas.some(e => texto(e.cep) !== '' && !isValidCEP(texto(e.cep)));
  const muda = (campo: keyof typeof form) => (valor: string) =>
    setForm(f => ({ ...f, [campo]: valor }));
  // A data vence a marca: com data, o pedido tem evento.
  const mudaData = (valor: string) => {
    muda('data_evento')(valor);
    if (valor !== '') setSemEvento(false);
  };
  const mudaEntrega = (n: number, novo: Partial<Entrega>) =>
    setEntregas(es => es.map((e, i) => (i === n ? { ...e, ...novo } : e)));
  const mudaQuantidade = (n: number, itemId: string, valor: string) => {
    const outros = (entregas[n]?.itens ?? []).filter(i => i.champions_item_id !== itemId);
    const quantidade = Number(valor);
    mudaEntrega(n, {
      itens:
        quantidade > 0 ? [...outros, { champions_item_id: itemId, quantidade }] : outros,
    });
  };

  const salvar = () =>
    gravar.mutate(
      {
        ...form,
        data_evento: form.data_evento || null,
        sem_evento: form.data_evento !== '' ? false : semEvento,
        entregas: entregas.filter(e =>
          CAMPOS_DO_ENDERECO.some(([c]) => texto(e[c]).trim() !== '')
        ),
        itens: dados.itens.map(i => ({
          id: i.id,
          fornecimento: fornecimento[i.id] ?? '',
          pessoas: (pessoas[i.id] ?? []).filter(p => p.nome.trim() !== ''),
          grade_tamanhos: grade[i.id]?.trim() ? grade[i.id].trim() : null,
        })),
      },
      { onSuccess: aoTerminar }
    );

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="setores-tipo">Tipo do pedido</Label>
          <select
            id="setores-tipo"
            className={SELECT}
            value={form.tipo}
            onChange={e => muda('tipo')(e.target.value)}
          >
            {Object.entries(TIPOS_DE_PEDIDO).map(([valor, rotulo]) => (
              <option key={valor} value={valor}>
                {rotulo}
              </option>
            ))}
          </select>
        </div>
        <Campo
          id="setores-pagamento"
          rotulo="Condição de pagamento"
          valor={form.condicao_pagamento}
          aoMudar={muda('condicao_pagamento')}
        />
        <div className="space-y-1">
          <Label htmlFor="setores-data-evento">Data do evento do cliente</Label>
          <Input
            id="setores-data-evento"
            type="date"
            value={form.data_evento}
            disabled={semEvento}
            onChange={e => mudaData(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="setores-sem-evento">Cliente sem evento</Label>
          <label
            htmlFor="setores-sem-evento"
            className="flex h-10 items-center gap-2 text-sm"
          >
            <input
              id="setores-sem-evento"
              type="checkbox"
              className="h-4 w-4"
              checked={semEvento}
              onChange={e => {
                setSemEvento(e.target.checked);
                if (e.target.checked) mudaData('');
              }}
            />
            Sem data: segue como pedido comum
          </label>
        </div>
        <Campo
          id="setores-razao"
          rotulo="Razão social de faturamento"
          valor={form.razao_social}
          aoMudar={muda('razao_social')}
        />
        <Campo
          id="setores-cnpj"
          rotulo="CNPJ de faturamento"
          valor={form.cnpj}
          aoMudar={muda('cnpj')}
          erro={cnpjRuim ? 'Confira o CNPJ.' : undefined}
        />
        <Campo
          id="setores-ie"
          rotulo="Inscrição estadual (ou ISENTO)"
          valor={form.inscricao_estadual}
          aoMudar={muda('inscricao_estadual')}
        />
      </div>

      {dados.itens.length > 0 && (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Liso ou fabricado</legend>
          {dados.itens.map(i => (
            <div key={i.id} className="flex items-center justify-between gap-3">
              <Label htmlFor={`fornecimento-${i.id}`} className="flex-1">
                {i.quantidade} × {i.nome}
              </Label>
              <select
                id={`fornecimento-${i.id}`}
                className={`${SELECT} max-w-[260px]`}
                value={fornecimento[i.id] ?? ''}
                onChange={e => setFornecimento(f => ({ ...f, [i.id]: e.target.value }))}
              >
                <option value="">Escolha</option>
                <option value="liso">Liso: Compras já pode comprar</option>
                <option value="fabricado">Fabricado: espera a arte</option>
              </select>
            </div>
          ))}
        </fieldset>
      )}

      {dados.itens.length > 0 && (
        <fieldset className="space-y-3">
          <legend className="text-sm font-medium">Nomes e tamanhos</legend>
          <p className="text-xs text-muted-foreground">
            So para kit personalizado. Sem a lista, o item sai como esta.
          </p>
          {dados.itens.map(i => (
            <NomesETamanhosDoItem
              key={i.id}
              item={i.id}
              rotulo={`${i.quantidade} x ${i.nome}`}
              pessoas={pessoas[i.id] ?? []}
              grade={grade[i.id] ?? ''}
              aoMudarPessoas={novas => setPessoas(p => ({ ...p, [i.id]: novas }))}
              aoMudarGrade={valor => setGrade(g => ({ ...g, [i.id]: valor }))}
            />
          ))}
        </fieldset>
      )}

      {entregas.map((e, n) => (
        <fieldset key={n} className="space-y-2 rounded-md border p-3">
          <legend className="px-1 text-sm font-medium">
            Entrega {entregas.length > 1 ? n + 1 : ''}
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {CAMPOS_DO_ENDERECO.map(([campo, rotulo]) => (
              <Campo
                key={campo}
                id={`entrega-${n}-${campo}`}
                rotulo={rotulo}
                valor={texto(e[campo])}
                aoMudar={v => mudaEntrega(n, { [campo]: v })}
                erro={
                  campo === 'cep' && texto(e.cep) !== '' && !isValidCEP(texto(e.cep))
                    ? 'O CEP tem 8 números.'
                    : undefined
                }
              />
            ))}
          </div>
          {entregas.length > 1 && (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">
                Quanto de cada item vai para este endereço:
              </p>
              {dados.itens.map(i => (
                <div key={i.id} className="flex items-center justify-between gap-3">
                  <Label htmlFor={`divide-${n}-${i.id}`} className="flex-1">
                    {i.nome} (total {i.quantidade})
                  </Label>
                  <Input
                    id={`divide-${n}-${i.id}`}
                    className="w-24"
                    type="number"
                    min={0}
                    max={i.quantidade}
                    value={
                      e.itens?.find(x => x.champions_item_id === i.id)?.quantidade ?? ''
                    }
                    onChange={ev => mudaQuantidade(n, i.id, ev.target.value)}
                  />
                </div>
              ))}
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setEntregas(es => es.filter((_, i) => i !== n))}
              >
                Tirar este endereço
              </Button>
            </div>
          )}
        </fieldset>
      ))}

      <div className="flex flex-wrap justify-between gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={entregas.length >= 20}
          onClick={() => setEntregas(es => [...es, {}])}
        >
          Outro endereço de entrega
        </Button>
        <Button disabled={cnpjRuim || cepRuim || gravar.isPending} onClick={salvar}>
          Guardar
        </Button>
      </div>
    </div>
  );
}

function Campo(p: {
  id: string;
  rotulo: string;
  valor: string;
  aoMudar: (valor: string) => void;
  erro?: string;
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={p.id}>{p.rotulo}</Label>
      <Input
        id={p.id}
        value={p.valor}
        aria-invalid={!!p.erro}
        onChange={e => p.aoMudar(e.target.value)}
      />
      {p.erro && (
        <p role="alert" className="text-xs text-destructive">
          {p.erro}
        </p>
      )}
    </div>
  );
}
