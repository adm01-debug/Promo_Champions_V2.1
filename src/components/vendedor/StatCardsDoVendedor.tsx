import { LucideIcon } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { StatCard } from '@/components/vendedor/StatCard';

export type StatDoVendedor = {
  title: string;
  value: string;
  numericValue?: number;
  change?: number;
  icon: LucideIcon;
  variant?: 'default' | 'primary' | 'success';
  delay: string;
  isHero?: boolean;
};

export const StatCardsDoVendedor = ({ stats }: { stats: StatDoVendedor[] }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
    {stats.map(stat => (
      <motion.div
        key={stat.title}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: parseInt(stat.delay) / 1000 }}
        className={cn(stat.isHero ? 'sm:col-span-2 lg:col-span-2' : '')}
      >
        <StatCard
          title={stat.title}
          value={stat.value}
          numericValue={stat.numericValue}
          change={stat.change}
          icon={stat.icon}
          variant={stat.variant}
          isHero={stat.isHero}
        />
      </motion.div>
    ))}
  </div>
);
