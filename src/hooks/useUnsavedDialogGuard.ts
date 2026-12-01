import { useCallback, useEffect, useRef } from 'react';
import { confirmDiscard } from '@/lib/navigationGuard';

interface Guarda {
  /** Passe em `<Dialog onOpenChange={...}>` no lugar do handler original. */
  onOpenChange: (open: boolean) => void;
  /** Espalhe em `<DialogContent {...contentProps}>`. */
  contentProps: {
    onInteractOutside: (event: Event) => void;
    onEscapeKeyDown: (event: KeyboardEvent) => void;
  };
  /** Fechamento explícito (botão Cancelar), já com confirmação. */
  pedirFechamento: () => void;
}

/**
 * Impede que um diálogo de cadastro jogue fora o que o usuário digitou.
 *
 * O Radix fecha o Dialog em três caminhos: clique fora, Esc e o X/Cancelar.
 * Sem guarda, qualquer um deles descarta o formulário em silêncio — era o
 * caso em 9 diálogos deste repo (cliente, meta, vendedor, desafio, cadência,
 * torneio, aposta, IP, visão salva).
 *
 * Com dado digitado:
 * - clique fora NÃO fecha (caminho acidental; é a recomendação do próprio
 *   Radix para formulário em modal);
 * - Esc e X/Cancelar pedem confirmação, usando o mesmo AlertDialog que o
 *   guard de navegação já monta (`confirmDiscard`).
 *
 * Sem dado digitado, o comportamento é o do Radix, sem pergunta nenhuma.
 *
 * @param sujo         há algo digitado que seria perdido?
 * @param onOpenChange o handler original do diálogo
 * @param mensagem     texto da confirmação (opcional)
 */
export function useUnsavedDialogGuard(
  sujo: boolean,
  onOpenChange: (open: boolean) => void,
  mensagem?: string
): Guarda {
  const pedirFechamento = useCallback(() => {
    if (!sujo) {
      onOpenChange(false);
      return;
    }
    void confirmDiscard(mensagem).then(ok => {
      if (ok) onOpenChange(false);
    });
  }, [sujo, onOpenChange, mensagem]);

  const guardaOnOpenChange = useCallback(
    (open: boolean) => {
      if (open) {
        onOpenChange(true);
        return;
      }
      pedirFechamento();
    },
    [onOpenChange, pedirFechamento]
  );

  const onInteractOutside = useCallback(
    (event: Event) => {
      if (sujo) event.preventDefault();
    },
    [sujo]
  );

  const onEscapeKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!sujo) return;
      // Impede o Radix de fechar e assume o caminho com confirmação. O
      // preventDefault também evita que o Esc vire "voltar de página" no
      // BackButton, que respeita defaultPrevented.
      event.preventDefault();
      pedirFechamento();
    },
    [sujo, pedirFechamento]
  );

  return {
    onOpenChange: guardaOnOpenChange,
    contentProps: { onInteractOutside, onEscapeKeyDown },
    pedirFechamento,
  };
}

/**
 * `sujo` para diálogo que guarda o formulário em `useState` (sem
 * react-hook-form, que já expõe `formState.isDirty`).
 *
 * Tira uma foto dos valores quando o diálogo abre e compara. Assim editar um
 * registro existente — que abre com os campos preenchidos — só conta como
 * sujo depois que o usuário mexe em algo, e não logo ao abrir.
 *
 * @param valores objeto com os campos do formulário
 * @param aberto  o diálogo está aberto?
 */
export function useDirtyFields(valores: unknown, aberto: boolean): boolean {
  const inicial = useRef<string | null>(null);
  const atual = JSON.stringify(valores);

  useEffect(() => {
    if (!aberto) {
      inicial.current = null;
      return;
    }
    if (inicial.current === null) inicial.current = atual;
  }, [aberto, atual]);

  return aberto && inicial.current !== null && inicial.current !== atual;
}
