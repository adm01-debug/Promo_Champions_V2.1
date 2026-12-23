import { motion } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { ShoppingBag } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BIProductCardProps {
  name: string;
  sales?: number;
  growth?: string;
  confidence?: number;
  imageUrl?: string;
  className?: string;
}

export const BIProductCard = ({
  name,
  sales,
  growth,
  confidence,
  imageUrl,
  className,
}: BIProductCardProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        'flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5 hover:bg-white/10 transition-all group',
        className
      )}
    >
      <div className="flex items-center gap-4">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={name}
            className="size-12 rounded-lg object-cover bg-black/20"
          />
        ) : (
          <div className="size-12 bg-primary/20 rounded-xl flex items-center justify-center text-primary">
            <ShoppingBag className="size-6" />
          </div>
        )}
        <div className="space-y-1">
          <p className="text-sm font-black uppercase tracking-tighter">{name}</p>
          <div className="flex items-center gap-2">
            {sales !== undefined && (
              <p className="text-[10px] text-muted-foreground font-medium">
                {sales.toLocaleString('pt-BR')} vendidos / 90d
              </p>
            )}
            {confidence !== undefined && (
              <p className="text-[10px] text-emerald-500 font-bold uppercase tracking-widest">
                {confidence}% Confiança
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {growth && (
          <Badge className="bg-emerald-500/10 text-emerald-500 border-none font-black text-[10px]">
            {growth}
          </Badge>
        )}
      </div>
    </motion.div>
  );
};
