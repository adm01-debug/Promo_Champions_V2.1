import type { ReactNode } from 'react';
import { clsx } from 'clsx';

interface PageHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Ícone ou selo à esquerda do título, já estilizado pela página. */
  icon?: ReactNode;
  /** Botões e filtros do topo; quebram de linha no celular. */
  actions?: ReactNode;
  className?: string;
  /** Acabamento do título (gradiente, itálico). O tamanho é sempre o do token. */
  titleClassName?: string;
}

/** Cabeçalho padrão das páginas: título, explicação e ações sempre no mesmo lugar. */
export function PageHeader({
  title,
  subtitle,
  icon,
  actions,
  className,
  titleClassName,
}: PageHeaderProps) {
  return (
    <header
      data-page-header
      className={clsx(
        'flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between',
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        {icon}
        <div className="min-w-0">
          <h1 className={clsx('text-page-title', titleClassName)}>{title}</h1>
          {subtitle && (
            <div className="mt-1 text-sm text-muted-foreground">{subtitle}</div>
          )}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
