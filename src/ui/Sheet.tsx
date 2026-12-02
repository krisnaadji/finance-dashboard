'use client';

import type { ReactNode, RefObject } from 'react';
import { Dialog } from '@base-ui/react/dialog';

type Props = { open: boolean; onOpenChange: (o: boolean) => void; title: string; children: ReactNode; initialFocus?: RefObject<HTMLElement | null> };

// Bottom sheet under 768px, centered dialog above (see .sheet-popup). Focus trap and Escape come from Base UI.
export function Sheet({ open, onOpenChange, title, children, initialFocus }: Props) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="sheet-backdrop" />
        <Dialog.Popup className="sheet-popup p-4" initialFocus={initialFocus}>
          <Dialog.Title className="mb-3 text-base font-semibold">{title}</Dialog.Title>
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
