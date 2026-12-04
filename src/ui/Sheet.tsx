'use client';

import { createContext, useContext, type ReactNode, type RefObject } from 'react';
import { Dialog } from '@base-ui/react/dialog';

type Props = { open: boolean; onOpenChange: (o: boolean) => void; title: string; meta?: ReactNode; children: ReactNode; initialFocus?: RefObject<HTMLElement | null> };

// How many Sheets are open above this one. A nested Sheet (date picker over the add form) must paint its own
// scrim above the parent popup, or a tap outside it lands on the parent and Base UI ignores it.
const Depth = createContext(0);

// Bottom sheet under 768px (grabber, title row), centered dialog above (see .sheet-popup).
// Focus trap and Escape come from Base UI; an open Select list inside takes Escape first.
export function Sheet({ open, onOpenChange, title, meta, children, initialFocus }: Props) {
  const depth = useContext(Depth);
  const nested = depth > 0 || undefined;
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop forceRender className="sheet-backdrop" data-nested={nested} />
        <Dialog.Popup className="sheet-popup px-4.5 pt-3 pb-6.5 md:p-5" data-nested={nested} initialFocus={initialFocus}>
          <Depth.Provider value={depth + 1}>
          <div aria-hidden className="inset mx-auto mb-3.5 h-1.25 w-10.5 rounded-full md:hidden" />
          <div className="mb-3.5 flex items-baseline justify-between gap-3">
            <Dialog.Title className="min-w-0 truncate text-[1.1875rem] font-semibold tracking-tight">{title}</Dialog.Title>
            {meta && <span className="shrink-0 text-[0.8125rem] text-muted">{meta}</span>}
          </div>
          {children}
          </Depth.Provider>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
