/**
 * Date-only birthday logic.
 *
 * A birthday is a calendar date (year, month, day), not a moment in time.
 * Everything here works on plain numbers so the result never depends on
 * the timezone of the browser or the server. In particular, nothing in
 * this file calls `new Date('YYYY-MM-DD')`, which is parsed as UTC
 * midnight and then shifts to the previous day when read with local
 * getters anywhere west of UTC.
 */

export type DateOnly = {
  year: number;
  /** 1-12 */
  month: number;
  /** 1-31 */
  day: number;
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

/**
 * Parses 'YYYY-MM-DD' (a longer timestamp such as 'YYYY-MM-DDTHH:mm:ssZ'
 * is accepted and only its date part is used). Returns null for anything
 * that is not a real calendar date.
 */
export function parseDateOnly(value: string | null | undefined): DateOnly | null {
  if (typeof value !== 'string') return null;

  const match = /^(\d{4})-(\d{2})-(\d{2})(?:$|[T ])/.exec(value.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12) return null;
  if (day < 1 || day > daysInMonth(year, month)) return null;

  return { year, month, day };
}

export function formatDateOnly(date: DateOnly): string {
  return `${String(date.year).padStart(4, '0')}-${String(date.month).padStart(2, '0')}-${String(
    date.day
  ).padStart(2, '0')}`;
}

/**
 * Checks a birthday sent by a browser before it is stored. Returns a clean
 * 'YYYY-MM-DD', or null if it is not a real, plausible date of birth.
 *
 * Being strict matters: Postgres would accept '10/05/2000' and, with its
 * default settings, store it as October 5th.
 */
export function normalizeBirthday(value: unknown, now: Date = new Date()): string | null {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;

  const date = parseDateOnly(value);
  if (!date || date.year < 1900) return null;

  // The furthest-ahead timezone is UTC+14: allow whatever is "today" there.
  const latest = utcToday(new Date(now.getTime() + 14 * 60 * 60 * 1000));
  return compareDateOnly(date, latest) <= 0 ? value : null;
}

/** Today's calendar date where the code is running (the user's device in the browser). */
export function localToday(now: Date = new Date()): DateOnly {
  return fromLocalDate(now);
}

/** Today's calendar date in UTC. Used by the cron jobs, which have no user timezone. */
export function utcToday(now: Date = new Date()): DateOnly {
  return {
    year: now.getUTCFullYear(),
    month: now.getUTCMonth() + 1,
    day: now.getUTCDate(),
  };
}

/** A Date at local midnight for the date pickers, which work with local Date objects. */
export function toLocalDate(date: DateOnly): Date {
  // Not `new Date(year, ...)` alone: JavaScript turns years 0-99 into 1900-1999.
  const local = new Date(2000, 0, 1);
  local.setFullYear(date.year, date.month - 1, date.day);
  return local;
}

/** The calendar date a local Date object shows to the user. */
export function fromLocalDate(date: Date): DateOnly {
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
  };
}

/**
 * The month and day a birthday is celebrated on in a given year.
 * Someone born on February 29 is celebrated on February 28 in years that
 * have no February 29.
 */
export function observedBirthday(
  birthday: DateOnly,
  year: number
): { month: number; day: number } {
  if (birthday.month === 2 && birthday.day === 29 && !isLeapYear(year)) {
    return { month: 2, day: 28 };
  }

  return { month: birthday.month, day: birthday.day };
}

export function isBirthdayOn(birthday: DateOnly, today: DateOnly): boolean {
  const observed = observedBirthday(birthday, today.year);
  return observed.month === today.month && observed.day === today.day;
}

function dayNumber(year: number, month: number, day: number): number {
  return Math.round(Date.UTC(year, month - 1, day) / MS_PER_DAY);
}

/** The date of the next celebration; `today` itself when the birthday is today. */
export function nextBirthdayDate(birthday: DateOnly, today: DateOnly): DateOnly {
  const thisYear = { year: today.year, ...observedBirthday(birthday, today.year) };
  if (compareDateOnly(thisYear, today) >= 0) return thisYear;

  const year = today.year + 1;
  return { year, ...observedBirthday(birthday, year) };
}

/** Whole days from `today` to the next celebration; 0 when the birthday is today. */
export function daysUntilNextBirthday(birthday: DateOnly, today: DateOnly): number {
  const next = nextBirthdayDate(birthday, today);
  return (
    dayNumber(next.year, next.month, next.day) - dayNumber(today.year, today.month, today.day)
  );
}

/** Completed years of age on `today` (the age turned on the birthday itself). */
export function ageOn(birthday: DateOnly, today: DateOnly): number {
  const observed = observedBirthday(birthday, today.year);
  const hadBirthdayThisYear =
    today.month > observed.month ||
    (today.month === observed.month && today.day >= observed.day);

  return today.year - birthday.year - (hadBirthdayThisYear ? 0 : 1);
}

/** Sortable month-and-day key that ignores the year, e.g. March 9 -> 309. */
export function monthDayKey(date: DateOnly): number {
  return date.month * 100 + date.day;
}

/** Orders full dates from earliest to latest. */
export function compareDateOnly(a: DateOnly, b: DateOnly): number {
  return a.year - b.year || a.month - b.month || a.day - b.day;
}

/** e.g. "10 May 2000": the whole stored date, with the month spelled out so it can't be misread. */
export function formatFullDate(date: DateOnly): string {
  const month = new Date(Date.UTC(2000, date.month - 1, 1)).toLocaleDateString('en-US', {
    month: 'short',
    timeZone: 'UTC',
  });
  return `${date.day} ${month} ${date.year}`;
}

/** e.g. "Sun, 10 May 2026": a calendar day with its weekday, for upcoming celebrations. */
export function formatCalendarDay(date: DateOnly): string {
  const weekday = new Date(Date.UTC(date.year, date.month - 1, date.day)).toLocaleDateString(
    'en-US',
    { weekday: 'short', timeZone: 'UTC' }
  );
  return `${weekday}, ${formatFullDate(date)}`;
}

/** e.g. "May 10". Formats the stored month and day exactly, in any timezone. */
export function formatMonthDay(
  date: DateOnly,
  locale: string = 'en-US',
  month: 'long' | 'short' = 'long'
): string {
  // 2000 is a leap year, so February 29 is representable.
  return new Date(Date.UTC(2000, date.month - 1, date.day)).toLocaleDateString(locale, {
    day: 'numeric',
    month,
    timeZone: 'UTC',
  });
}
