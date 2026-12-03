import { cn } from '@/lib/cn';

export function Skeleton({ className }: { className?: string }) {
  return <span data-skeleton aria-hidden="true" className={cn('skeleton', className)} />;
}
