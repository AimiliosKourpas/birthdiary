// Rules for finding and adding other people. Kept free of framework and
// database code so they can be tested on their own.

export const MIN_SEARCH_LETTERS = 3;

/** Trims typed text and removes the database wildcards % and *. */
export function cleanSearchTerm(text: string) {
  return text.replace(/[%*\\]/g, '').trim().slice(0, 100);
}

/** Enough real letters or digits to be looking for someone in particular. */
export function isSearchable(term: string) {
  return (term.match(/[\p{L}\p{N}]/gu) ?? []).length >= MIN_SEARCH_LETTERS;
}

/** Makes an underscore match only an underscore, not any character. */
export function literalPattern(term: string) {
  return term.replace(/_/g, '\\_');
}

/** "maria@example.com" -> "m•••@example.com": enough to tell two people apart. */
export function maskEmail(email: string | null) {
  if (!email?.includes('@')) return '';
  return `${email[0]}•••${email.slice(email.lastIndexOf('@'))}`;
}

export function isUuid(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
  );
}

/** A real calendar date written as YYYY-MM-DD. */
export function isCalendarDate(value: unknown): value is string {
  if (typeof value !== 'string') return false;

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/**
 * Returns a check that allows `limit` calls per minute for each person. It
 * lives in the memory of one server, so it slows bulk collection down
 * rather than making it impossible.
 */
export function perMinute(limit: number) {
  const recent = new Map<string, number[]>();

  return (userId: string, now = Date.now()) => {
    const calls = (recent.get(userId) ?? []).filter((time) => now - time < 60_000);
    if (calls.length >= limit) return false;

    recent.set(userId, [...calls, now]);
    return true;
  };
}
