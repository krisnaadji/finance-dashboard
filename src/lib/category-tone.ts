/** Stable chip dot colour (0..5 = --cat-1..--cat-6) for a category id. */
export const categoryTone = (id: string) => ([...id].reduce((n, c) => n + c.charCodeAt(0), 0) % 6) as 0 | 1 | 2 | 3 | 4 | 5;
