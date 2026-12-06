import { Skeleton } from '@/components/ui/skeleton';

/** Esqueleto exibido enquanto o board carrega (pipeline, etapas e negócios). */
export const BoardSkeleton = () => (
  <div className="space-y-4">
    <div className="flex gap-2 mb-4">
      {[1, 2, 3, 4].map(i => (
        <Skeleton key={i} className="h-10 w-28 rounded-lg" />
      ))}
    </div>
    <div className="flex items-center justify-between p-4 rounded-xl glass border border-border/40">
      <div className="flex gap-6">
        <Skeleton className="h-12 w-28" />
        <Skeleton className="h-12 w-36" />
      </div>
    </div>
    <div className="flex gap-4 overflow-x-auto pb-4">
      {[1, 2, 3, 4, 5].map(i => (
        <div key={i} className="min-w-[280px]">
          <Skeleton className="h-20 rounded-t-xl" />
          <div className="space-y-2 p-2 bg-muted/20 rounded-b-xl">
            <Skeleton className="h-24 rounded-lg" />
            <Skeleton className="h-24 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  </div>
);
