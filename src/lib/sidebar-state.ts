export const FOLDED_COOKIE = 'sidebar_folded';

export function parseFolded(value: string | undefined): boolean {
  return value === '1';
}

export function foldedCookie(folded: boolean): string {
  return `${FOLDED_COOKIE}=${folded ? 1 : 0};path=/;max-age=31536000;SameSite=Lax`;
}
