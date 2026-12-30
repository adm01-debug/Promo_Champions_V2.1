import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { PessoaDoKit } from '@/hooks/orders/usePedidoSetores';

const CAMPO = 'h-9';

/**
 * Nomes do kit personalizado de um item: quem recebe, modelo (camiseta, caneca)
 * e tamanho. A grade e o combinado com o cliente; a linha sem nome nao conta.
 */
export function NomesETamanhosDoItem({
  item,
  rotulo,
  pessoas,
  grade,
  aoMudarPessoas,
  aoMudarGrade,
}: {
  item: string;
  rotulo: string;
  pessoas: PessoaDoKit[];
  grade: string;
  aoMudarPessoas: (novas: PessoaDoKit[]) => void;
  aoMudarGrade: (valor: string) => void;
}) {
  const muda = (n: number, novo: Partial<PessoaDoKit>) =>
    aoMudarPessoas(pessoas.map((p, i) => (i === n ? { ...p, ...novo } : p)));

  return (
    <div className="space-y-2 rounded-md border p-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-sm font-medium">{rotulo}</p>
        <div className="flex items-end gap-2">
          <div className="space-y-1">
            <Label htmlFor={`grade-${item}`} className="text-xs">
              Grade de tamanhos
            </Label>
            <Input
              id={`grade-${item}`}
              className={`${CAMPO} w-52`}
              placeholder="P, M, G ou 8 ao 12 anos"
              value={grade}
              onChange={e => aoMudarGrade(e.target.value)}
            />
          </div>
          <Button
            type="button"
            variant="outline"
            className={CAMPO}
            onClick={() => aoMudarPessoas([...pessoas, { nome: '' }])}
          >
            Adicionar pessoa
          </Button>
        </div>
      </div>

      {pessoas.length > 0 && (
        <div className="space-y-2">
          {pessoas.map((p, n) => (
            <div key={n} className="flex flex-wrap items-end gap-2">
              <div className="min-w-[180px] flex-1 space-y-1">
                <Label htmlFor={`nome-${item}-${n}`} className="text-xs">
                  Nome
                </Label>
                <Input
                  id={`nome-${item}-${n}`}
                  className={CAMPO}
                  value={p.nome}
                  onChange={e => muda(n, { nome: e.target.value })}
                />
              </div>
              <div className="w-40 space-y-1">
                <Label htmlFor={`modelo-${item}-${n}`} className="text-xs">
                  Modelo
                </Label>
                <Input
                  id={`modelo-${item}-${n}`}
                  className={CAMPO}
                  placeholder="opcional"
                  value={p.modelo ?? ''}
                  onChange={e => muda(n, { modelo: e.target.value })}
                />
              </div>
              <div className="w-28 space-y-1">
                <Label htmlFor={`tam-${item}-${n}`} className="text-xs">
                  Tamanho
                </Label>
                <Input
                  id={`tam-${item}-${n}`}
                  className={CAMPO}
                  placeholder="M"
                  value={p.tamanho ?? ''}
                  onChange={e => muda(n, { tamanho: e.target.value })}
                />
              </div>
              <Button
                type="button"
                variant="ghost"
                className={CAMPO}
                aria-label={`Remover ${p.nome || `pessoa ${n + 1}`}`}
                onClick={() => aoMudarPessoas(pessoas.filter((_, i) => i !== n))}
              >
                Remover
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
