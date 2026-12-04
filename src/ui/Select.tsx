'use client';
import type { ReactNode } from 'react';
import { Select as Base } from '@base-ui/react/select';
import { cn, setsPadding } from '@/lib/cn';
import { Icon } from '@/ui/Icon';

export type SelectOption = { value: string; label: string; disabled?: boolean };
export type SelectGroup = { label: string; options: SelectOption[] };
type Entry = SelectOption | SelectGroup;
const isGroup = (e: Entry): e is SelectGroup => 'options' in e;

/** Popup + items shared by every dropdown (Select below, AccountSwitcher's custom trigger). */
export function SelectPopup({ children }: { children: ReactNode }) {
  return (
    <Base.Portal className="relative z-60">
      <Base.Positioner sideOffset={8} alignItemWithTrigger={false} align="start">
        <Base.Popup className="menu-popup">{children}</Base.Popup>
      </Base.Positioner>
    </Base.Portal>
  );
}

export function SelectItem({ value, disabled, children, text, hint }: { value: string; disabled?: boolean; children?: ReactNode; text: string; hint?: string }) {
  return (
    <Base.Item value={value} disabled={disabled} className="menu-item">
      {children}
      <span className="min-w-0 flex-1 leading-tight">
        <Base.ItemText className="block truncate text-sm">{text}</Base.ItemText>
        {hint && <span className="block truncate text-xs font-normal text-muted">{hint}</span>}
      </span>
      <Base.ItemIndicator className="text-text"><Icon name="check" size={16} strokeWidth={2.2} /></Base.ItemIndicator>
    </Base.Item>
  );
}

export const SelectRoot = Base.Root;
export const SelectTrigger = Base.Trigger;

type Props = {
  value: string;
  onValueChange: (value: string) => void;
  options: Entry[];
  /** Accessible name when no visible <label htmlFor={id}> names the trigger. */
  'aria-label'?: string;
  id?: string;
  name?: string;
  disabled?: boolean;
  className?: string;
};

// The one dropdown: a raised key showing the chosen label, a Base UI listbox with a check on the selection.
// Keyboard (arrows, typeahead, Enter, Escape) and focus return come from Base UI; Escape closes only the list.
export function Select({ value, onValueChange, options, id, name, disabled, className, ...rest }: Props) {
  const flat = options.flatMap(e => (isGroup(e) ? e.options : [e]));
  return (
    <Base.Root value={value} onValueChange={v => typeof v === 'string' && onValueChange(v)} items={flat} name={name} disabled={disabled}>
      <Base.Trigger
        id={id}
        aria-label={rest['aria-label']}
        className={cn(
          'key flex min-h-11 w-full min-w-0 items-center justify-between gap-2 text-left text-sm font-medium',
          !setsPadding(className) && 'px-3.5',
          className,
        )}
      >
        <Base.Value className="min-w-0 truncate" />
        <Icon name="updown" size={16} className="shrink-0 text-muted" />
      </Base.Trigger>
      <SelectPopup>
        {options.map((e, i) => isGroup(e) ? (
          <Base.Group key={`g${i}`} className="py-0.5">
            <Base.GroupLabel className="px-2.5 pt-1.5 pb-1 text-xs font-semibold text-muted">{e.label}</Base.GroupLabel>
            {e.options.map(o => <SelectItem key={o.value} value={o.value} disabled={o.disabled} text={o.label} />)}
          </Base.Group>
        ) : <SelectItem key={e.value} value={e.value} disabled={e.disabled} text={e.label} />)}
      </SelectPopup>
    </Base.Root>
  );
}
