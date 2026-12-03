export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

const PADDING = /(^|\s)p[xytblrse]?-/;

/**
 * cn() does not merge conflicting utilities, so a primitive's default padding must step aside
 * when the caller sets an unprefixed one (e.g. `px-0`). Variant-prefixed padding (`md:px-5`) still layers on top.
 */
export function setsPadding(className: string | undefined): boolean {
  return PADDING.test(className ?? '');
}
