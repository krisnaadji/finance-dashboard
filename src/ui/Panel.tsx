import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

type Props = HTMLAttributes<HTMLElement> & { as?: 'section' | 'div' };

export function Panel({ as: Tag = 'section', className, ...rest }: Props) {
  return <Tag className={cn('panel p-4', className)} {...rest} />;
}
