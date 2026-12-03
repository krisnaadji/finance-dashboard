'use client';
import { useRef } from 'react';
import { Sheet } from '@/ui/Sheet';
import { Key } from '@/ui/Key';

/** Replaces window.confirm: a Sheet naming the thing, a danger key, and focus on Cancel so Enter never deletes by accident. */
export function ConfirmSheet({ open, title, message, name, confirmLabel, cancelLabel, onConfirm, onCancel }: {
  open: boolean; title: string; message: string; name?: string; confirmLabel: string; cancelLabel: string; onConfirm: () => void; onCancel: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  return (
    <Sheet open={open} onOpenChange={(o) => { if (!o) onCancel(); }} title={title} initialFocus={cancelRef}>
      <p className="mb-3 text-sm">{message}</p>
      {name && <p className="inset mb-4 truncate px-3 py-2.5 text-sm font-medium">{name}</p>}
      <div className="flex gap-2">
        <Key variant="danger" className="flex-1" onClick={onConfirm}>{confirmLabel}</Key>
        <Key ref={cancelRef} className="flex-1" onClick={onCancel}>{cancelLabel}</Key>
      </div>
    </Sheet>
  );
}
