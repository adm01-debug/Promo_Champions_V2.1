import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface ArchiveCadenceDialogProps {
  cadenceName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  isPending?: boolean;
  /** true = devolver ao uso (desarquivar). */
  restaurar?: boolean;
}

/**
 * Arquivar substitui a exclusao: a cadencia sai da lista sem apagar etapas,
 * tarefas nem o historico dos leads (revisao 2026-12-14).
 */
export function ArchiveCadenceDialog({
  cadenceName,
  open,
  onOpenChange,
  onConfirm,
  isPending,
  restaurar = false,
}: ArchiveCadenceDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="glass border-border/50 dark:border-glow">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-section-title">
            {restaurar ? 'Devolver cadência ao uso' : 'Arquivar cadência'}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {restaurar ? (
              <>
                A cadência{' '}
<<<<<<< HEAD
                <span className="font-medium text-foreground">"{cadenceName}"</span>{' '}
                volta a aparecer na lista e pode receber novos leads.
=======
                <span className="font-medium text-foreground">"{cadenceName}"</span> volta
                a aparecer na lista e pode receber novos leads.
>>>>>>> origin/main
              </>
            ) : (
              <>
                A cadência{' '}
<<<<<<< HEAD
                <span className="font-medium text-foreground">"{cadenceName}"</span>{' '}
                sai da lista, mas nada é apagado: etapas, tarefas e histórico dos
                leads continuam guardados e ela pode ser devolvida ao uso depois.
                Leads em andamento param de receber as ações enquanto ela estiver
                arquivada.
=======
                <span className="font-medium text-foreground">"{cadenceName}"</span> sai
                da lista, mas nada é apagado: etapas, tarefas e histórico dos leads
                continuam guardados e ela pode ser devolvida ao uso depois. Leads em
                andamento param de receber as ações enquanto ela estiver arquivada.
>>>>>>> origin/main
              </>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="hover:bg-muted/50">Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={isPending}
            className={
              restaurar
                ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                : 'bg-destructive text-destructive-foreground hover:bg-destructive/90'
            }
          >
            {isPending
              ? restaurar
                ? 'Devolvendo...'
                : 'Arquivando...'
              : restaurar
                ? 'Devolver ao uso'
                : 'Arquivar cadência'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
<<<<<<< HEAD
}
=======
}
>>>>>>> origin/main
