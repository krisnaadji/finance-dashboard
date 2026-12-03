export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

/**
 * cn() does not merge conflicting utilities, so a primitive's default must step aside when the caller
 * sets an unprefixed utility of the same family (`prefix` is a regex source, e.g. 'h' or 'p[xy]?').
 * Variant-prefixed ones (`md:px-5`) still layer on top of the default.
 */
export function setsUtility(className: string | undefined, prefix: string): boolean {
  return new RegExp(`(^|\\s)${prefix}-`).test(className ?? '');
}

export const setsPadding = (className: string | undefined) => setsUtility(className, 'p[xytblrse]?');
