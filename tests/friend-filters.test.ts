import { afterEach, describe, expect, it } from 'vitest';
import {
  formatCountdown,
  formatNextBirthday,
  matchesFilter,
  selectFriends,
  type FilterType,
} from '@/lib/friends/helpers';
import { daysUntilNextBirthday, localToday, nextBirthdayDate, parseDateOnly, toLocalDate } from '@/lib/birthdays';

const d = (year: number, month: number, day: number) => ({ year, month, day });
const friend = (name: string, birthday: string) => ({ id: name, name, birthday });
const names = (list: { name: string }[]) => list.map((f) => f.name);

// Around New Year on purpose.
const today = d(2026, 12, 20);
const friends = [
  friend('Zoe', '1990-12-20'), // today
  friend('Adam', '1985-12-21'), // tomorrow
  friend('Mia', '2001-01-03'), // in 14 days, next year
  friend('Mary', '1970-01-19'), // in 30 days: last day that counts
  friend('Noah', '1999-01-20'), // in 31 days
  friend('Old Dec', '1960-12-01'), // this month, already passed
  friend('June', '2005-06-15'),
  friend('Broken', 'not-a-date'),
];
const pick = (filter: FilterType, sort = 'nameAsc', query = '') =>
  names(selectFriends(friends, { filter, sort, query }, today));

describe('every filter', () => {
  it('all shows everyone, even an unreadable date', () => expect(pick('all')).toHaveLength(8));
  it('this month is the calendar month, passed days included', () =>
    expect(pick('thisMonth')).toEqual(['Adam', 'Old Dec', 'Zoe']));
  it('today is today only', () => expect(pick('today')).toEqual(['Zoe']));
  it('upcoming is today to 30 days away, across New Year, nearest first', () =>
    expect(pick('upcoming', 'upcoming')).toEqual(['Zoe', 'Adam', 'Mia', 'Mary']));
});

describe('every sort, with the upcoming filter', () => {
  it.each([
    ['nameAsc', ['Adam', 'Mary', 'Mia', 'Zoe']],
    ['nameDesc', ['Zoe', 'Mia', 'Mary', 'Adam']],
    ['upcoming', ['Zoe', 'Adam', 'Mia', 'Mary']],
    ['upcomingLast', ['Mary', 'Mia', 'Adam', 'Zoe']],
    ['ageAsc', ['Mary', 'Adam', 'Zoe', 'Mia']], // "Oldest"
    ['ageDesc', ['Mia', 'Zoe', 'Adam', 'Mary']], // "Youngest"
  ])('%s', (sort, expected) => expect(pick('upcoming', sort)).toEqual(expected));
});

describe('search + filter + sort together', () => {
  it('narrows the filtered list and keeps the order', () => {
    expect(pick('upcoming', 'upcoming', 'M')).toEqual(['Adam', 'Mia', 'Mary']);
    expect(pick('upcoming', 'nameDesc', ' m ')).toEqual(['Mia', 'Mary', 'Adam']);
    expect(pick('thisMonth', 'nameAsc', 'o')).toEqual(['Old Dec', 'Zoe']);
    expect(pick('today', 'nameAsc', 'adam')).toEqual([]);
    expect(pick('all', 'nameAsc', 'nobody')).toEqual([]);
  });

  it('ignores accents, including Greek', () => {
    const list = [friend('Μαρία Παπαδοπούλου', '1990-01-01'), friend('José', '1990-01-01'), friend('Γιάννης', '1990-01-01')];
    const find = (query: string) => names(selectFriends(list, { filter: 'all', sort: 'nameAsc', query }, today));
    expect(find('μαρια')).toEqual(['Μαρία Παπαδοπούλου']);
    expect(find('jose')).toEqual(['José']);
    expect(find('ΓΙΑΝΝΗΣ')).toEqual(['Γιάννης']);
  });

  it('does not change the original list', () => {
    const before = names(friends);
    selectFriends(friends, { filter: 'upcoming', sort: 'nameDesc', query: '' }, today);
    expect(names(friends)).toEqual(before);
  });
});

describe('edits show up straight away', () => {
  const rerun = (list: typeof friends) =>
    names(selectFriends(list, { filter: 'upcoming', sort: 'upcoming', query: '' }, today));

  it('adding, editing and deleting move people in and out', () => {
    expect(rerun([...friends, friend('New', '2000-12-25')])).toContain('New');
    expect(rerun(friends.map((f) => (f.name === 'June' ? { ...f, birthday: '2005-12-22' } : f)))).toEqual(['Zoe', 'Adam', 'June', 'Mia', 'Mary']);
    expect(rerun(friends.map((f) => (f.name === 'Mia' ? { ...f, birthday: '2001-03-01' } : f)))).not.toContain('Mia');
    expect(rerun(friends.filter((f) => f.name !== 'Adam'))).not.toContain('Adam');
  });
});

describe('upcoming boundaries', () => {
  it.each([
    ['month end, 31 days', d(2026, 1, 31), '1990-03-02', true], // 30 days
    ['one day too far', d(2026, 1, 31), '1990-03-03', false],
    ['yesterday is a year away', d(2026, 5, 10), '1990-05-09', false],
    ['New Year’s Eve -> New Year’s Day', d(2026, 12, 31), '1990-01-01', true],
    ['New Year’s Day -> New Year’s Eve', d(2027, 1, 1), '1990-12-31', false],
    // February 29, celebrated on the 28th outside leap years.
    ['Feb 29, 30 days before Feb 28, 2027', d(2027, 1, 29), '2000-02-29', true],
    ['Feb 29, 31 days before Feb 28, 2027', d(2027, 1, 28), '2000-02-29', false],
    ['Feb 29 on Feb 28, 2027', d(2027, 2, 28), '2000-02-29', true],
    ['Feb 29 the day after, 2027', d(2027, 3, 1), '2000-02-29', false],
    ['Feb 29, 30 days before Feb 29, 2028', d(2028, 1, 30), '2000-02-29', true],
    ['Feb 29, 31 days before Feb 29, 2028', d(2028, 1, 29), '2000-02-29', false],
  ])('%s', (_name, now, birthday, expected) => {
    expect(matchesFilter(birthday, 'upcoming', now)).toBe(expected);
  });

  it('includes exactly 31 days: today and the 30 after it, from any day of a leap or normal year', () => {
    for (const year of [2026, 2028]) {
      for (let n = 0; n < 366; n++) {
        const start = new Date(Date.UTC(year, 0, 1 + n));
        const now = d(start.getUTCFullYear(), start.getUTCMonth() + 1, start.getUTCDate());
        for (const offset of [0, 30, 31]) {
          const day = new Date(start.getTime() + offset * 864e5).toISOString().slice(5, 10);
          if (day === '02-29') continue; // not a date every year
          expect(matchesFilter(`1990-${day}`, 'upcoming', now)).toBe(offset <= 30);
        }
      }
    }
  });
});

describe('what the card says', () => {
  it('countdown', () => {
    expect([0, 1, 2, 30].map(formatCountdown)).toEqual(['Today', 'Tomorrow', 'In 2 days', 'In 30 days']);
    expect(formatCountdown(NaN)).toBe('');
  });

  it('the real upcoming date, next year when needed', () => {
    expect(formatNextBirthday('1990-12-20', today)).toBe('Sun, 20 Dec 2026');
    expect(formatNextBirthday('2001-01-03', today)).toBe('Sun, 3 Jan 2027');
    expect(formatNextBirthday('2000-02-29', today)).toBe('Sun, 28 Feb 2027');
    expect(formatNextBirthday('2000-02-29', d(2027, 12, 1))).toBe('Tue, 29 Feb 2028');
    expect(formatNextBirthday('nope', today)).toBe('');
  });

  it('agrees with the countdown', () => {
    for (const f of friends.slice(0, 7)) {
      const b = parseDateOnly(f.birthday)!;
      const next = nextBirthdayDate(b, today);
      expect(daysUntilNextBirthday(next, today)).toBe(daysUntilNextBirthday(b, today));
    }
  });
});

describe('filters use the date where the person is', () => {
  const originalTz = process.env.TZ;
  afterEach(() => {
    if (originalTz === undefined) delete process.env.TZ;
    else process.env.TZ = originalTz;
  });

  it.each([
    ['America/Los_Angeles', 'New Year’s Eve'],
    ['Europe/Athens', 'New Year’s Day'],
    ['Pacific/Kiritimati', 'New Year’s Day'],
  ])('at 23:30 UTC on December 31 it is %s -> %s', (zone, expected) => {
    process.env.TZ = zone;
    const now = localToday(new Date('2026-12-31T23:30:00Z'));
    const list = [friend('New Year’s Eve', '1990-12-31'), friend('New Year’s Day', '1990-01-01')];
    expect(names(selectFriends(list, { filter: 'today', sort: 'nameAsc', query: '' }, now))).toEqual([expected]);
    expect(toLocalDate(now).getDate()).toBe(now.day);
  });
});
