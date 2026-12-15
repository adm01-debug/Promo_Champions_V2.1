import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { FileSignature, Clock, CheckCircle2, XCircle } from 'lucide-react';

export const getStatusBadge = (status: string) => {
  const configs: Record<
    string,
    {
      variant: 'default' | 'secondary' | 'destructive' | 'outline';
      label: string;
      icon: ReactNode;
    }
  > = {
    draft: {
      variant: 'outline',
      label: 'Rascunho',
      icon: <FileSignature className="h-3 w-3" />,
    },
    pending: {
      variant: 'secondary',
      label: 'Pendente',
      icon: <Clock className="h-3 w-3" />,
    },
    signed: {
      variant: 'default',
      label: 'Assinatura registrada',
      icon: <CheckCircle2 className="h-3 w-3" />,
    },
    rejected: {
      variant: 'destructive',
      label: 'Recusa registrada',
      icon: <XCircle className="h-3 w-3" />,
    },
    expired: {
      variant: 'destructive',
      label: 'Expirado',
      icon: <Clock className="h-3 w-3" />,
    },
  };
  const config = configs[status] || configs.draft;
  return (
    <Badge variant={config.variant} className="gap-1">
      {config.icon}
      {config.label}
    </Badge>
  );
};
