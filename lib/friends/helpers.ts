import { Friend } from './types';
import {
  ageOn,
  compareDateOnly,
  daysUntilNextBirthday,
  formatCalendarDay,
  formatFullDate,
  formatMonthDay,
  isBirthdayOn,
  localToday,
  monthDayKey,
  nextBirthdayDate,
  parseDateOnly,
  type DateOnly,
} from '../birthdays';

// These helpers take the 'YYYY-MM-DD' strings stored in the database and
// delegate to the date-only logic in lib/birthdays.ts. `today` defaults to
// the calendar date on the user's device and can be passed in for tests.

export function getMonthDay(dateString: string) {
  const birthday = parseDateOnly(dateString);
  if (!birthday) return '';

  return `${String(birthday.month).padStart(2, '0')}-${String(birthday.day).padStart(2, '0')}`;
}

export function isBirthdayToday(dateString: string, today: DateOnly = localToday()) {
  const birthday = parseDateOnly(dateString);
  return birthday ? isBirthdayOn(birthday, today) : false;
}

export function getDaysUntilNextBirthday(dateString: string, today: DateOnly = localToday()) {
  const birthday = parseDateOnly(dateString);
  return birthday ? daysUntilNextBirthday(birthday, today) : NaN;
}

export function getCurrentAge(dateString: string, today: DateOnly = localToday()) {
  const birthday = parseDateOnly(dateString);
  return birthday ? ageOn(birthday, today) : NaN;
}

/** e.g. "May 10" for '1990-05-10' ("short" gives "Sep 30" instead of "September 30"). */
export function formatBirthday(dateString: string, month: 'long' | 'short' = 'long') {
  const birthday = parseDateOnly(dateString);
  return birthday ? formatMonthDay(birthday, 'en-US', month) : '';
}

/** e.g. "10 May 2000" for '2000-05-10'. */
export function formatFullBirthday(dateString: string) {
  const birthday = parseDateOnly(dateString);
  return birthday ? formatFullDate(birthday) : '';
}

/** "Today", "1 day" or "12 days". */
export function formatDaysUntil(days: number) {
  if (Number.isNaN(days)) return '';
  if (days === 0) return 'Today';
  return days === 1 ? '1 day' : `${days} days`;
}

/** "Today", "Tomorrow" or "In 12 days". */
export function formatCountdown(days: number) {
  if (Number.isNaN(days)) return '';
  if (days === 0) return 'Today';
  return days === 1 ? 'Tomorrow' : `In ${days} days`;
}

/** The day the next birthday is celebrated, e.g. "Sun, 10 May 2026". */
export function formatNextBirthday(dateString: string, today: DateOnly = localToday()) {
  const birthday = parseDateOnly(dateString);
  return birthday ? formatCalendarDay(nextBirthdayDate(birthday, today)) : '';
}

export type FilterType = 'all' | 'thisMonth' | 'today' | 'upcoming';

/** "Upcoming" reaches from today up to and including the day this many days away. */
export const UPCOMING_DAYS = 30;

export function matchesFilter(
  dateString: string,
  filter: FilterType,
  today: DateOnly = localToday()
) {
  if (filter === 'all') return true;

  const birthday = parseDateOnly(dateString);
  if (!birthday) return false;

  if (filter === 'upcoming') return daysUntilNextBirthday(birthday, today) <= UPCOMING_DAYS;

  if (filter === 'thisMonth') return birthday.month === today.month;

  return isBirthdayOn(birthday, today);
}

export function applyFilter<T extends Friend>(
  friends: T[],
  filter: FilterType,
  today: DateOnly = localToday()
) {
  if (filter === 'all') return friends;
  return friends.filter((f) => matchesFilter(f.birthday, filter, today));
}

function monthDaySortKey(dateString: string) {
  const birthday = parseDateOnly(dateString);
  return birthday ? monthDayKey(birthday) : 0;
}

function compareBirthDates(a: string, b: string) {
  const dateA = parseDateOnly(a);
  const dateB = parseDateOnly(b);

  if (!dateA || !dateB) return 0;
  return compareDateOnly(dateA, dateB);
}

// Entries with an unreadable date go last instead of breaking the order.
function upcomingKey(dateString: string, today: DateOnly) {
  const days = getDaysUntilNextBirthday(dateString, today);
  return Number.isNaN(days) ? Number.MAX_SAFE_INTEGER : days;
}

/** Comparison for one of the sort options offered in the friend list. */
export function compareFriends(
  a: Friend,
  b: Friend,
  sort: string,
  today: DateOnly = localToday()
) {
  switch (sort) {
    // Next birthday to celebrate first, counting from today.
    case 'upcoming':
      return upcomingKey(a.birthday, today) - upcomingKey(b.birthday, today);

    case 'upcomingLast':
      return upcomingKey(b.birthday, today) - upcomingKey(a.birthday, today);

    case 'nameAsc':
      return a.name.localeCompare(b.name);

    case 'nameDesc':
      return b.name.localeCompare(a.name);

    case 'birthdayMdAsc':
      return monthDaySortKey(a.birthday) - monthDaySortKey(b.birthday);

    case 'birthdayMdDesc':
      return monthDaySortKey(b.birthday) - monthDaySortKey(a.birthday);

    // Earliest birth date first.
    case 'ageAsc':
      return compareBirthDates(a.birthday, b.birthday);

    // Latest birth date first.
    case 'ageDesc':
      return compareBirthDates(b.birthday, a.birthday);

    default:
      return 0;
  }
}

export function applySort<T extends Friend>(
  friends: T[],
  sort: string,
  today: DateOnly = localToday()
) {
  return [...friends].sort((a, b) => compareFriends(a, b, sort, today));
}

// Finds "Μαρία" when someone types "μαρια", and "José" for "jose".
function searchable(text: string) {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/ς/g, 'σ');
}

/** The list shown on the home page: filter, then search, then sort. */
export function selectFriends<T extends Friend>(
  friends: T[],
  { filter, query, sort }: { filter: FilterType; query: string; sort: string },
  today: DateOnly = localToday()
) {
  const wanted = searchable(query.trim());
  const found = applyFilter(friends, filter, today).filter((f) =>
    searchable(f.name).includes(wanted)
  );
  return applySort(found, sort, today);
}
