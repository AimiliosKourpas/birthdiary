import { afterEach, describe, expect, it } from 'vitest';
import {
  applyFilter,
  applySort,
  formatBirthday,
  getCurrentAge,
  getDaysUntilNextBirthday,
  getMonthDay,
  isBirthdayToday,
  matchesFilter,
} from '@/lib/friends/helpers';

const today = { year: 2026, month: 5, day: 10 };

const friends = [
  { id: '1', name: 'Zoe', birthday: '1990-05-10' },
  { id: '2', name: 'Adam', birthday: '1985-05-25' },
  { id: '3', name: 'Mia', birthday: '2001-01-03' },
  { id: '4', name: 'Leo', birthday: '2000-02-29' },
];

const names = (list: { name: string }[]) => list.map((f) => f.name);

describe('friend helpers (string based)', () => {
  it('compute days, age and today from stored strings', () => {
    expect(isBirthdayToday('1990-05-10', today)).toBe(true);
    expect(isBirthdayToday('1990-05-11', today)).toBe(false);
    expect(getDaysUntilNextBirthday('1990-05-11', today)).toBe(1);
    expect(getCurrentAge('1990-05-10', today)).toBe(36);
    expect(getMonthDay('1990-05-10')).toBe('05-10');
    expect(formatBirthday('1990-05-10')).toBe('May 10');
  });

  it('do not crash on a missing or invalid birthday', () => {
    expect(isBirthdayToday('', today)).toBe(false);
    expect(getDaysUntilNextBirthday('not-a-date', today)).toBeNaN();
    expect(getCurrentAge('not-a-date', today)).toBeNaN();
    expect(getMonthDay('')).toBe('');
    expect(formatBirthday('')).toBe('');
  });

  it('treat a Feb 29 birthday as today on Feb 28 of a non-leap year', () => {
    expect(isBirthdayToday('2000-02-29', { year: 2026, month: 2, day: 28 })).toBe(true);
    expect(isBirthdayToday('2000-02-29', { year: 2028, month: 2, day: 28 })).toBe(false);
    expect(matchesFilter('2000-02-29', 'today', { year: 2026, month: 2, day: 28 })).toBe(true);
  });
});

describe('filters', () => {
  it('all keeps everyone', () => {
    expect(applyFilter(friends, 'all', today)).toHaveLength(4);
  });

  it('thisMonth keeps birthdays in the current month', () => {
    expect(names(applyFilter(friends, 'thisMonth', today))).toEqual(['Zoe', 'Adam']);
  });

  it('today keeps only birthdays celebrated today', () => {
    expect(names(applyFilter(friends, 'today', today))).toEqual(['Zoe']);
  });
});

describe('sorting', () => {
  it('by name', () => {
    expect(names(applySort(friends, 'nameAsc'))).toEqual(['Adam', 'Leo', 'Mia', 'Zoe']);
    expect(names(applySort(friends, 'nameDesc'))).toEqual(['Zoe', 'Mia', 'Leo', 'Adam']);
  });

  it('by month and day, ignoring the year', () => {
    expect(names(applySort(friends, 'birthdayMdAsc'))).toEqual(['Mia', 'Leo', 'Zoe', 'Adam']);
    expect(names(applySort(friends, 'birthdayMdDesc'))).toEqual(['Adam', 'Zoe', 'Leo', 'Mia']);
  });

  it('by birth date (ageAsc = earliest birth date first, as the list does today)', () => {
    expect(names(applySort(friends, 'ageAsc'))).toEqual(['Adam', 'Zoe', 'Leo', 'Mia']);
    expect(names(applySort(friends, 'ageDesc'))).toEqual(['Mia', 'Leo', 'Zoe', 'Adam']);
  });

  it('upcoming starts from today and wraps past New Year', () => {
    // today is May 10: Zoe is today, Adam in 15 days, Mia and Leo next year.
    expect(names(applySort(friends, 'upcoming', today))).toEqual(['Zoe', 'Adam', 'Mia', 'Leo']);
    expect(names(applySort(friends, 'upcomingLast', today))).toEqual(['Leo', 'Mia', 'Adam', 'Zoe']);
  });

  it('upcoming puts an unreadable date last', () => {
    const withBad = [{ id: '9', name: 'Bad', birthday: 'nope' }, ...friends];
    expect(names(applySort(withBad, 'upcoming', today)).at(-1)).toBe('Bad');
  });

  it('does not mutate the input', () => {
    const copy = [...friends];
    applySort(friends, 'nameAsc');
    expect(friends).toEqual(copy);
  });
});

describe('timezone independence of the string helpers', () => {
  const originalTz = process.env.TZ;

  afterEach(() => {
    if (originalTz === undefined) delete process.env.TZ;
    else process.env.TZ = originalTz;
  });

  it.each(['Pacific/Honolulu', 'America/New_York', 'Europe/Athens', 'Pacific/Kiritimati'])(
    'default "today" is the device date in %s',
    (zone) => {
      process.env.TZ = zone;

      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const localBirthday = `1990-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

      expect(isBirthdayToday(localBirthday)).toBe(true);
      expect(getDaysUntilNextBirthday(localBirthday)).toBe(0);
      expect(formatBirthday('1990-05-10')).toBe('May 10');
      expect(getMonthDay('1990-05-10')).toBe('05-10');
    }
  );
});

describe('display helpers', () => {
  it('formatDaysUntil reads naturally', async () => {
    const { formatDaysUntil } = await import('@/lib/friends/helpers');

    expect(formatDaysUntil(0)).toBe('Today');
    expect(formatDaysUntil(1)).toBe('1 day');
    expect(formatDaysUntil(2)).toBe('2 days');
    expect(formatDaysUntil(NaN)).toBe('');
  });

  it('formatBirthday can use a short month for narrow screens', () => {
    expect(formatBirthday('1979-09-30')).toBe('September 30');
    expect(formatBirthday('1979-09-30', 'short')).toBe('Sep 30');
  });
});
