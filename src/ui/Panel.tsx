import type { HTMLAttributes } from 'react';
import { cn, setsPadding } from '@/lib/cn';

type Props = HTMLAttributes<HTMLElement> & { as?: 'section' | 'div' };

export function Panel({ as: Tag = 'section', className, ...rest }: Props) {
  return <Tag className={cn('panel', !setsPadding(className) && 'p-4 md:p-5', className)} {...rest} />;
}
